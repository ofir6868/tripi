// The three questions the mail sender asks (lib/outbox.js, tools/outbox/sender.gs): take my
// key, what is next, and here is how it went. Nothing here puts a letter in the queue.
const express = require('express');
const outbox = require('../lib/outbox');
const { rateLimiter } = require('../lib/rate-limit');

const router = express.Router();
const { middleware: limit } = rateLimiter({ windowMs: 60_000, max: 30, error: 'too many requests' });
const bearer = (req) => (req.headers.authorization || '').replace(/^Bearer /, '');

const answer = (job) => async (req, res) => {
  res.set('Cache-Control', 'no-store');
  try {
    const out = await job(req);
    if (!out) return res.status(401).json({ error: 'not paired' });
    return res.json(out);
  } catch (err) {
    console.error(`outbox: ${req.path} failed — ${err.message}`);
    return res.status(500).json({ error: 'try again later' });
  }
};

router.post('/api/outbox/pair', limit, answer((req) => outbox.pair((req.body || {}).code, bearer(req))));
router.post('/api/outbox/next', limit, answer((req) => outbox.next(bearer(req))));
router.post('/api/outbox/report', limit, answer((req) => outbox.report(bearer(req), req.body || {})));

module.exports = router;
