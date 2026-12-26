// The published trips, readable without waking the database.
//
// The guides ("מסלולים של מטיילים" under /destinations/:slug), /itineraries, each trip's own
// page and the sitemap all show the same few public trips, and are read mostly by crawlers.
// Vercel's edge keeps those pages, but every deploy empties it (28 deploys on Dec 22 2026)
// and every page is its own miss, so a crawler asking for one guide every few minutes woke
// the free Neon compute for five minutes each time, around the clock: the week to Dec 26 it
// ran 2.8 CU-hours a day, on the way to the month's 100, and outside our own tests it was
// awake 40% of the time.
//
// So the list lives in Vercel's Runtime Cache, which a deploy does not empty. It is read
// from the database in three cases only: the copy is missing (new, evicted or KEEP_S old), a
// scheduled ring has woken the database anyway (routes/cron.js), or somebody has just
// changed what the public sees (`watch`, below). Every one of those writes it back.
//
// The free plan gives 1M reads of 8 KB a month and never charges past that, it only pauses:
// then, and off Vercel, there is no cache and every read asks the database, as before.
const crypto = require('crypto');
const { pool } = require('./db');
const { keepAlive } = require('./background');

// hashed as getCache() hashes its keys. The Hobby cache is shared by all of the team's
// projects, so the name says whose it is; a change to the shape of the copy is a new version
const KEY = crypto.createHash('sha256').update('tripmaker:public-trips:v1').digest('hex');
const KEEP_S = 3 * 24 * 3600; // the longest a copy lives if no ring and no change replaces it
const MEMORY_MS = 60 * 1000; // an instance's own copy, for a crawler that takes page after page
const MAX_TRIPS = 2000; // what the sitemap has always listed at most
const MAX_STOPS = 400; // a page's stops, as the page has always read them
const MAX_CHARS = 1_900_000; // the platform's 2 MB an item, less some room

// The same hook getCache() of @vercel/functions reads, looked up the way lib/background.js
// does it. Null outside a request and off Vercel.
const CONTEXT = Symbol.for('@vercel/request-context');
function cache() {
  try {
    const ctx = globalThis[CONTEXT] && globalThis[CONTEXT].get && globalThis[CONTEXT].get();
    return (ctx && ctx.cache) || null;
  } catch { return null; }
}

let mine = null; // { trips, until }
const remember = (trips) => { mine = { trips, until: Date.now() + MEMORY_MS }; return trips; };

// Everything the pages print and nothing else: no notes, prices or coordinates. share_code
// is here for `watch` alone; every reader below leaves it out.
async function readDb() {
  const { rows } = await pool.query(
    `SELECT t.id, t.owner_id, t.title, t.destination, t.country, t.description, t.cover_image, t.days, t.emoji, t.likes, t.share_code,
            to_char(t.created_at, 'YYYY-MM-DD') AS lastmod,
            (SELECT count(*)::int FROM trip_items i WHERE i.trip_id = t.id) AS stops,
            COALESCE((SELECT json_agg(json_build_array(s.day_number, s.time_label, s.title, s.area)
                                      ORDER BY s.day_number, s.time_label NULLS LAST, s.sort_order, s.id)
                        FROM (SELECT * FROM trip_items i WHERE i.trip_id = t.id
                               ORDER BY day_number, time_label NULLS LAST, sort_order, id LIMIT ${MAX_STOPS}) s), '[]') AS items
       FROM trips t WHERE t.is_public = true AND NOT t.is_draft
      ORDER BY t.likes DESC, t.id DESC LIMIT ${MAX_TRIPS}`);
  return rows;
}

// Ask the database and keep the answer. An error is the caller's: nothing is kept then.
async function refresh() {
  const trips = await readDb();
  remember(trips);
  const c = cache();
  if (c) {
    try {
      const text = JSON.stringify(trips);
      if (text.length < MAX_CHARS) await c.set(KEY, text, { ttl: KEEP_S, tags: ['public-trips'], name: 'public-trips' });
      else console.error(`public-trips: ${text.length} characters no longer fit the cache, so every read asks the database`);
    } catch (err) { console.error('public-trips: not kept —', err.message); }
  }
  return trips;
}

let asking = null; // one trip to the database for however many pages miss at once
async function all() {
  if (mine && mine.until > Date.now()) return mine.trips;
  const c = cache();
  if (c) {
    try {
      const text = await c.get(KEY);
      if (typeof text === 'string') return remember(JSON.parse(text));
    } catch (err) { console.error('public-trips: cache not read —', err.message); }
  }
  if (!asking) asking = refresh().finally(() => { asking = null; });
  return asking;
}

const shown = ({ share_code, items, stops, ...t }) => t;

// the trips under one guide: named after its place, by destination or country
async function forPlace(name, limit = 4) {
  const q = String(name).toLowerCase();
  const has = (v) => String(v || '').toLowerCase().includes(q);
  return (await all()).filter((t) => has(t.destination) || has(t.country))
    .sort((a, b) => (b.likes || 0) - (a.likes || 0) || a.id - b.id).slice(0, limit).map(shown);
}
// the trips with enough stops to be a page, most liked first
const withStops = async (min, limit) => (await all()).filter((t) => t.stops >= min).slice(0, limit).map(shown);
// one trip and its stops, or null when no published trip has this id
async function byId(id) {
  const t = (await all()).find((x) => x.id === id);
  return t ? { trip: shown(t), items: t.items.map(([day_number, time_label, title, area]) => ({ day_number, time_label, title, area })) } : null;
}

// ---- a change to what the public sees -------------------------------------------------
// Whoever takes a trip out of the gallery, deletes it or edits it is answered first, and the
// list is read again behind the answer. Which requests those are is decided here and not in
// each of the routes: publishing and unpublishing, deleting a trip or an account and
// anything an admin does always count; another change counts when its trip is on the list.
// Likes wait for the next ring.
const TRIP = /^\/api\/trips\/(?:code\/(\d{6})|(\d+))(?:\/|$)/;
const ALWAYS = /^\/api\/(?:admin|me\/delete)(?:\/|$)/;
async function touches(method, path, body) {
  if (ALWAYS.test(path)) return true;
  const m = TRIP.exec(path);
  if (!m || /\/like\/?$/.test(path)) return false;
  if (method === 'DELETE' && /^\/api\/trips\/\d+\/?$/.test(path)) return true;
  if (body && body.is_public !== undefined) return true;
  return (await all()).some((t) => (m[1] ? t.share_code === m[1] : t.id === Number(m[2])));
}
function watch(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method) || !(TRIP.test(req.path) || ALWAYS.test(req.path))) return next();
  const { method, path } = req;
  // started inside the request, so the platform keeps the instance (and its cache) for it
  keepAlive((async () => {
    await new Promise((done) => { res.once('finish', done); res.once('close', done); });
    if (res.statusCode < 400 && await touches(method, path, req.body)) await refresh();
  })().catch((err) => console.error('public-trips: not refreshed after a change —', err.message)));
  next();
}

module.exports = { all, refresh, forPlace, withStops, byId, watch, _test: { touches, forget: () => { mine = null; }, KEY } };
