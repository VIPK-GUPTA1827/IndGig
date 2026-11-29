const express = require('express');
const crypto = require('crypto');
const rateLimit = require('express-rate-limit');
const SupportTicket = require('../models/SupportTicket');
const SubmissionReceipt = require('../models/SubmissionReceipt');
const OutboxEvent = require('../models/OutboxEvent');
const { optionalAuth, protect, authorize } = require('../middleware/auth');
const withTransaction = require('../utils/withTransaction');
const { getTransporter, getSenderEmail } = require('../utils/mailer');

const router = express.Router();

const { createSharedStore } = require('../utils/rateLimiters');

const ALLOWED_CATEGORIES = new Set(['general', 'account', 'project', 'payment-demo', 'bug', 'abuse']);
const EMAIL_RX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const sha256 = (val) => crypto.createHash('sha256').update(String(val)).digest('hex');

const supportLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'test' ? 200 : 15,
  store: createSharedStore('rl:support:'),
  standardHeaders: true,
  legacyHeaders: false,
  statusCode: 429,
  message: { success: false, message: 'Too many support requests. Please wait before trying again.' }
});

async function dispatchOutboxEvent(eventId) {
  const evt = await OutboxEvent.findById(eventId);
  if (!evt || evt.status === 'sent') return false;
  try {
    const transporter = await getTransporter();
    if (transporter) {
      await transporter.sendMail({
        from: getSenderEmail(),
        to: evt.to,
        subject: evt.subject,
        text: evt.text
      });
    }
    evt.status = 'sent';
    evt.attempts += 1;
    evt.lastError = '';
    await evt.save();
    return true;
  } catch (err) {
    evt.attempts += 1;
    evt.status = evt.attempts >= 5 ? 'failed' : 'pending';
    evt.nextAttemptAt = new Date(Date.now() + evt.attempts * 60 * 1000);
    evt.lastError = err.message || 'SMTP error';
    await evt.save();
    return false;
  }
}

// @desc    Submit a support ticket with transactional idempotency
// @route   POST /api/support/tickets
// @access  Public (optionalAuth attaches userId from session)
router.post('/tickets', supportLimiter, optionalAuth, async (req, res, next) => {
  try {
    const body = req.body || {};
    if (body.status !== undefined || body.ticketId !== undefined || body.userId !== undefined || body.adminReply !== undefined) {
      return res.status(400).json({ success: false, message: 'Unexpected privileged fields in request' });
    }

    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const category = typeof body.category === 'string' ? body.category.trim() : 'general';
    const subject = typeof body.subject === 'string' ? body.subject.trim() : '';
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    const requestId = typeof body.requestId === 'string' ? body.requestId.trim() : '';

    if (!name || name.length > 100) {
      return res.status(400).json({ success: false, message: 'Name is required (max 100 characters)' });
    }
    if (!email || email.length > 160 || !EMAIL_RX.test(email)) {
      return res.status(400).json({ success: false, message: 'Valid email address is required' });
    }
    if (!ALLOWED_CATEGORIES.has(category)) {
      return res.status(400).json({ success: false, message: 'Invalid support category' });
    }
    if (!subject || subject.length > 150) {
      return res.status(400).json({ success: false, message: 'Subject is required (max 150 characters)' });
    }
    if (!message || message.length < 10 || message.length > 5000) {
      return res.status(400).json({ success: false, message: 'Message must be between 10 and 5000 characters' });
    }
    if (!requestId || requestId.length > 128) {
      return res.status(400).json({ success: false, message: 'Valid requestId is required' });
    }

    const payloadHash = sha256(JSON.stringify({ name, email, category, subject, message }));

    const outcome = await withTransaction(async (session) => {
      const existing = await SubmissionReceipt.findOne({ scope: 'support_ticket', requestId }).session(session);
      if (existing) {
        if (existing.payloadHash !== payloadHash) {
          return { conflict: true };
        }
        return { duplicate: true, ticketId: existing.ticketId, status: 'open' };
      }

      const ticketId = `IND-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
      await SupportTicket.create([{
        ticketId,
        userId: req.user ? req.user._id : null,
        name,
        email,
        category,
        subject,
        message,
        status: 'open'
      }], { session });

      await SubmissionReceipt.create([{
        scope: 'support_ticket',
        requestId,
        payloadHash,
        ticketId,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000)
      }], { session });

      const [outbox] = await OutboxEvent.create([{
        eventKey: `support_ack:${ticketId}`,
        type: 'support_ack',
        ticketId,
        to: email,
        subject: `[${ticketId}] Support request received — IndGig`,
        text: `Hi ${name},\n\nWe received your support request (${ticketId}) regarding "${subject}". Our team will review it shortly.\n\nThank you,\nIndGig Support`
      }], { session });

      return { duplicate: false, ticketId, status: 'open', outboxId: outbox._id };
    });

    if (outcome.conflict) {
      return res.status(409).json({
        success: false,
        message: 'This request key was already used with different details. Please submit as a new request.'
      });
    }

    if (outcome.outboxId) {
      dispatchOutboxEvent(outcome.outboxId).catch(() => {});
    }

    return res.status(outcome.duplicate ? 200 : 201).json({
      success: true,
      data: {
        ticketId: outcome.ticketId,
        status: outcome.status
      }
    });
  } catch (err) {
    if (err.code === 11000) {
      const existing = await SubmissionReceipt.findOne({ scope: 'support_ticket', requestId: req.body?.requestId });
      if (existing) {
        return res.status(200).json({
          success: true,
          data: { ticketId: existing.ticketId, status: 'open' }
        });
      }
    }
    next(err);
  }
});

// @desc    Admin list support tickets
// @route   GET /api/support/tickets
// @access  Private (Admin Only)
router.get('/tickets', protect, authorize('admin'), async (req, res, next) => {
  try {
    const tickets = await SupportTicket.find({}).sort({ createdAt: -1 }).limit(100).lean();
    res.json({ success: true, data: tickets });
  } catch (err) {
    next(err);
  }
});

// @desc    Admin reply to a support ticket
// @route   PATCH /api/support/tickets/:ticketId/reply
// @access  Private (Admin Only)
router.patch('/tickets/:ticketId/reply', protect, authorize('admin'), async (req, res, next) => {
  try {
    const reply = typeof req.body?.reply === 'string' ? req.body.reply.trim() : '';
    if (!reply || reply.length > 5000) {
      return res.status(400).json({ success: false, message: 'Reply message is required (max 5000 characters)' });
    }

    const ticket = await SupportTicket.findOne({ ticketId: req.params.ticketId });
    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Support ticket not found' });
    }

    ticket.adminReply = reply;
    ticket.status = req.body.status === 'closed' ? 'closed' : 'replied';
    ticket.repliedAt = new Date();
    await ticket.save();

    const outbox = await OutboxEvent.findOneAndUpdate(
      { eventKey: `support_reply:${ticket.ticketId}:${ticket.repliedAt.getTime()}` },
      {
        $setOnInsert: {
          eventKey: `support_reply:${ticket.ticketId}:${ticket.repliedAt.getTime()}`,
          type: 'support_reply',
          ticketId: ticket.ticketId,
          to: ticket.email,
          subject: `Re: [${ticket.ticketId}] ${ticket.subject}`,
          text: `Hi ${ticket.name},\n\nUpdate on your IndGig support ticket ${ticket.ticketId}:\n\n${reply}\n\nRegards,\nIndGig Support`
        }
      },
      { upsert: true, returnDocument: 'after' }
    );
    dispatchOutboxEvent(outbox._id).catch(() => {});

    res.json({ success: true, data: ticket });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
module.exports.dispatchOutboxEvent = dispatchOutboxEvent;
