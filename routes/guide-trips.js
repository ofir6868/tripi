// Trips that open ready: a guide's route, a published trip's, and which guides answer a place.
//
// "לפתוח את המסלול כטיול שלי" under a guide: the guide's own route, already written with its
// hours and pins (lib/guide-trips), becomes the reader's trip in one request. No model, no
// geocoder and no map call, so there is nothing to wait for and nothing to ask permission for.
//
// It opens where a built trip opens: a draft of a guest or of an account, stage `done`, with
// the day names in place (so the page asks the model for none). `plan_state.guide` keeps
// where it came from, and brings a second press back to the trip the reader already has,
// with whatever they changed in it, instead of leaving another copy in "הטיולים שלי".
const express = require('express');
const { pool } = require('../lib/db');
const { authRequired } = require('../lib/auth');
const { rateLimiter } = require('../lib/rate-limit');
const { uniqueShareCode, newInviteToken, cleanPlanState } = require('../lib/trips');
const { inTransaction } = require('../lib/guest');
const { tripOf } = require('../lib/guide-trips/trip');
const { readyRoutes } = require('../lib/guide-trips/match');
const { copyStops, copyHotels, copyDayNames } = require('../lib/copy-trip');

const router = express.Router();
const openLimit = rateLimiter({ windowMs: 15 * 60 * 1000, max: 30, error: 'יותר מדי טיולים בבת אחת. נסו שוב בעוד כמה דקות' });

router.post('/api/guides/:slug/trip', openLimit.middleware, authRequired, async (req, res) => {
  const t = tripOf(req.params.slug);
  if (!t) return res.status(404).json({ error: 'למדריך הזה אין מסלול מוכן' });
  try {
    const out = await inTransaction(pool, async (client) => {
      // one press at a time per person: a double tap waits here and finds the first one's trip
      await client.query('SELECT id FROM users WHERE id = $1 FOR UPDATE', [req.user.id]);
      const { rows: mine } = await client.query(
        `SELECT t.share_code, t.days FROM trips t WHERE t.owner_id = $1 AND t.plan_state->>'guide' = $2
           AND EXISTS (SELECT 1 FROM trip_items i WHERE i.trip_id = t.id) ORDER BY t.id DESC LIMIT 1`,
        [req.user.id, t.plan_state.guide]);
      if (mine[0]) return { share_code: mine[0].share_code, days: mine[0].days, existing: true };
      const code = await uniqueShareCode(client);
      const { rows: [trip] } = await client.query(
        `INSERT INTO trips (owner_id, title, destination, country, description, cover_image, days, share_code, emoji, destinations, invite_token, is_draft, plan_state)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,true,$12) RETURNING id`,
        [req.user.id, t.title, t.destination, t.country, t.description, t.cover_image, t.days, code, '🧭',
          JSON.stringify(t.destinations), newInviteToken(), JSON.stringify(cleanPlanState(t.plan_state))]);
      const vals = [];
      const tuples = t.items.map((it, i) => {
        vals.push(trip.id, it.day_number, it.time_label, it.title, it.note, it.place_query, it.category, it.area, it.lat, it.lon, i);
        return `(${Array.from({ length: 11 }, (_, k) => '$' + (vals.length - 10 + k)).join(',')})`;
      });
      const { rows: stops } = await client.query(
        `INSERT INTO trip_items (trip_id, day_number, time_label, title, note, place_query, category, area, lat, lon, sort_order)
         VALUES ${tuples.join(',')} RETURNING id, day_number, category, sort_order`, vals);
      // each day's name hangs on one of its stops, as lib/day-names.js writes it
      const SKIP = new Set(['אוכל', 'נסיעה']);
      stops.sort((a, b) => a.sort_order - b.sort_order);
      const names = {};
      t.names.forEach((name, i) => {
        const day = stops.filter((s) => s.day_number === i + 1);
        names[i + 1] = { t: name, a: (day.find((s) => !SKIP.has(s.category)) || day[0]).id };
      });
      await client.query('UPDATE trips SET day_names = $2 WHERE id = $1', [trip.id, JSON.stringify(names)]);
      return { share_code: code, days: t.days, stops: stops.length, existing: false };
    });
    res.json(out);
  } catch (err) {
    // a guest folded into an account from another tab (routes/trips.js POST /api/trips)
    if (err.code === '23503') return res.status(401).json({ error: 'ההתחברות התחלפה. רעננו את הדף ונסו שוב' });
    console.error('guide trip', err);
    res.status(500).json({ error: 'לא הצלחנו לפתוח את המסלול. נסו שוב בעוד רגע' });
  }
});

// "לפתוח את המסלול כטיול שלי" on a public itinerary page (/itineraries/:id): another
// traveller's published route, the same way. Its button used to open the planner, which asked
// to build again, with AI, the route the reader had just read (Dec 26 2026: pressed twice,
// left with no trip). Without the dates, prices and booking details of whoever travelled it.
router.post('/api/itineraries/:id/trip', openLimit.middleware, authRequired, async (req, res) => {
  const id = /^\d{1,9}$/.test(req.params.id) ? Number(req.params.id) : 0;
  try {
    const out = await inTransaction(pool, async (client) => {
      await client.query('SELECT id FROM users WHERE id = $1 FOR UPDATE', [req.user.id]);
      const { rows: [src] } = await client.query('SELECT * FROM trips WHERE id = $1 AND is_public = true AND NOT is_draft', [id]);
      if (!src) return null;
      if (src.owner_id === req.user.id) return { share_code: src.share_code, days: src.days, existing: true };
      const { rows: mine } = await client.query(
        `SELECT t.share_code, t.days FROM trips t WHERE t.owner_id = $1 AND t.plan_state->>'copy_of' = $2
           AND EXISTS (SELECT 1 FROM trip_items i WHERE i.trip_id = t.id) ORDER BY t.id DESC LIMIT 1`, [req.user.id, String(id)]);
      if (mine[0]) return { share_code: mine[0].share_code, days: mine[0].days, existing: true };
      const code = await uniqueShareCode(client);
      const state = cleanPlanState({ stage: 'done', build: 'once', basics: true, copy_of: id });
      const { rows: [trip] } = await client.query(
        `INSERT INTO trips (owner_id, title, destination, country, description, cover_image, days, share_code, emoji, destinations, invite_token, day_titles, is_draft, plan_state)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,true,$13) RETURNING id`,
        [req.user.id, src.title, src.destination, src.country, src.description, src.cover_image, src.days, code, src.emoji,
          JSON.stringify(src.destinations || []), newInviteToken(), src.day_titles && JSON.stringify(src.day_titles), JSON.stringify(state)]);
      await copyStops(client, trip.id, id);
      await copyHotels(client, trip.id, id);
      await copyDayNames(client, trip.id, id);
      const { rows: [{ n }] } = await client.query('SELECT count(*)::int AS n FROM trip_items WHERE trip_id = $1', [trip.id]);
      return { share_code: code, days: src.days, stops: n, existing: false };
    });
    if (!out) return res.status(404).json({ error: 'המסלול הזה כבר לא מפורסם' });
    res.json(out);
  } catch (err) {
    if (err.code === '23503') return res.status(401).json({ error: 'ההתחברות התחלפה. רעננו את הדף ונסו שוב' });
    console.error('itinerary trip', err);
    res.status(500).json({ error: 'לא הצלחנו לפתוח את המסלול. נסו שוב בעוד רגע' });
  }
});

// GET /api/guides/ready?d=קיוטו|יפן&d=… → the ready routes for the places chosen on /plan,
// for whoever would rather not use the AI. From the repo alone: no database, no model.
router.get('/api/guides/ready', (req, res) => {
  const places = [].concat(req.query.d || []).slice(0, 8).map((x) => {
    const [name, country] = String(x).slice(0, 160).split('|');
    return { name, country: country || '' };
  });
  res.set('Cache-Control', 'public, max-age=3600').json({ routes: readyRoutes(places) });
});

module.exports = router;
