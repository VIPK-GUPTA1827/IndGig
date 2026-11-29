const path = require('path');
const fs = require('fs');
const Gig = require('../models/Gig');
const Membership = require('../models/Membership');

const PRIVATE_ROOT = path.resolve(__dirname, '../private_uploads');
const PUBLIC_UPLOADS_DIR = path.resolve(__dirname, '../uploads/public');

function ensureStorageDirs() {
  if (!fs.existsSync(PRIVATE_ROOT)) fs.mkdirSync(PRIVATE_ROOT, { recursive: true });
  if (!fs.existsSync(PUBLIC_UPLOADS_DIR)) fs.mkdirSync(PUBLIC_UPLOADS_DIR, { recursive: true });
}

async function canReadFile(user, file) {
  if (!user || !file || user.isSuspended || file.visibility !== 'private') return false;

  const uid = String(user._id);
  if (String(file.ownerId) === uid) return true;
  if (user.role === 'admin') return true;

  if (file.projectId) {
    const gig = await Gig.findById(file.projectId).select('client freelancer organization').lean();
    if (!gig) return false;
    if (String(gig.client) === uid) return true;
    if (gig.freelancer && String(gig.freelancer) === uid) return true;
    if (gig.organization) {
      const member = await Membership.exists({ organization: gig.organization, user: user._id, status: 'active' });
      if (member) return true;
    }
    return false;
  }

  if (file.conversationId) {
    const parts = String(file.conversationId).split('_');
    if (parts.length === 2 && parts.includes(uid)) return true;
    return false;
  }

  return false;
}

function resolvePrivatePath(storageKey) {
  const safeKey = String(storageKey || '').replace(/^[/\\]+/, '');
  const resolved = path.resolve(PRIVATE_ROOT, safeKey);
  if (!resolved.startsWith(PRIVATE_ROOT + path.sep)) {
    throw new Error('Invalid storage path');
  }
  return resolved;
}

function streamPrivateObject(storageKey, res) {
  return new Promise((resolve, reject) => {
    let resolved;
    try {
      resolved = resolvePrivatePath(storageKey);
    } catch (err) {
      return reject(err);
    }

    fs.stat(resolved, (statErr, stats) => {
      if (statErr || !stats.isFile()) {
        const missing = new Error('File not found on storage');
        missing.statusCode = 404;
        return reject(missing);
      }

      const stream = fs.createReadStream(resolved);
      const cleanup = () => {
        if (!stream.destroyed) stream.destroy();
      };

      res.once('close', cleanup);
      stream.once('error', (err) => {
        res.off('close', cleanup);
        reject(err);
      });
      stream.once('end', () => {
        res.off('close', cleanup);
        resolve();
      });

      stream.pipe(res);
    });
  });
}

module.exports = {
  PRIVATE_ROOT,
  PUBLIC_UPLOADS_DIR,
  ensureStorageDirs,
  canReadFile,
  resolvePrivatePath,
  streamPrivateObject
};
