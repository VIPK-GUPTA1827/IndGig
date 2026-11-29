const express = require('express');
const mongoose = require('mongoose');
const File = require('../models/File');
const { protect } = require('../middleware/auth');
const { canReadFile, streamPrivateObject } = require('../utils/filePolicy');

const router = express.Router();

// @desc    Download a private file after permission & scan checks
// @route   GET /api/files/:id/download
// @access  Private (Owner, Project/Conversation Participant, or Admin)
router.get('/:id/download', protect, async (req, res, next) => {
  try {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) {
      return res.sendStatus(404);
    }

    const file = await File.findById(req.params.id);
    if (!file || file.scanStatus !== 'clean') {
      return res.sendStatus(404);
    }

    const allowed = await canReadFile(req.user, file);
    if (!allowed) {
      return res.sendStatus(404);
    }

    res.set('Cache-Control', 'private, no-store');
    res.set('X-Content-Type-Options', 'nosniff');
    res.attachment(file.safeDownloadName);
    res.type(file.detectedMime);

    await streamPrivateObject(file.storageKey, res);
  } catch (err) {
    if (err.statusCode === 404 && !res.headersSent) {
      return res.sendStatus(404);
    }
    if (!res.headersSent) next(err);
  }
});

module.exports = router;
