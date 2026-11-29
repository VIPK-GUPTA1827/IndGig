const request = require('supertest');
const fs = require('fs');
const path = require('path');
const app = require('../app');
const User = require('../models/User');
const { signAccessToken } = require('../utils/tokens');
const { redactSecrets, redactError } = require('../middleware/errorHandler');
const { createSharedStore } = require('../utils/rateLimiters');
const { generateTotp } = require('../utils/totp');
const { makeUser } = require('./helpers');

describe('Phase 2 Hardening: Redaction, Headers, Shared Rate Limiters & Admin MFA', () => {
  describe('Log & URL Redaction + Request ID', () => {
    it('redacts tokens, Bearer secrets, Mongo URIs, and JWTs from strings and error logs', () => {
      const fakeJwt = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjEyMyJ9.signature123';
      const dirty = `Failed POST /api/callback?token=abc123456&key=k999 with Authorization Bearer mySecretToken99 ${fakeJwt} mongodb+srv://user:pass@cluster.mongodb.net/db`;
      const cleaned = redactSecrets(dirty);

      expect(cleaned).not.toContain('abc123456');
      expect(cleaned).not.toContain('k999');
      expect(cleaned).not.toContain('mySecretToken99');
      expect(cleaned).not.toContain('signature123');
      expect(cleaned).not.toContain('user:pass@cluster');
      expect(cleaned).toContain('Bearer [REDACTED]');
      expect(cleaned).toContain('token=[REDACTED]');
      expect(cleaned).toContain('[JWT_REDACTED]');
      expect(cleaned).toContain('mongodb+srv://[REDACTED]');

      const structured = redactError(
        new Error('Crash with Bearer leak_me_99'),
        { id: 'req-42', method: 'GET', path: '/api/admin/stats', originalUrl: '/api/admin/stats?token=leak_url' },
        500
      );
      expect(structured.requestId).toBe('req-42');
      expect(structured.route).toBe('/api/admin/stats');
      expect(JSON.stringify(structured)).not.toContain('leak_me_99');
      expect(JSON.stringify(structured)).not.toContain('leak_url');
    });

    it('attaches X-Request-Id and strips query strings from 404 messages', async () => {
      const res = await request(app).get('/api/does-not-exist?token=super_secret_query');
      expect(res.status).toBe(404);
      expect(res.headers['x-request-id']).toBeTruthy();
      expect(res.body.requestId).toBe(res.headers['x-request-id']);
      expect(res.body.message).not.toContain('super_secret_query');
    });
  });

  describe('Vercel Document Security Headers', () => {
    it('configures security headers in both root and frontend vercel.json', () => {
      const paths = [
        path.resolve(__dirname, '../../vercel.json'),
        path.resolve(__dirname, '../../frontend/vercel.json')
      ];
      for (const filePath of paths) {
        const cfg = JSON.parse(fs.readFileSync(filePath, 'utf8'));
        expect(Array.isArray(cfg.headers)).toBe(true);
        const headerList = cfg.headers[0].headers;
        const map = Object.fromEntries(headerList.map((h) => [h.key, h.value]));
        expect(map['X-Content-Type-Options']).toBe('nosniff');
        expect(map['X-Frame-Options']).toBe('DENY');
        expect(map['Referrer-Policy']).toBe('strict-origin-when-cross-origin');
        expect(map['Permissions-Policy']).toContain('camera=()');
        expect(map['Content-Security-Policy-Report-Only']).toContain("frame-ancestors 'none'");
      }
    });
  });

  describe('Shared Rate-Limiter Store Adapter', () => {
    it('falls back cleanly to MemoryStore when Redis is unavailable', async () => {
      const store = createSharedStore('rl:test-mem:', () => null);
      store.init({ windowMs: 10000 });
      try {
        const hit1 = await store.increment('user-1');
        const hit2 = await store.increment('user-1');
        expect(hit1.totalHits).toBe(1);
        expect(hit2.totalHits).toBe(2);
        await store.resetKey('user-1');
        const hit3 = await store.increment('user-1');
        expect(hit3.totalHits).toBe(1);
      } finally {
        store.shutdown();
      }
    });

    it('uses atomic Redis eval when a Redis client is available and falls back on error', async () => {
      let calls = 0;
      const mockRedis = {
        eval: jest.fn(async () => {
          calls += 1;
          return [calls, 5000];
        }),
        decr: jest.fn(async () => 0),
        del: jest.fn(async () => 1)
      };

      const store = createSharedStore('rl:test-redis:', () => mockRedis);
      store.init({ windowMs: 5000 });
      try {
        const first = await store.increment('admin-key');
        expect(first.totalHits).toBe(1);
        expect(mockRedis.eval).toHaveBeenCalledTimes(1);

        await store.resetKey('admin-key');
        expect(mockRedis.del).toHaveBeenCalledWith('rl:test-redis:admin-key');

        // Fallback if Redis throws mid-request
        mockRedis.eval.mockRejectedValueOnce(new Error('READONLY'));
        const fallbackHit = await store.increment('admin-key');
        expect(fallbackHit.totalHits).toBe(1);
      } finally {
        store.shutdown();
      }
    });
  });

  describe('Admin TOTP MFA & Step-Up Authentication', () => {
    it('enforces TOTP step-up, blocks OTP replay, and allows single-use recovery codes', async () => {
      const { user: admin, token: baseToken } = await makeUser({
        role: 'admin',
        isEmailVerified: true,
        password: 'AdminPass123!'
      });

      // Step 1: Enroll MFA
      const enrollRes = await request(app)
        .post('/api/auth/mfa/enroll')
        .set('Authorization', `Bearer ${baseToken}`);
      expect(enrollRes.status).toBe(200);
      expect(enrollRes.body.secret).toBeTruthy();
      expect(enrollRes.body.otpauthUri).toContain('otpauth://totp/');

      const persistedBeforeVerify = await User.findById(admin._id).select('+mfa.secretEnc');
      expect(persistedBeforeVerify.mfa.enabled).toBe(false);
      expect(persistedBeforeVerify.mfa.secretEnc).not.toContain(enrollRes.body.secret);

      // Step 2: Wrong TOTP fails
      const badVerify = await request(app)
        .post('/api/auth/mfa/verify')
        .set('Authorization', `Bearer ${baseToken}`)
        .send({ code: '000000' });
      expect(badVerify.status).toBe(400);

      // Step 3: Valid TOTP enables MFA & grants recovery codes + upgraded token
      const now = Date.now();
      const firstCode = generateTotp(enrollRes.body.secret, now);
      const verifyRes = await request(app)
        .post('/api/auth/mfa/verify')
        .set('Authorization', `Bearer ${baseToken}`)
        .send({ code: firstCode });
      expect(verifyRes.status).toBe(200);
      expect(Array.isArray(verifyRes.body.recoveryCodes)).toBe(true);
      expect(verifyRes.body.recoveryCodes.length).toBe(8);
      expect(verifyRes.body.token).toBeTruthy();

      // Upgraded token passes admin endpoint
      const statsOk = await request(app)
        .get('/api/admin/stats')
        .set('Authorization', `Bearer ${verifyRes.body.token}`);
      expect(statsOk.status).toBe(200);

      // /api/auth/me hides internal MFA secrets/hashes
      const meRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${verifyRes.body.token}`);
      expect(meRes.status).toBe(200);
      expect(meRes.body.user.mfaEnabled).toBe(true);
      expect(meRes.body.user.mfa).toBeUndefined();

      // Step 4: Password-only login produces token without mfaVerifiedAt -> blocked by adminOnly
      const loginRes = await request(app)
        .post('/api/auth/login')
        .send({ email: admin.email, password: 'AdminPass123!' });
      expect(loginRes.status).toBe(200);

      const blockedStats = await request(app)
        .get('/api/admin/stats')
        .set('Authorization', `Bearer ${loginRes.body.token}`);
      expect(blockedStats.status).toBe(403);
      expect(blockedStats.body.code).toBe('MFA_REQUIRED');

      // Step 5: Replaying the already-used TOTP code fails with REPLAY
      const replayRes = await request(app)
        .post('/api/auth/mfa/challenge')
        .set('Authorization', `Bearer ${loginRes.body.token}`)
        .send({ code: firstCode });
      expect(replayRes.status).toBe(401);
      expect(replayRes.body.code).toBe('REPLAY');

      // Step 6: Next TOTP time-step (+30s within tolerance window) succeeds
      const nextStepCode = generateTotp(enrollRes.body.secret, now + 30000);
      const challengeOk = await request(app)
        .post('/api/auth/mfa/challenge')
        .set('Authorization', `Bearer ${loginRes.body.token}`)
        .send({ code: nextStepCode });
      expect(challengeOk.status).toBe(200);
      expect(challengeOk.body.token).toBeTruthy();

      const statsAfterChallenge = await request(app)
        .get('/api/admin/stats')
        .set('Authorization', `Bearer ${challengeOk.body.token}`);
      expect(statsAfterChallenge.status).toBe(200);

      // Step 7: Expired mfaVerifiedAt requires re-auth
      const staleToken = signAccessToken(admin, { mfaVerifiedAt: Date.now() - (13 * 60 * 60 * 1000) });
      const staleRes = await request(app)
        .get('/api/admin/stats')
        .set('Authorization', `Bearer ${staleToken}`);
      expect(staleRes.status).toBe(403);
      expect(staleRes.body.code).toBe('REAUTH_REQUIRED');

      // Step 8: Single-use recovery code succeeds once and fails on reuse
      const recovery = verifyRes.body.recoveryCodes[0];
      const recOk = await request(app)
        .post('/api/auth/mfa/challenge')
        .set('Authorization', `Bearer ${loginRes.body.token}`)
        .send({ recoveryCode: recovery });
      expect(recOk.status).toBe(200);

      const recReuse = await request(app)
        .post('/api/auth/mfa/challenge')
        .set('Authorization', `Bearer ${loginRes.body.token}`)
        .send({ recoveryCode: recovery });
      expect(recReuse.status).toBe(401);
      expect(recReuse.body.code).toBe('INVALID_RECOVERY_CODE');
    });
  });
});
