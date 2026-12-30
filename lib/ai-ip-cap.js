// A ceiling per address on the routes that call the model (security review 2026-12-20).
//
// Every AI feature is metered per user per day (lib/quota.js) — but a guest is a user, a
// guest costs one request to mint, and so "per user" was "per request" to anyone willing
// to script it: a fresh guest, a fresh day's allowance, on our bill. This counts the
// model-backed calls per IP per day, across instances (lib/rate-limit.js, durable), far
// above what a person planning a trip — or a household on one connection — ever makes.
// Admins are never capped. When it fires it says so in the log, because a real person
// behind a shared carrier address hitting it is a number we want to see, not guess at.
const jwt = require('jsonwebtoken');
const { JWT_SECRET, isAdmin } = require('./auth');
const { rateLimiter } = require('./rate-limit');

const DAILY_MAX = parseInt(process.env.AI_IP_DAILY_MAX, 10) || 600;
const limiter = rateLimiter({ windowMs: 24 * 60 * 60 * 1000, max: DAILY_MAX, durable: 'ai-ip' });

const { MODEL_ROUTES } = require('./model-routes');

async function aiIpCap(req, res, next) {
  if (req.method !== 'POST' || !MODEL_ROUTES.test(req.path)) return next();
  try {
    const header = req.headers.authorization || '';
    if (header.startsWith('Bearer ')) {
      const user = jwt.verify(header.slice(7), JWT_SECRET);
      if (await isAdmin({ user })) return next();
    }
  } catch { /* no valid token: counted like anyone */ }
  await limiter.prime(req.ip);
  if (limiter.blocked(req.ip)) {
    console.warn(`[ai-ip-cap] ${req.ip} reached ${DAILY_MAX} model calls today (${req.path})`);
    return res.status(429).json({ error: 'יותר מדי בקשות AI מהכתובת הזו היום — נסו שוב מחר', quota: 'ip' });
  }
  limiter.hit(req.ip);
  next();
}

// the same count, for a route that asks the model only sometimes (POST /api/trips, about a
// place no list knows): → may it ask now?
async function spendOne(ip) {
  await limiter.prime(ip);
  if (limiter.blocked(ip)) return false;
  limiter.hit(ip);
  return true;
}

module.exports = { aiIpCap, spendOne, MODEL_ROUTES };
