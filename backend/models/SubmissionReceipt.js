const mongoose = require('mongoose');

const SubmissionReceiptSchema = new mongoose.Schema({
  scope: { type: String, required: true },
  requestId: { type: String, required: true, maxlength: 128 },
  payloadHash: { type: String, required: true },
  ticketId: { type: String, required: true },
  expiresAt: { type: Date, required: true, index: { expireAfterSeconds: 0 } }
}, { timestamps: true });

SubmissionReceiptSchema.index({ scope: 1, requestId: 1 }, { unique: true });

module.exports = mongoose.model('SubmissionReceipt', SubmissionReceiptSchema);
