const request = require('supertest');
const fs = require('fs');
const path = require('path');
const app = require('../app');
const File = require('../models/File');
const Gig = require('../models/Gig');
const { PRIVATE_ROOT, PUBLIC_UPLOADS_DIR } = require('../utils/filePolicy');
const { makeUser } = require('./helpers');

describe('Private Files & Upload Security (Phase 1)', () => {
  const createdFiles = [];

  afterEach(async () => {
    while (createdFiles.length > 0) {
      const p = createdFiles.pop();
      if (fs.existsSync(p)) await fs.promises.unlink(p).catch(() => {});
    }
  });

  it('stores private uploads outside public /uploads and authorizes download strictly by relationship', async () => {
    const owner = await makeUser({ role: 'client', isEmailVerified: true });
    const assignedDev = await makeUser({ role: 'freelancer', isEmailVerified: true });
    const outsider = await makeUser({ role: 'freelancer', isEmailVerified: true });
    const suspended = await makeUser({ role: 'freelancer', isEmailVerified: true, isSuspended: true });

    const gig = await Gig.create({
      title: 'Confidential Project Brief',
      description: 'Project with confidential private attachments for assigned freelancer only.',
      category: 'Web Development',
      budget: 30000,
      client: owner.user._id,
      freelancer: assignedDev.user._id,
      status: 'in-progress'
    });

    const uploadRes = await request(app)
      .post('/api/upload')
      .set('Authorization', `Bearer ${owner.token}`)
      .field('purpose', 'project')
      .field('projectId', String(gig._id))
      .attach('file', Buffer.from('Confidential project specification text.'), {
        filename: 'brief.txt',
        contentType: 'text/plain'
      });

    expect(uploadRes.status).toBe(200);
    expect(uploadRes.body.file.visibility).toBe('private');
    expect(uploadRes.body.file.downloadUrl).toMatch(/^\/api\/files\/.+\/download$/);
    createdFiles.push(path.join(PRIVATE_ROOT, uploadRes.body.file.filename));

    // Legacy static /uploads path must NOT serve the private file
    const directStatic = await request(app).get(`/uploads/${uploadRes.body.file.filename}`);
    expect(directStatic.status).toBe(404);

    // Guest denied
    const guestDl = await request(app).get(uploadRes.body.file.downloadUrl);
    expect(guestDl.status).toBe(401);

    // Outsider denied
    const outsiderDl = await request(app)
      .get(uploadRes.body.file.downloadUrl)
      .set('Authorization', `Bearer ${outsider.token}`);
    expect(outsiderDl.status).toBe(404);

    // Suspended user denied
    const suspendedDl = await request(app)
      .get(uploadRes.body.file.downloadUrl)
      .set('Authorization', `Bearer ${suspended.token}`);
    expect([401, 403, 404]).toContain(suspendedDl.status);

    // Assigned freelancer allowed with private no-store & nosniff headers
    const devDl = await request(app)
      .get(uploadRes.body.file.downloadUrl)
      .set('Authorization', `Bearer ${assignedDev.token}`);
    expect(devDl.status).toBe(200);
    expect(devDl.headers['cache-control']).toBe('private, no-store');
    expect(devDl.headers['x-content-type-options']).toBe('nosniff');
    expect(devDl.text).toBe('Confidential project specification text.');
  });

  it('denies quarantined files and rejects binary payloads spoofed as text/plain', async () => {
    const user = await makeUser({ role: 'client', isEmailVerified: true });

    // Spoofed binary bytes with text/plain mimetype
    const spoofed = await request(app)
      .post('/api/upload')
      .set('Authorization', `Bearer ${user.token}`)
      .attach('file', Buffer.from([0x4D, 0x5A, 0x90, 0x00, 0x03]), {
        filename: 'notes.txt',
        contentType: 'text/plain'
      });
    expect(spoofed.status).toBe(400);

    // Quarantined file cannot be downloaded even by its owner
    const qFile = await File.create({
      ownerId: user.user._id,
      visibility: 'private',
      storageKey: 'quarantined-sample.txt',
      safeDownloadName: 'sample.txt',
      detectedMime: 'text/plain',
      bytes: 12,
      scanStatus: 'quarantined'
    });
    const qDl = await request(app)
      .get(`/api/files/${qFile._id}/download`)
      .set('Authorization', `Bearer ${user.token}`);
    expect(qDl.status).toBe(404);
  });

  it('keeps public avatar uploads accessible under /uploads/public', async () => {
    const user = await makeUser({ role: 'freelancer', isEmailVerified: true });
    // Minimal valid PNG signature header
    const pngBuf = Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]);
    const res = await request(app)
      .post('/api/upload')
      .set('Authorization', `Bearer ${user.token}`)
      .field('purpose', 'avatar')
      .attach('file', pngBuf, { filename: 'avatar.png', contentType: 'image/png' });

    expect(res.status).toBe(200);
    expect(res.body.file.visibility).toBe('public');
    expect(res.body.file.url).toMatch(/^\/uploads\/public\//);
    createdFiles.push(path.join(PUBLIC_UPLOADS_DIR, res.body.file.filename));
  });

  it('blocks uploading attachments to an unrelated conversationId', async () => {
    const userA = await makeUser({ role: 'client', isEmailVerified: true });
    const userB = await makeUser({ role: 'freelancer', isEmailVerified: true });
    const attacker = await makeUser({ role: 'freelancer', isEmailVerified: true });

    const res = await request(app)
      .post('/api/upload')
      .set('Authorization', `Bearer ${attacker.token}`)
      .field('purpose', 'chat')
      .field('conversationId', `${userA.user._id}_${userB.user._id}`)
      .attach('file', Buffer.from('Unauthorized chat file'), {
        filename: 'chat.txt',
        contentType: 'text/plain'
      });

    expect(res.status).toBe(403);
  });
});
