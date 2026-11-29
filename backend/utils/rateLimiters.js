const { rateLimit, MemoryStore } = require('express-rate-limit');
const { getRedisClient } = require('../config/redis');

const INCR_LUA = `
local hits = redis.call('INCR', KEYS[1])
if hits == 1 then
  redis.call('PEXPIRE', KEYS[1], ARGV[1])
end
local pttl = redis.call('PTTL', KEYS[1])
if pttl < 0 then
  redis.call('PEXPIRE', KEYS[1], ARGV[1])
  pttl = tonumber(ARGV[1])
end
return { hits, pttl }
`;

const createSharedStore = (prefix = 'rl:', clientProvider = getRedisClient) => {
  const memory = new MemoryStore();
  let windowMs = 60 * 1000;
  const fullKey = (key) => `${prefix}${key}`;

  return {
    localKeys: false,
    prefix,
    init(options) {
      windowMs = options.windowMs || windowMs;
      if (typeof memory.init === 'function') {
        memory.init(options);
      }
    },
    async increment(key) {
      const fallback = async () => {
        const res = await memory.increment(key);
        return { totalHits: res.totalHits, resetTime: res.resetTime };
      };
      const client = typeof clientProvider === 'function' ? clientProvider() : null;
      if (!client) {
        return fallback();
      }
      try {
        const res = await client.eval(INCR_LUA, 1, fullKey(key), String(windowMs));
        const totalHits = Number(Array.isArray(res) ? res[0] : res) || 1;
        const pttl = Number(Array.isArray(res) ? res[1] : windowMs);
        const resetTime = new Date(Date.now() + (pttl > 0 ? pttl : windowMs));
        return { totalHits, resetTime };
      } catch {
        return fallback();
      }
    },
    async decrement(key) {
      const client = typeof clientProvider === 'function' ? clientProvider() : null;
      if (!client) {
        return memory.decrement(key);
      }
      try {
        await client.decr(fullKey(key));
      } catch {
        return memory.decrement(key);
      }
    },
    async resetKey(key) {
      const client = typeof clientProvider === 'function' ? clientProvider() : null;
      if (!client) {
        return memory.resetKey(key);
      }
      try {
        await client.del(fullKey(key));
      } catch {
        return memory.resetKey(key);
      }
    },
    shutdown() {
      if (typeof memory.shutdown === 'function') {
        return memory.shutdown();
      }
    }
  };
};

const userKeyGenerator = (req) => {
  return req.user && req.user._id ? req.user._id.toString() : (req.ip || 'anonymous');
};

const makeLimiter = ({ prefix, windowMs, max, message }) => {
  return rateLimit({
    windowMs,
    max,
    store: createSharedStore(prefix),
    standardHeaders: true,
    legacyHeaders: false,
    validate: { keyGeneratorIpFallback: false },
    keyGenerator: userKeyGenerator,
    handler: (req, res) => {
      res.status(429).json({
        success: false,
        message: message || 'Too many requests. Please slow down and try again later.'
      });
    }
  });
};

const reviewLimiter = makeLimiter({
  prefix: 'rl:review:',
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: 'Too many reviews submitted. Please wait a few minutes before submitting another review.'
});

const disputeLimiter = makeLimiter({
  prefix: 'rl:dispute:',
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: 'Too many dispute requests. Please wait before raising another dispute.'
});

const uploadLimiter = makeLimiter({
  prefix: 'rl:upload:',
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: 'Upload limit reached. Please wait a few minutes before uploading more files.'
});

const walletLimiter = makeLimiter({
  prefix: 'rl:wallet:',
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: 'Too many wallet transactions requested. Please wait before trying again.'
});

const messageLimiter = makeLimiter({
  prefix: 'rl:message:',
  windowMs: 60 * 1000,
  max: 30,
  message: 'You are sending messages too quickly. Please slow down.'
});

module.exports = {
  createSharedStore,
  reviewLimiter,
  disputeLimiter,
  uploadLimiter,
  walletLimiter,
  messageLimiter
};
