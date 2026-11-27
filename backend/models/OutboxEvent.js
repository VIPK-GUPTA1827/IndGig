const mongoose = require('mongoose');

const OutboxEventSchema = new mongoose.Schema({
  eventKey: { type: String, required: true, unique: true },
  type: { type: String, enum: ['support_ack', 'support_reply'], required: true },
  ticketId: { type: String, required: true },
  to: { type: String, required: true, trim: true },
  subject: { type: String, required: true },
  text: { type: String, required: true },
  status: { type: String, enum: ['pending', 'sent', 'failed'], default: 'pending' },
  attempts: { type: Number, default: 0 },
  nextAttemptAt: { type: Date, default: Date.now },
  lastError: { type: String, default: '' }
}, { timestamps: true });

module.exports = mongoose.model('OutboxEvent', OutboxEventSchema);
