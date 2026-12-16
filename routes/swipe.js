// The deck of places shown while a trip builds (public/js/build-swipe.js; the decks
// themselves are lib/swipe-decks.js). One request per build, answered from the trip's own
// destinations, so the page never names a place for the server to look up.
const express = require('express');
const { pool } = require('../lib/db');
const { deckForTrip } = require('../lib/swipe-decks');
const { rateLimiter, codeMissLimit, CODE_MISS_ERROR } = require('../lib/rate-limit');

const router = express.Router();

const deckLimit = rateLimiter({
  windowMs: 10 * 60 * 1000,
  max: 30,
  error: 'יותר מדי בקשות — נסו שוב בעוד כמה דקות',
});

router.get('/api/trips/code/:code/swipe', async (req, res) => {
  try {
    if (codeMissLimit.blocked(req.ip)) return res.status(429).json({ error: CODE_MISS_ERROR });
    const { rows } = await pool.query('SELECT destinations FROM trips WHERE share_code = $1', [req.params.code]);
    if (!rows[0]) { codeMissLimit.hit(req.ip); return res.status(404).json({ error: 'הטיול לא נמצא' }); }
    if (deckLimit.blocked(req.ip)) return res.status(429).json({ error: 'יותר מדי בקשות — נסו שוב בעוד כמה דקות' });
    deckLimit.hit(req.ip);
    const dests = (Array.isArray(rows[0].destinations) ? rows[0].destinations : [])
      .filter((d) => d && d.name)
      .map((d) => ({ name: String(d.name), country: d.country ? String(d.country) : '', lat: typeof d.lat === 'number' ? d.lat : null, lon: typeof d.lon === 'number' ? d.lon : null }));
    const deck = await deckForTrip(dests, { deadlineMs: 6000 });
    res.set('Cache-Control', 'no-store');
    res.json(deck);
  } catch (err) {
    console.error('swipe deck failed:', err && err.message);
    res.json({ cards: [], pending: false });
  }
});

module.exports = router;
