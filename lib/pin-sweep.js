// Put back the map pins a build could not.
//
// From 2026-12-12 Google's daily SearchText quota ran out most evenings while Photon was
// refusing this host, and every place verified after that was saved with no coordinates:
// 1,500-odd stops in two weeks, often whole days of a trip (lib/places.js, the third
// witness, has the story). The page places what it can from the visitor's browser, but
// only on the planner's own visit, and only near a destination that has a point of its
// own — a Phuket trip's Samui days never qualified. This is the server-side net under
// both: a few dozen stops per ring, from Nominatim (free, OSM), paced by lib/places.js.
//
// Two clocks. Every morning the daily tick (Vercel's own scheduler, which keeps its hour)
// starts a chain through the exact clock (lib/clock.js): each round hands the queue the next
// one for as long as there is work, up to CHAIN_ROUNDS. And moments-clock.yml rings while it
// has the database awake for the reminders, so a trip built at noon is not left until
// morning. The GitHub schedule alone was not enough: "every hour" came every four, and the
// night of Dec 27 got one round. What each day came to is kept in pin_sweep_daily.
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
//   Bounded     newest trips first, each stop asked once a month (as long as an answer is
//               remembered, asking sooner is asking the memory); a time box per run.
//
// What the free geocoders do not know — small restaurants, beach clubs — Google does, and
// its 150 a day belong to whoever is planning. On Dec 27 one visitor's year-long trips spent
// them by the evening. So the sweep only takes what is about to expire: in the last two hours
// of Google's day (08:00-10:00 in Israel in winter, when the daily tick rings), whatever is
// left above a reserve, and never past the month's own pace. A day travellers used up gives
// it nothing, and that is the right order. Public trips first, then saved ones, then drafts.
const { pool } = require('./db');
const { verifyPlace, fileKnown, journeyStart } = require('./places');
const { clock, meter } = require('./api-budget');
const { CONSOLE_DAILY_QUOTA } = require('./google-skus');
const { storeDestPoints, ccOfName } = require('./dest-points');
const COUNTRIES = require('../public/js/countries.js');

const RECENT_DAYS = 30;     // for the destination points alone
const PER_RUN = 40;
const TIME_BOX_MS = 45000;
// v2: names in other words (lib/places.js) and journeys are matched since Dec 27, so the
// stops v1 gave up on are worth one more look
const TRIED_SCOPE = 'pin_sweep.v2';
const GOOGLE_SCOPE = 'pin_sweep_google.v1';
const GOOGLE_FROM_HOUR = 22;  // Pacific: the last two hours of Google's day
const GOOGLE_RESERVE = 40;    // left for whoever is planning in those two hours
const GOOGLE_PER_RUN = 15;
const GOOGLE_BY_HAND = 6;     // searches a ring by hand may spend at another hour, to see it work
const CHAIN_ROUNDS = 12;      // about nine minutes of a database that is awake anyway
const WAITING = "i.lat IS NULL AND i.place_query IS NOT NULL AND i.place_query <> ''";
const ASKED = (n) => `EXISTS (SELECT 1 FROM api_cache c WHERE c.scope = $${n} AND c.key = i.id::text
                          AND c.fetched_at > now() - interval '30 days')`;
const DEST_KM = 80;   // the page's LOCATE_MAX_KM
const DAY_KM = 150;   // routes/ai.js DAY_SPREAD_KM
const FAR_KM = 300;
const MEAL_KM = 15;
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
  const mates = trip.pinned.filter((s) => Math.abs(s.day_number - item.day_number) <= 1);
  // nobody crosses a city for a coffee: with three stops around it on the map, a meal or a
  // shop is beside one of them, or it is another branch. "Tazza d'Oro, Rome" was the one in
  // Ostia, and "Reflections, New York" a bar 220 km up the state (Dec 28)
  if ((item.category === 'אוכל' || item.category === 'קניות') && mates.length >= 3 && !mates.some((s) => km(hit, s) <= MEAL_KM)) return false;
  if (trip.dests.some((d) => located(d) && km(hit, d) <= DEST_KM)) return true;
  if (mates.some((s) => km(hit, s) <= DAY_KM)) return true;
  // the days around it stand somewhere else entirely, and this is no journey: "Glyfada
  // Beach, Glyfada, Greece" is a beach of Athens and one of Corfu, and only they tell (Dec 28)
  if (mates.length && item.category !== 'נסיעה' && !mates.some((s) => km(hit, s) <= FAR_KM)) return false;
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

// how many text searches the sweep may still make today: what the day has left above the
// reserve, and what the month's pace has left with a full day of travellers set aside
function googleSpare({ usedToday, usedMonth, monthLimit }, at = new Date()) {
  if (clock.ptParts(at).h < GOOGLE_FROM_HOUR) return 0;
  const today = CONSOLE_DAILY_QUOTA.SearchText - GOOGLE_RESERVE - usedToday;
  const pace = Math.floor(monthLimit * clock.ptParts(at).d / clock.daysInMonth(at));
  return Math.max(0, Math.min(today, pace - CONSOLE_DAILY_QUOTA.SearchText - usedMonth));
}
const NOTHING = { tried: 0, pinned: 0 };
async function googlePass(deadline, { byHand = false } = {}) {
  if (!process.env.GOOGLE_PLACES_API_KEY) return NOTHING;
  if (!byHand && clock.ptParts().h < GOOGLE_FROM_HOUR) return NOTHING;
  const { rows: [day] } = await pool.query(
    "SELECT ok + timeouts AS n, rejected FROM api_usage_daily WHERE meter = 'place_search' AND day = $1", [clock.day()]);
  // Google already said the day is spent
  if (day && Number(day.rejected) > 0) return NOTHING;
  const m = meter('place_search');
  const usedMonth = await m.used();
  if (usedMonth === null) return NOTHING;
  const spare = byHand ? GOOGLE_BY_HAND
    : googleSpare({ usedToday: day ? Number(day.n) : 0, usedMonth, monthLimit: m.limit === null ? Infinity : m.limit });
  // a name Google knows by another word costs two searches (English, then the local language)
  const limit = Math.min(GOOGLE_PER_RUN, Math.floor(spare / 2));
  if (limit < 1) return NOTHING;
  // only what the free witnesses were already asked about
  const { rows } = await pool.query(
    `SELECT i.id, i.trip_id, i.day_number, i.place_query, i.category
       FROM trip_items i JOIN trips t ON t.id = i.trip_id
      WHERE ${WAITING} AND ${ASKED(2)} AND NOT ${ASKED(3)}
      ORDER BY t.is_public DESC, t.is_draft, t.created_at DESC, i.day_number, i.sort_order, i.id
      LIMIT $1`, [limit, TRIED_SCOPE, GOOGLE_SCOPE]);
  if (!rows.length) return NOTHING;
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

async function freePass(limit, deadline) {
  const { rows } = await pool.query(
    `SELECT i.id, i.trip_id, i.day_number, i.place_query, i.category
       FROM trip_items i JOIN trips t ON t.id = i.trip_id
      WHERE ${WAITING} AND NOT ${ASKED(2)}
      ORDER BY t.created_at DESC, i.day_number, i.sort_order, i.id
      LIMIT $1`, [limit, TRIED_SCOPE]);
  if (!rows.length) return { ...NOTHING, skipped: 0 };
  const trips = await tripsOf(rows);
  let tried = 0, pinned = 0, skipped = 0;
  for (const it of rows) {
    if (Date.now() > deadline) break;
    // a long wait for Nominatim's slot is fine here: nobody is watching this run. Photon is
    // not asked: it mostly refuses this host, and nobody checks what it says here. "Lumpini
    // Park, Bangkok" came back as a block of flats of that name 13 km away (Dec 28), where
    // Nominatim, held to more (lib/places.js), knew the park
    const q = askFor(it);
    if (!q) { tried++; await markTried(TRIED_SCOPE, it.id); continue; }
    const v = await verifyPlace(q, { allowGoogle: false, nominatimWaitMs: 15000, nominatimVariants: 2, photon: false }).catch(() => null);
    // no witness answered at all: not tried, ask again next ring
    if (!v || (v.verdict === 'skipped' && !v.nominatimAnswered)) { skipped++; continue; }
    tried++;
    if (await store(v, it, trips.get(it.trip_id))) pinned++;
    await markTried(TRIED_SCOPE, it.id);
  }
  return { tried, pinned, skipped };
}

// One trip, right after its first build: the stops the map had not answered about when the
// route opened (routes/ai.js repairPlaces, `until`). The lookups that were on their way
// then have mostly landed in the cache since. What stays without a pin waits for the rounds.
async function pinTrip(tripId, { timeBoxMs = 60000 } = {}) {
  const deadline = Date.now() + timeBoxMs;
  const { rows } = await pool.query(
    `SELECT i.id, i.trip_id, i.day_number, i.place_query, i.category FROM trip_items i
      WHERE ${WAITING} AND i.trip_id = $1 ORDER BY i.day_number, i.sort_order, i.id LIMIT 80`, [tripId]);
  if (!rows.length) return 0;
  const trips = await tripsOf(rows);
  let pinned = 0;
  // three at a time: the geocoders' own limiters pace them
  await Promise.all([0, 1, 2].map(async (lane) => {
    for (let k = lane; k < rows.length && Date.now() < deadline; k += 3) {
      const q = askFor(rows[k]);
      const v = q && await verifyPlace(q).catch(() => null);
      if (await store(v, rows[k], trips.get(tripId))) pinned++;
    }
  }));
  console.log(`pins behind the build: ${pinned} of ${rows.length} in trip ${tripId}`);
  return pinned;
}

// ---- the record ----
// One row per day in Israel, kept: Vercel's log forgets within the hour. waiting = named
// stops with no pin; unscanned = those of them the free witnesses were not asked about yet.
const DAY = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem' });
async function record(out) {
  const { rows: [left] } = await pool.query(
    `SELECT count(*)::int AS waiting, count(*) FILTER (WHERE NOT ${ASKED(1)})::int AS unscanned
       FROM trip_items i WHERE ${WAITING}`, [TRIED_SCOPE]);
  await pool.query(
    `INSERT INTO pin_sweep_daily (day, rounds, tried, pinned, google_tried, google_pinned, no_answer, waiting, unscanned, last_error)
     VALUES ($1, 1, $2, $3, $4, $5, $6, $7, $8, $9)
     ON CONFLICT (day) DO UPDATE SET
       rounds = pin_sweep_daily.rounds + 1,
       tried = pin_sweep_daily.tried + EXCLUDED.tried,
       pinned = pin_sweep_daily.pinned + EXCLUDED.pinned,
       google_tried = pin_sweep_daily.google_tried + EXCLUDED.google_tried,
       google_pinned = pin_sweep_daily.google_pinned + EXCLUDED.google_pinned,
       no_answer = pin_sweep_daily.no_answer + EXCLUDED.no_answer,
       waiting = EXCLUDED.waiting, unscanned = EXCLUDED.unscanned,
       last_error = COALESCE(EXCLUDED.last_error, pin_sweep_daily.last_error), updated_at = now()`,
    [DAY.format(new Date()), out.free.tried, out.free.pinned, out.google.tried, out.google.pinned, out.free.skipped || 0,
      left.waiting, left.unscanned, out.error]);
  return left;
}

// one round. tried / pinned count both roads; `tried` > 0 means another round has work to do
async function run({ limit = PER_RUN, timeBoxMs = TIME_BOX_MS, googleByHand = false } = {}) {
  const deadline = Date.now() + timeBoxMs;
  const errors = [];
  const guard = (what, empty) => (err) => { errors.push(`${what}: ${err.message}`); console.warn(`pin-sweep: ${what} failed —`, err.message); return empty; };
  // once per version of the name keys: the answers we hold, filed by name (lib/places.js)
  await fileKnown().catch(guard('filing known places', null));
  const destTrips = await destPass().catch(guard('destinations pass', 0));
  if (destTrips) console.log(`pin-sweep: destination points filled on ${destTrips} trip(s)`);
  // Google's leftovers first: they expire, and the free witnesses will be there next round
  const google = await googlePass(deadline, { byHand: googleByHand }).catch(guard('google pass', NOTHING));
  const free = await freePass(limit, deadline).catch(guard('free pass', { ...NOTHING, skipped: 0 }));
  const out = { free, google, error: errors.length ? errors.join('; ').slice(0, 300) : null };
  const left = await record(out).catch(guard('the daily record', {}));
  const sum = { tried: free.tried + google.tried, pinned: free.pinned + google.pinned, google: google.tried, skipped: free.skipped, ...left };
  console.log(`pin-sweep: ${JSON.stringify(sum)}`);
  return sum;
}

// The morning chain: round n, then the queue brings round n + 1 (lib/reminders.js ring).
// The key names the day and the round, so a second copy of a message starts nothing twice.
const nextRound = (round, day) => require('./clock').ringAt(new Date(Date.now() + 2000), { type: 'pins', round, day }, `pins-${day}-${round}`);
const startChain = (tag = '') => nextRound(1, DAY.format(new Date()) + tag);
async function chain({ round = 1, day } = {}) {
  const out = await run();
  if (out.tried > 0 && round < CHAIN_ROUNDS) await nextRound(round + 1, day);
  return out;
}

module.exports = { run, pinTrip, chain, startChain, plausible, googleSpare, CHAIN_ROUNDS };
