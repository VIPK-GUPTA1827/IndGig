const mongoose = require('mongoose');

const SupportTicketSchema = new mongoose.Schema({
  ticketId: { type: String, required: true, unique: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  name: { type: String, required: true, trim: true, maxlength: 100 },
  email: { type: String, required: true, lowercase: true, trim: true, maxlength: 160 },
  category: {
    type: String,
    enum: ['general', 'account', 'project', 'payment-demo', 'bug', 'abuse'],
    default: 'general'
  },
  subject: { type: String, required: true, trim: true, maxlength: 150 },
  message: { type: String, required: true, trim: true, maxlength: 5000 },
  status: { type: String, enum: ['open', 'replied', 'closed'], default: 'open' },
  adminReply: { type: String, default: '', trim: true, maxlength: 5000 },
  repliedAt: { type: Date, default: null }
}, { timestamps: true });

module.exports = mongoose.model('SupportTicket', SupportTicketSchema);
