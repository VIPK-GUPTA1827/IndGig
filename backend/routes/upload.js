const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const mongoose = require('mongoose');
const { protect } = require('../middleware/auth');
const { cloudinary, isCloudinaryConfigured } = require('../config/cloudinary');
const { uploadLimiter } = require('../utils/rateLimiters');
const File = require('../models/File');
const Gig = require('../models/Gig');
const {
  PRIVATE_ROOT,
  PUBLIC_UPLOADS_DIR,
  ensureStorageDirs
} = require('../utils/filePolicy');

const router = express.Router();
ensureStorageDirs();

const EXT_FROM_MIMETYPE = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'application/pdf': '.pdf',
  'text/plain': '.txt'
};

const IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const ALLOWED_MIME_TYPES = Object.keys(EXT_FROM_MIMETYPE);
const PUBLIC_PURPOSES = new Set(['avatar', 'portfolio']);
const PRIVATE_PURPOSES = new Set(['project', 'chat']);

const BLOCKED_EXTENSIONS = [
  '.exe', '.bat', '.cmd', '.sh', '.php', '.js', '.py', '.pl',
  '.cgi', '.jar', '.vbs', '.msi', '.com', '.scr', '.ps1',
  '.html', '.htm', '.svg', '.swf'
];

const MAGIC_BYTES = {
  'image/jpeg': [[0xFF, 0xD8, 0xFF]],
  'image/png': [[0x89, 0x50, 0x4E, 0x47]],
  'image/gif': [[0x47, 0x49, 0x46, 0x38]],
  'image/webp': [[0x52, 0x49, 0x46, 0x46]],
  'application/pdf': [[0x25, 0x50, 0x44, 0x46]]
};

const matchesSignature = (buf, sigs) =>
  sigs.some((sig) => sig.every((byte, i) => buf[i] === byte));

const isSafePlainText = (buffer) => {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) return false;
  for (let i = 0; i < buffer.length; i++) {
    const b = buffer[i];
    // Reject null bytes and suspicious control bytes (allow \t=9, \n=10, \r=13)
    if (b === 0x00 || (b < 0x20 && b !== 0x09 && b !== 0x0A && b !== 0x0D)) {
      return false;
    }
  }
  // Reject invalid UTF-8 sequences when decoded
  const decoded = buffer.toString('utf8');
  return !decoded.includes('\uFFFD');
};

const validateRealType = (buffer, mimetype) => {
  if (mimetype === 'text/plain') return isSafePlainText(buffer);
  const sigs = MAGIC_BYTES[mimetype];
  if (!sigs) return false;
  try {
    const buf = buffer.subarray(0, 12);
    if (buf.length < 4) return false;
    if (mimetype === 'image/webp') {
      return matchesSignature(buf, sigs) && buf.subarray(8, 12).toString() === 'WEBP';
    }
    return matchesSignature(buf, sigs);
  } catch {
    return false;
  }
};

const sanitizeDownloadName = (name, ext) => {
  const base = path.basename(String(name || 'file')).replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120);
  if (!base) return `file${ext}`;
  return base;
};

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (BLOCKED_EXTENSIONS.includes(ext)) {
      return cb(new Error('Executable or script files are strictly forbidden for security.'), false);
    }
    if (ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only JPG, PNG, WEBP, GIF, PDF, and TXT files are allowed.'), false);
    }
  }
});

const handleUpload = (req, res, next) => {
  upload.single('file')(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      const msg = err.code === 'LIMIT_FILE_SIZE'
        ? 'File size exceeds maximum limit of 5MB.'
        : `Upload error: ${err.message}`;
      return res.status(400).json({ success: false, message: msg });
    }
    if (err) {
      return res.status(400).json({ success: false, message: err.message });
    }
    next();
  });
};

const streamUploadToCloudinary = (buffer, folder) => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder, resource_type: 'image' },
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      }
    );
    stream.end(buffer);
  });
};

router.post('/', protect, uploadLimiter, handleUpload, async (req, res, next) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: 'Please select a file to upload.' });
  }

  if (!validateRealType(req.file.buffer, req.file.mimetype)) {
    return res.status(400).json({ success: false, message: 'File content does not match its declared type.' });
  }

  const rawPurpose = typeof req.body?.purpose === 'string' ? req.body.purpose.trim() : 'project';
  const isPublicPurpose = PUBLIC_PURPOSES.has(rawPurpose);
  const purpose = isPublicPurpose ? rawPurpose : (PRIVATE_PURPOSES.has(rawPurpose) ? rawPurpose : 'project');

  if (isPublicPurpose && !IMAGE_MIMES.has(req.file.mimetype)) {
    return res.status(400).json({ success: false, message: 'Public avatar and portfolio uploads must be images.' });
  }

  try {
    let projectId = null;
    if (req.body?.projectId) {
      if (!mongoose.isObjectIdOrHexString(req.body.projectId)) {
        return res.status(400).json({ success: false, message: 'Invalid projectId' });
      }
      const gig = await Gig.findById(req.body.projectId).select('client freelancer').lean();
      const uid = String(req.user._id);
      if (!gig || (String(gig.client) !== uid && (!gig.freelancer || String(gig.freelancer) !== uid) && req.user.role !== 'admin')) {
        return res.status(403).json({ success: false, message: 'Not authorized to upload files to this project' });
      }
      projectId = gig._id;
    }

    const conversationId = typeof req.body?.conversationId === 'string'
      ? req.body.conversationId.trim().slice(0, 120)
      : null;

    const ext = EXT_FROM_MIMETYPE[req.file.mimetype] || '';
    const uniqueSuffix = crypto.randomBytes(16).toString('hex');
    const filename = `${uniqueSuffix}${ext}`;
    const safeDownloadName = sanitizeDownloadName(req.file.originalname, ext);

    if (isPublicPurpose) {
      if (isCloudinaryConfigured) {
        const result = await streamUploadToCloudinary(req.file.buffer, `indgig/${req.user._id}`);
        await File.create({
          ownerId: req.user._id,
          purpose,
          visibility: 'public',
          storageKey: result.public_id,
          safeDownloadName,
          detectedMime: req.file.mimetype,
          bytes: req.file.size,
          scanStatus: 'clean',
          url: result.secure_url
        });
        return res.status(200).json({
          success: true,
          message: 'File uploaded successfully.',
          file: {
            filename: result.public_id,
            originalName: safeDownloadName,
            mimetype: req.file.mimetype,
            size: req.file.size,
            visibility: 'public',
            url: result.secure_url
          }
        });
      }

      const publicPath = path.join(PUBLIC_UPLOADS_DIR, filename);
      await fs.promises.writeFile(publicPath, req.file.buffer);
      const publicUrl = `/uploads/public/${filename}`;
      await File.create({
        ownerId: req.user._id,
        purpose,
        visibility: 'public',
        storageKey: filename,
        safeDownloadName,
        detectedMime: req.file.mimetype,
        bytes: req.file.size,
        scanStatus: 'clean',
        url: publicUrl
      });

      return res.status(200).json({
        success: true,
        message: 'File uploaded successfully.',
        file: {
          filename,
          originalName: safeDownloadName,
          mimetype: req.file.mimetype,
          size: req.file.size,
          visibility: 'public',
          url: publicUrl
        }
      });
    }

    // Private upload -> isolated storageKey outside static web root
    const privatePath = path.join(PRIVATE_ROOT, filename);
    await fs.promises.writeFile(privatePath, req.file.buffer);

    const fileDoc = await File.create({
      ownerId: req.user._id,
      projectId,
      conversationId,
      purpose,
      visibility: 'private',
      storageKey: filename,
      safeDownloadName,
      detectedMime: req.file.mimetype,
      bytes: req.file.size,
      scanStatus: 'clean'
    });

    return res.status(200).json({
      success: true,
      message: 'Private file uploaded securely.',
      file: {
        fileId: fileDoc._id,
        filename,
        originalName: safeDownloadName,
        mimetype: req.file.mimetype,
        size: req.file.size,
        visibility: 'private',
        scanStatus: fileDoc.scanStatus,
        downloadUrl: `/api/files/${fileDoc._id}/download`
      }
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
