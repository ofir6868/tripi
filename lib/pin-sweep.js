// Put back the map pins a build could not.
//
// From 2026-12-12 Google's daily SearchText quota ran out most evenings while Photon was
// refusing this host, and every place verified after that was saved with no coordinates:
// 1,500-odd stops in two weeks, often whole days of a trip (lib/places.js, the third
// witness, has the story). The page places what it can from the visitor's browser, but
// only on the planner's own visit, and only near a destination that has a point of its
// own — a Phuket trip's Samui days never qualified. This is the server-side net under
// both: a few dozen stops per ring, Photon then Nominatim (both free, both OSM), paced by
// lib/places.js. Rung by .github/workflows/moments-clock.yml while the database is awake
// for the reminders anyway, again and again for as long as stops are waiting.
//
// Each ring also gives destinations saved without a point one (lib/dest-points.js).
//
// What it may do to a traveller's trip is deliberately narrow:
//   Writes      lat and lon, nothing else — not the title, not place_query, not ids.
//   Additive    only where lat IS NULL, re-checked in the UPDATE itself, so a pin set by
//               hand (or by the page) in the meantime always wins.
//   Careful     only a verdict of 'ok' that also sits where the trip is: near one of its
//               destinations, near a pinned stop of the same or a neighbouring day, or
//               in one of the trip's countries with the query's own city matched.
//   Bounded     recent trips only; each stop tried once a week at most; a time box per run.
const { pool } = require('./db');
const { verifyPlace, fileKnown } = require('./places');
const { storeDestPoints, ccOfName } = require('./dest-points');
const COUNTRIES = require('../public/js/countries.js');

const RECENT_DAYS = 30;
const PER_RUN = 40;
const TIME_BOX_MS = 45000;
const TRIED_SCOPE = 'pin_sweep.v1';
const DEST_KM = 80;   // the page's LOCATE_MAX_KM
const DAY_KM = 150;   // routes/ai.js DAY_SPREAD_KM

function km(a, b) {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad, dLon = (b.lon - a.lon) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}
const located = (p) => p && Number.isFinite(p.lat) && Number.isFinite(p.lon);

// does this answer sit where the trip is? (see the header: three ways to say yes)
function plausible(hit, item, trip) {
  if (!located(hit)) return false;
  if (trip.dests.some((d) => located(d) && km(hit, d) <= DEST_KM)) return true;
  const mates = trip.pinned.filter((s) => Math.abs(s.day_number - item.day_number) <= 1);
  if (mates.some((s) => km(hit, s) <= DAY_KM)) return true;
  return !!(hit.contextFull && hit.cc && trip.ccs.has(hit.cc));
}

// destinations saved without a point: filled from the country or the area's own pinned
// stops (lib/dest-points.js), no geocoder — cheap enough to do every ring, first
async function destPass() {
  const { rows } = await pool.query(
    `SELECT id, destinations FROM trips t
      WHERE t.created_at > now() - ($1 || ' days')::interval AND jsonb_typeof(t.destinations) = 'array'
        AND EXISTS (SELECT 1 FROM jsonb_array_elements(t.destinations) e WHERE e->>'lat' IS NULL OR e->>'lon' IS NULL)
      LIMIT 200`, [String(RECENT_DAYS * 2)]);
  let filled = 0;
  for (const t of rows) {
    const { rows: items } = await pool.query(
      'SELECT area, lat, lon FROM trip_items WHERE trip_id = $1 AND lat IS NOT NULL', [t.id]);
    const before = t.destinations;
    const after = await storeDestPoints(pool, t, items);
    if (after !== before) filled++;
  }
  return filled;
}

async function run({ limit = PER_RUN, timeBoxMs = TIME_BOX_MS } = {}) {
  const began = Date.now();
  // once per version of the name keys: the answers we hold, filed by name (lib/places.js)
  await fileKnown().catch((err) => console.warn('pin-sweep: filing known places failed —', err.message));
  const destTrips = await destPass().catch((err) => { console.warn('pin-sweep: destinations pass failed —', err.message); return 0; });
  if (destTrips) console.log(`pin-sweep: destination points filled on ${destTrips} trip(s)`);
  const { rows } = await pool.query(
    `SELECT i.id, i.trip_id, i.day_number, i.place_query
       FROM trip_items i JOIN trips t ON t.id = i.trip_id
      WHERE i.lat IS NULL AND i.place_query IS NOT NULL AND i.place_query <> ''
        AND t.created_at > now() - ($2 || ' days')::interval
        AND NOT EXISTS (SELECT 1 FROM api_cache c WHERE c.scope = $3 AND c.key = i.id::text
                          AND c.fetched_at > now() - interval '7 days')
      ORDER BY t.created_at DESC, i.day_number, i.sort_order, i.id
      LIMIT $1`, [limit, String(RECENT_DAYS), TRIED_SCOPE]);
  if (!rows.length) return { tried: 0, pinned: 0, left: 0 };

  const tripIds = [...new Set(rows.map((r) => r.trip_id))];
  const { rows: tripRows } = await pool.query('SELECT id, destinations FROM trips WHERE id = ANY($1)', [tripIds]);
  const { rows: pinRows } = await pool.query(
    'SELECT trip_id, day_number, lat, lon FROM trip_items WHERE trip_id = ANY($1) AND lat IS NOT NULL', [tripIds]);
  const trips = new Map(tripRows.map((t) => {
    const dests = (Array.isArray(t.destinations) ? t.destinations : []).filter(Boolean);
    const ccs = new Set(dests.flatMap((d) => [d.country, d.name]).filter(Boolean)
      .map((n) => ccOfName(n)).filter(Boolean));
    return [t.id, { dests, ccs, pinned: pinRows.filter((p) => p.trip_id === t.id) }];
  }));

  let tried = 0, pinned = 0, skipped = 0, photonSilent = 0;
  for (const it of rows) {
    if (Date.now() - began > timeBoxMs) break;
    const trip = trips.get(it.trip_id);
    // a long wait for Nominatim's slot is fine here: nobody is watching this run. Photon
    // is asked until it has been silent twice in this run — from this host it usually is,
    // and each silence costs seconds of the time box for nothing
    const askPhoton = photonSilent < 2;
    const v = await verifyPlace(it.place_query, { allowGoogle: false, nominatimWaitMs: 15000, nominatimVariants: 2, photon: askPhoton }).catch(() => null);
    if (askPhoton && v && v.verdict === 'skipped') photonSilent++;
    // no witness answered at all: not tried, ask again next ring
    if (!v || (v.verdict === 'skipped' && !v.nominatimAnswered)) { skipped++; continue; }
    tried++;
    if (v.verdict === 'ok' && v.best && trip && plausible(v.best, it, trip)) {
      const { rowCount } = await pool.query(
        'UPDATE trip_items SET lat = $1, lon = $2 WHERE id = $3 AND lat IS NULL', [v.best.lat, v.best.lon, it.id]);
      if (rowCount) {
        pinned++;
        trip.pinned.push({ trip_id: it.trip_id, day_number: it.day_number, lat: v.best.lat, lon: v.best.lon });
      }
    }
    await pool.query(
      `INSERT INTO api_cache (scope, key, value, fetched_at) VALUES ($1, $2, 'true', now())
       ON CONFLICT (scope, key) DO UPDATE SET fetched_at = now()`, [TRIED_SCOPE, String(it.id)]);
  }
  const out = { tried, pinned, skipped, ms: Date.now() - began };
  console.log(`pin-sweep: ${pinned} pinned of ${tried} answered (${skipped} no answer, photon ${photonSilent >= 2 ? 'silent' : 'asked'}) in ${out.ms}ms`);
  return out;
}

module.exports = { run, plausible };
