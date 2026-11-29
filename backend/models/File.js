const mongoose = require('mongoose');

const FileSchema = new mongoose.Schema({
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Gig', default: null },
  conversationId: { type: String, default: null },
  purpose: { type: String, enum: ['avatar', 'portfolio', 'project', 'chat'], default: 'project' },
  visibility: { type: String, enum: ['public', 'private'], default: 'private' },
  storageKey: { type: String, required: true },
  safeDownloadName: { type: String, required: true, maxlength: 180 },
  detectedMime: { type: String, required: true },
  bytes: { type: Number, required: true },
  scanStatus: {
    type: String,
    enum: ['uploaded', 'quarantined', 'scanning', 'clean', 'rejected', 'scan_failed'],
    default: 'quarantined'
  },
  url: { type: String, default: '' }
}, { timestamps: true });

module.exports = mongoose.model('File', FileSchema);
