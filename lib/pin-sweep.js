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
//   Bounded     recent trips, and the public ones everybody sees and copies; each stop tried
//               once a week at most; a time box per run.
//
// What the free geocoders do not know — small restaurants, beach clubs — Google does, and
// its day is often spent just when a long trip is being built (Dec 27: a 30-day Thailand
// lost its last stops that way, and nobody ever asked Google again). So the last hours
// before Google's day turns over, when Israel is asleep and what is left of the 150 would
// expire unused, go to those stops (googlePass): each asked once a month at most.
const { pool } = require('./db');
const { verifyPlace, fileKnown, journeyStart } = require('./places');
const { clock } = require('./api-budget');
const { CONSOLE_DAILY_QUOTA } = require('./google-skus');
const { storeDestPoints, ccOfName } = require('./dest-points');
const COUNTRIES = require('../public/js/countries.js');

const RECENT_DAYS = 30;
const PER_RUN = 40;
const TIME_BOX_MS = 45000;
// v2: names in other words (lib/places.js) and journeys are matched since Dec 27, so the
// stops v1 gave up on are worth one more look
const TRIED_SCOPE = 'pin_sweep.v2';
const GOOGLE_SCOPE = 'pin_sweep_google.v1';
const GOOGLE_FROM_HOUR = 18;  // Pacific: the last six hours of Google's day, 04:00-10:00 in Israel
const GOOGLE_RESERVE = 30;    // left for whoever is planning at that hour
const GOOGLE_PER_RUN = 15;
const WAITING = `i.lat IS NULL AND i.place_query IS NOT NULL AND i.place_query <> ''
        AND (t.created_at > now() - ($2 || ' days')::interval OR t.is_public)`;
const DEST_KM = 80;   // the page's LOCATE_MAX_KM
const DAY_KM = 150;   // routes/ai.js DAY_SPREAD_KM
const NAMESAKE_KM = 40; // the same, for a pin whose city never matched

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
  // the name and the country only: a namesake until the day's own stops say otherwise. "Ploy
  // Seafood, Kanchanaburi" is in Pattaya, and passed by the point of all of Thailand (Dec 27)
  if (hit.contextFull === false) {
    return trip.pinned.some((s) => Math.abs(s.day_number - item.day_number) <= 1 && km(hit, s) <= NAMESAKE_KM);
  }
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

async function tripsOf(rows) {
  const tripIds = [...new Set(rows.map((r) => r.trip_id))];
  const { rows: tripRows } = await pool.query('SELECT id, destinations FROM trips WHERE id = ANY($1)', [tripIds]);
  const { rows: pinRows } = await pool.query(
    'SELECT trip_id, day_number, lat, lon FROM trip_items WHERE trip_id = ANY($1) AND lat IS NOT NULL', [tripIds]);
  return new Map(tripRows.map((t) => {
    const dests = (Array.isArray(t.destinations) ? t.destinations : []).filter(Boolean);
    const ccs = new Set(dests.flatMap((d) => [d.country, d.name]).filter(Boolean)
      .map((n) => ccOfName(n)).filter(Boolean));
    return [t.id, { dests, ccs, pinned: pinRows.filter((p) => p.trip_id === t.id) }];
  }));
}
// a verdict that may be written: → was a pin set
async function store(v, it, trip) {
  if (!v || v.verdict !== 'ok' || !v.best || !trip || !plausible(v.best, it, trip)) return false;
  const { rowCount } = await pool.query(
    'UPDATE trip_items SET lat = $1, lon = $2 WHERE id = $3 AND lat IS NULL', [v.best.lat, v.best.lon, it.id]);
  if (rowCount) trip.pinned.push({ trip_id: it.trip_id, day_number: it.day_number, lat: v.best.lat, lon: v.best.lon });
  return rowCount > 0;
}
const markTried = (scope, id) => pool.query(
  `INSERT INTO api_cache (scope, key, value, fetched_at) VALUES ($1, $2, 'true', now())
   ON CONFLICT (scope, key) DO UPDATE SET fetched_at = now()`, [scope, String(id)]);
// what to ask for: the stop's own query, the start of a journey, or null for a journey
// between two towns, which has no point of its own
const askFor = (it) => {
  const start = journeyStart(it.place_query, it.category === 'נסיעה');
  return start === undefined ? it.place_query : start;
};

// how many text searches Google's day has left for this, 0 outside its last hours
function googleSpare(usedToday, at = new Date()) {
  if (clock.ptParts(at).h < GOOGLE_FROM_HOUR) return 0;
  return Math.max(0, CONSOLE_DAILY_QUOTA.SearchText - GOOGLE_RESERVE - usedToday);
}
async function googlePass(deadline) {
  if (!process.env.GOOGLE_PLACES_API_KEY || clock.ptParts().h < GOOGLE_FROM_HOUR) return { tried: 0, pinned: 0 };
  const { rows: used } = await pool.query(
    "SELECT ok + timeouts AS n, rejected, refused FROM api_usage_daily WHERE meter = 'place_search' AND day = $1", [clock.day()]);
  // Google already said the day is spent: nothing left to use up
  if (used[0] && Number(used[0].rejected) > 0) return { tried: 0, pinned: 0 };
  // a name Google knows by another word costs two searches (English, then the local language)
  const limit = Math.min(GOOGLE_PER_RUN, Math.floor(googleSpare(used[0] ? Number(used[0].n) : 0) / 2));
  if (limit < 1) return { tried: 0, pinned: 0 };
  const { rows } = await pool.query(
    `SELECT i.id, i.trip_id, i.day_number, i.place_query, i.category
       FROM trip_items i JOIN trips t ON t.id = i.trip_id
      WHERE ${WAITING}
        AND NOT EXISTS (SELECT 1 FROM api_cache c WHERE c.scope = $3 AND c.key = i.id::text
                          AND c.fetched_at > now() - interval '30 days')
      ORDER BY t.created_at DESC, i.day_number, i.sort_order, i.id
      LIMIT $1`, [limit, String(RECENT_DAYS), GOOGLE_SCOPE]);
  if (!rows.length) return { tried: 0, pinned: 0 };
  const trips = await tripsOf(rows);
  let tried = 0, pinned = 0;
  for (const it of rows) {
    if (Date.now() > deadline) break;
    const q = askFor(it);
    const v = q ? await verifyPlace(q, { photon: false, nominatimWaitMs: 0 }).catch(() => null) : { verdict: 'none' };
    if (!v || v.verdict === 'skipped') break; // the budget or Google said stop: tomorrow
    tried++;
    // nobody looks at this answer before the traveller does: the city has to match too, not
    // only the country, or a branch in the next town would do; nor a shop named after it
    const sure = !(v.best && (v.best.contextFull === false || v.best.trade));
    if (sure && await store(v, it, trips.get(it.trip_id))) pinned++;
    await markTried(GOOGLE_SCOPE, it.id);
  }
  console.log(`pin-sweep: google's spare searches pinned ${pinned} of ${tried}`);
  return { tried, pinned };
}

async function run({ limit = PER_RUN, timeBoxMs = TIME_BOX_MS } = {}) {
  const began = Date.now();
  // once per version of the name keys: the answers we hold, filed by name (lib/places.js)
  await fileKnown().catch((err) => console.warn('pin-sweep: filing known places failed —', err.message));
  const destTrips = await destPass().catch((err) => { console.warn('pin-sweep: destinations pass failed —', err.message); return 0; });
  if (destTrips) console.log(`pin-sweep: destination points filled on ${destTrips} trip(s)`);
  const { rows } = await pool.query(
    `SELECT i.id, i.trip_id, i.day_number, i.place_query, i.category
       FROM trip_items i JOIN trips t ON t.id = i.trip_id
      WHERE ${WAITING}
        AND NOT EXISTS (SELECT 1 FROM api_cache c WHERE c.scope = $3 AND c.key = i.id::text
                          AND c.fetched_at > now() - interval '7 days')
      ORDER BY t.created_at DESC, i.day_number, i.sort_order, i.id
      LIMIT $1`, [limit, String(RECENT_DAYS), TRIED_SCOPE]);
  // the free witnesses first; Google's leftovers only once they have nothing waiting
  if (!rows.length) {
    const g = await googlePass(began + timeBoxMs).catch((err) => { console.warn('pin-sweep: google pass failed —', err.message); return { tried: 0, pinned: 0 }; });
    return { ...g, left: 0 };
  }
  const trips = await tripsOf(rows);

  let tried = 0, pinned = 0, skipped = 0, photonSilent = 0;
  for (const it of rows) {
    if (Date.now() - began > timeBoxMs) break;
    const trip = trips.get(it.trip_id);
    // a long wait for Nominatim's slot is fine here: nobody is watching this run. Photon
    // is asked until it has been silent twice in this run — from this host it usually is,
    // and each silence costs seconds of the time box for nothing
    const askPhoton = photonSilent < 2;
    const q = askFor(it);
    if (!q) { tried++; await markTried(TRIED_SCOPE, it.id); continue; }
    const v = await verifyPlace(q, { allowGoogle: false, nominatimWaitMs: 15000, nominatimVariants: 2, photon: askPhoton }).catch(() => null);
    if (askPhoton && v && v.verdict === 'skipped') photonSilent++;
    // no witness answered at all: not tried, ask again next ring
    if (!v || (v.verdict === 'skipped' && !v.nominatimAnswered)) { skipped++; continue; }
    tried++;
    if (await store(v, it, trip)) pinned++;
    await markTried(TRIED_SCOPE, it.id);
  }
  const out = { tried, pinned, skipped, ms: Date.now() - began };
  console.log(`pin-sweep: ${pinned} pinned of ${tried} answered (${skipped} no answer, photon ${photonSilent >= 2 ? 'silent' : 'asked'}) in ${out.ms}ms`);
  return out;
}

module.exports = { run, plausible, googleSpare };
