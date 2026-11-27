const request = require('supertest');
const app = require('../app');
const SupportTicket = require('../models/SupportTicket');
const OutboxEvent = require('../models/OutboxEvent');
const { makeUser } = require('./helpers');

describe('Support Tickets & Idempotency (POST /api/support/tickets)', () => {
  it('creates a ticket transactionally, handles idempotent replay, and rejects 409 payload mismatch', async () => {
    const payload = {
      name: 'Vipin Gupta',
      email: 'vipin@gmail.com',
      category: 'payment-demo',
      subject: 'Question about milestone escrow',
      message: 'How does demo balance work when approving milestones?',
      requestId: 'req-support-001'
    };

    const res1 = await request(app).post('/api/support/tickets').send(payload);
    expect(res1.status).toBe(201);
    expect(res1.body.success).toBe(true);
    expect(res1.body.data.ticketId).toMatch(/^IND-/);
    expect(res1.body.data.email).toBeUndefined();
    expect(res1.body.data.message).toBeUndefined();

    // Replay same requestId + payload returns existing ticket without duplicate rows
    const res2 = await request(app).post('/api/support/tickets').send(payload);
    expect(res2.status).toBe(200);
    expect(res2.body.data.ticketId).toBe(res1.body.data.ticketId);

    expect(await SupportTicket.countDocuments()).toBe(1);
    expect(await OutboxEvent.countDocuments({ ticketId: res1.body.data.ticketId })).toBe(1);

    // Same requestId + changed payload -> 409 Conflict
    const conflict = await request(app).post('/api/support/tickets').send({
      ...payload,
      subject: 'Changed subject on same key'
    });
    expect(conflict.status).toBe(409);
  });

  it('rejects privileged fields and invalid inputs with 400', async () => {
    const priv = await request(app).post('/api/support/tickets').send({
      name: 'Attacker',
      email: 'bad@gmail.com',
      subject: 'Test',
      message: 'Valid message length here',
      requestId: 'req-priv-1',
      status: 'closed'
    });
    expect(priv.status).toBe(400);

    const shortMsg = await request(app).post('/api/support/tickets').send({
      name: 'User',
      email: 'user@gmail.com',
      subject: 'Short',
      message: 'hi',
      requestId: 'req-short-1'
    });
    expect(shortMsg.status).toBe(400);
  });

  it('restricts ticket listing and reply strictly to admins', async () => {
    const client = await makeUser({ role: 'client', isEmailVerified: true });
    const admin = await makeUser({ role: 'admin', isEmailVerified: true });

    const created = await request(app).post('/api/support/tickets').send({
      name: 'Client User',
      email: client.user.email,
      category: 'account',
      subject: 'Need verification help',
      message: 'Please check my verification status on this account.',
      requestId: 'req-admin-1'
    });
    const ticketId = created.body.data.ticketId;

    const nonAdminList = await request(app)
      .get('/api/support/tickets')
      .set('Authorization', `Bearer ${client.token}`);
    expect(nonAdminList.status).toBe(403);

    const adminList = await request(app)
      .get('/api/support/tickets')
      .set('Authorization', `Bearer ${admin.token}`);
    expect(adminList.status).toBe(200);
    expect(adminList.body.data.length).toBe(1);

    const reply = await request(app)
      .patch(`/api/support/tickets/${ticketId}/reply`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ reply: 'Your account is now verified.' });
    expect(reply.status).toBe(200);
    expect(reply.body.data.status).toBe('replied');
  });
});
