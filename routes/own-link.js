// The link a maker sends themselves, made and opened. The rules are in lib/own-link.js.
const express = require('express');
const { pool } = require('../lib/db');
const { authOptional, readToken } = require('../lib/auth');
const { tripWithEditAuth } = require('../lib/trips');
const { rateLimiter, codeMissLimit, codeMiss, CODE_MISS_ERROR } = require('../lib/rate-limit');
const { signUserToken } = require('./auth');
const testTraffic = require('../lib/test-traffic');
const wayBack = require('../lib/way-back');
const ownLink = require('../lib/own-link');

const router = express.Router();

// a new device is a new guest, with AI quotas of its own: paced like minting one (routes/auth.js)
const openLimit = rateLimiter({
  windowMs: 15 * 60 * 1000, max: 30, durable: 'own-link',
  error: 'יותר מדי נסיונות. נסו שוב בעוד רבע שעה',
});

// asked for when the sheet with the button goes up, so the tap itself opens WhatsApp
router.post('/api/trips/code/:code/own-link', authOptional, async (req, res) => {
  res.set('Cache-Control', 'no-store');
  try {
    const trip = await tripWithEditAuth(req, res);
    if (!trip) return;
    // a friend who edits the trip has no such link to give
    if (!trip.mine) return res.status(403).json({ error: 'הקישור האישי הוא של מי שיצר את הטיול' });
    res.json({ key: await ownLink.mint(pool, trip) });
  } catch (err) {
    console.error('own link:', err.message);
    res.status(500).json({ error: 'שגיאת שרת' });
  }
});

// Who this browser is. A sign-in that cannot be read is never taken for "nobody": a new guest
// would be written over it, and with it the way to that person's other trips.
async function whoAsks(req) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) {
    const user = await readToken(header.slice(7));
    return user ? { user } : { expired: true };
  }
  // the page's storage was emptied, but the server's cookie still knows them
  const kept = await wayBack.person(req);
  return kept ? { user: kept.user, back: kept } : { user: null };
}

router.post('/api/trips/code/:code/own', openLimit.middleware, async (req, res) => {
  res.set('Cache-Control', 'no-store');
  if (!/^(same-origin|none)?$/.test(req.get('sec-fetch-site') || '')) return res.status(403).json({ error: 'לא מכאן' });
  try {
    if (codeMissLimit.blocked(req.ip)) return res.status(429).json({ error: CODE_MISS_ERROR });
    const who = await whoAsks(req);
    if (who.expired) return res.status(401).json({ error: 'ההתחברות פגה, נא להתחבר מחדש', expired: true });
    const r = await ownLink.open(pool, req.params.code, String((req.body || {}).key || ''), who.user);
    if (!r) { codeMiss(req); return res.status(404).json({ error: 'הטיול לא נמצא' }); }
    if (r.as === 'account') return res.status(409).json({ error: 'הטיול שמור בחשבון. מתחברים, והוא נפתח', login: true });
    if (r.as === 'nobody') return res.status(410).json({ error: 'הקישור האישי כבר לא בתוקף' });
    const out = {
      as: r.as, first: !!r.first, maker: r.trip.owner_id,
      days_since_made: Math.max(0, Math.floor((Date.now() - new Date(r.trip.created_at).getTime()) / 864e5)),
    };
    const person = r.user || (who.back && who.back.user);
    if (person) {
      const extra = (r.user ? testTraffic.isTest() : who.back.test) ? { test: true } : {};
      out.token = signUserToken(person, extra);
      out.user = { id: person.id, name: person.name, email: person.email, is_admin: !!person.is_admin, is_guest: !!person.is_guest };
      wayBack.leave(res, person, extra);
    }
    res.json(out);
  } catch (err) {
    console.error('own link:', err.message);
    res.status(503).json({ error: 'מסד הנתונים לא זמין כרגע — נסו שוב בעוד רגע' });
  }
});

module.exports = router;
