// GET /api/towns?q=Agrigento|37.3|13.6;Syracuse|37.1|15.3 → { names: ["אגריג'נטו", …] }
// In the order asked: a name, null for a town with no Hebrew name, false for one nobody
// could be asked about just now. Public map facts, the same for everyone, so the edge may
// keep an answer that is whole.
const express = require('express');
const { townName } = require('../lib/town-names');
const { rateLimiter } = require('../lib/rate-limit');

const router = express.Router();
const limit = rateLimiter({ windowMs: 10 * 60 * 1000, max: 40, error: 'יותר מדי בקשות — נסו שוב בעוד כמה דקות' });

router.get('/api/towns', limit.middleware, async (req, res) => {
  const asks = String(req.query.q || '').slice(0, 2400).split(';').slice(0, 20)
    .map((x) => x.split('|')).map(([name, lat, lon]) => ({ name, lat: parseFloat(lat), lon: parseFloat(lon) }));
  const names = await Promise.all(asks.map((a) => townName(a.name, a.lat, a.lon).catch(() => false)));
  if (!names.includes(false)) res.set('Cache-Control', 'public, max-age=86400, s-maxage=2592000');
  res.json({ names });
});

module.exports = router;
