// A photo for each stop of a trip that we can vouch for — lib/stop-photos.js decides
// what counts. Same shape as routes/hours.js, for the same reasons: one answer for the
// whole trip, never blocking the itinerary (the page draws the photos over cards that
// already exist), and bounded three ways — only stops carrying a place identity, a cap on
// how many are looked up in one request, and a limiter on the requests that reach a
// source. Everything is cached per place, so a trip answered once is answered from
// Postgres afterwards, for every viewer.
const express = require('express');
const { pool } = require('../lib/db');
const { stopPhoto, namePhoto, placeCover, townPhoto } = require('../lib/stop-photos');
const { genericPhotos } = require('../lib/generic-photos');
const { ourName } = require('../lib/town-names');
const tripBases = require('../public/js/trip-bases.js');
const { DESTINATIONS } = require('../lib/seo');
const GUIDE_PHOTOS = require('../lib/seo-guide-photos');

// The destination's own photos (its card image and its guide's two section photos), sized
// for a stop: what a sight shows "להמחשה" when its own photo was not found.
const BY_NAME = [...DESTINATIONS].sort((a, b) => b.dest.length - a.dest.length);
const sized = (src, w, h) => `${String(src).split('?')[0]}?${/unsplash/.test(src) ? 'auto=format&q=70' : 'auto=compress&cs=tinysrgb'}&w=${w}&h=${h}&fit=crop`;
// A destination without a guide (a Korea trip, 2026-12-14) used to fall to a stock walk
// through a European old town on a theme park in Incheon. Now: the guide's photos, then the
// trip's own cover, then the lead photo of the destination's Wikipedia article — a picture
// of the right country is "להמחשה"; a picture of another continent is wrong.
async function cityPhotos(trip) {
  const dests = Array.isArray(trip.destinations) ? trip.destinations.filter((d) => d && d.name) : [];
  const names = [trip.destination, ...dests.map((d) => d.name)].filter(Boolean).join(' ');
  const d = BY_NAME.find((x) => names.includes(x.dest));
  const out = [];
  if (d) {
    const srcs = [...Object.values(GUIDE_PHOTOS[d.slug] || {}).map((g) => g.src), d.image].filter(Boolean);
    for (const src of srcs) if (/images\.(pexels|unsplash)\.com/.test(src)) out.push({ url: sized(src, 330, 248), large: sized(src, 960, 600), link: null });
  }
  const cover = String(trip.cover_image || '');
  if (/^https:\/\//.test(cover)) {
    out.push(/images\.(pexels|unsplash)\.com/.test(cover) ? { url: sized(cover, 330, 248), large: sized(cover, 960, 600), link: null } : { url: cover, large: cover, link: null });
  }
  if (!out.length) {
    const first = dests[0] || {};
    const c = await placeCover([first.name || String(trip.destination || '').split(/[·,]/)[0].trim(), first.country].filter(Boolean)).catch(() => null);
    if (c && c.url) out.push({ url: c.url, large: c.url, link: c.link || null });
  }
  return out;
}
// ...and the photos a stop may borrow. The destination's own only where the destination is:
// Sicily's guide opens on Taormina and Cefalù, and both used to stand in for Monreale, Noto
// and the Valley of the Temples (2026-12-22). A stop in another town borrows that town's.
const CITY_KM = 25;
function placeOf(trip, items) {
  const dests = Array.isArray(trip.destinations) ? trip.destinations.filter((d) => d && d.name) : [];
  const beds = tripBases.compute(trip, items);
  const region = tripBases.regions(items);
  const pin = (x) => (x && x.lat != null && x.lon != null ? { lat: +x.lat, lon: +x.lon } : null);
  const far = (d, p) => !!pin(d) && !!p && tripBases.km(pin(d), p) > CITY_KM;
  const byId = new Map(items.map((it) => [it.id, it]));
  const townIn = (it, p) => {
    const { own, rest } = tripBases.partsOf(it.place_query);
    // a part that is the destination's own name is a town only when the destination is here
    const towns = rest.filter((s) => !region.has(s) && !dests.some((d) => ourName(s) === d.name && far(d, p)));
    return towns[towns.length - 1] || (rest.length ? own : null);
  };
  return (s) => {
    let it = byId.get(s.id) || {};
    let p = pin(it);
    let town = p ? townIn(it, p) : null;
    if (!town) {
      // no name of its own: the day's nearest neighbour in the itinerary, then the day's bed
      const day = items.filter((x) => x.day_number === it.day_number && pin(x) && x.category !== 'נסיעה');
      const mate = p ? day.slice().sort((a, b) => tripBases.km(pin(a), p) - tripBases.km(pin(b), p))[0] : day[0];
      if (mate && (!p || tripBases.km(pin(mate), p) <= CITY_KM)) { town = townIn(mate, pin(mate)); p = p || pin(mate); }
    }
    // with no town to go by, the destination's photos are right only for a trip that is one place
    if (!town) return { home: beds.length <= 1 && !region.size };
    const he = ourName(town);
    const home = dests.some((d) => (he && d.name.includes(he) && !far(d, p)) || (beds.length <= 1 && pin(d) && !far(d, p)));
    return { home, town, ...p };
  };
}
const { rateLimiter, codeMissLimit, codeMiss, CODE_MISS_ERROR } = require('../lib/rate-limit');

const router = express.Router();

const MAX_STOPS = 120;
const MAX_IDS = 60; // one ?ids= ask: about a screen of days
// the pacing (four lookups in flight across the process) lives in lib/stop-photos.js, so
// every stop can be asked at once here: cache hits answer at once, the rest queue there
const DEADLINE_MS = 8000;
const TOWN_MS = 1500;

const lookupLimit = rateLimiter({
  windowMs: 10 * 60 * 1000,
  max: 40,
  error: 'יותר מדי בקשות תמונה — נסו שוב בעוד כמה דקות',
});

// The model often pins a meal to the sight it sits beside ("lunch" with the place of the
// crater it follows), so two cards would show the same crater, and the restaurant would
// wear a landmark it isn't. One photo appears once per trip: on the first stop that is not
// a meal, else on the first meal, in itinerary order.
function onePerPhoto(items, found) {
  const out = {};
  const used = new Set();
  const isMeal = (it) => it.category === 'אוכל';
  for (const pass of [false, true]) {
    for (const it of items) {
      const p = found[it.id];
      if (!p || isMeal(it) !== pass || used.has(p.url)) continue;
      used.add(p.url);
      out[it.id] = p;
    }
  }
  return out;
}

router.get('/api/trips/code/:code/photos', async (req, res) => {
  try {
    // another door onto "does this code exist" — it shares the enumeration bucket
    if (codeMissLimit.blocked(req.ip)) return res.status(429).json({ error: CODE_MISS_ERROR });
    const { rows: trips } = await pool.query('SELECT id, destination, destinations, cover_image, days FROM trips WHERE share_code = $1', [req.params.code]);
    const trip = trips[0];
    if (!trip) { codeMiss(req); return res.status(404).json({ error: 'הטיול לא נמצא' }); }

    // A long trip has more stops than one answer looks up (a 60-day trip: 130+), and the
    // first MAX_STOPS in day order used to be all it ever got — day 41 of a China trip
    // never had a photo on its list while its stop sheet found one (Ofir, 2026-12-14). So
    // the answer says when it stopped short (`more`), and the page asks again with the ids
    // of the cards it has on screen (`?ids=`), a few dozen at a time.
    const ids = String(req.query.ids || '').split(',').map((x) => parseInt(x, 10)).filter((x) => x > 0).slice(0, MAX_IDS);
    const { rows: fetched } = await pool.query(
      `SELECT id, day_number, title, time_label, category, osm_type, osm_id, google_place_id, place_query, lat, lon
       FROM trip_items
       WHERE trip_id = $1 AND category IS DISTINCT FROM 'נסיעה' AND category IS DISTINCT FROM 'לינה'
         ${ids.length ? 'AND id = ANY($2::int[])' : ''}
       ORDER BY day_number, time_label NULLS LAST
       LIMIT ${MAX_STOPS + 1}`, ids.length ? [trip.id, ids] : [trip.id]
    );
    const more = !ids.length && fetched.length > MAX_STOPS;
    const every = fetched.slice(0, MAX_STOPS);
    const answer = (body) => res.json(more ? { ...body, more: true } : body);
    // a photo of the place itself is looked up only for a stop that carries the place
    const items = every.filter((it) => it.osm_id || it.google_place_id || (it.lat != null && it.lon != null && it.place_query));
    // the whole trip's stops, whatever was asked about: which town each card stands in
    const { rows: route } = await pool.query(
      'SELECT id, day_number, time_label, title, category, area, place_query, lat, lon FROM trip_items WHERE trip_id = $1 ORDER BY day_number, time_label NULLS LAST, sort_order, id', [trip.id]);
    const whereIs = placeOf(trip, route);
    let own = null;
    const cityFor = async (s) => {
      const at = whereIs(s);
      if (at.home) return (own = own || await cityPhotos(trip));
      if (!at.town) return [];
      // the lookups go on in the cache; a slow one leaves the card for the page's next ask
      const p = await Promise.race([townPhoto(at.town, at.lat, at.lon).catch(() => null), new Promise((done) => { setTimeout(done, TOWN_MS, 'late'); })]);
      if (p === 'late') { late++; return []; }
      return p ? [p] : [];
    };
    let late = 0;
    // the rest — and, once every lookup is in, a place that found nothing — get a picture of
    // what the stop is (lib/generic-photos.js: cycling, a dinner, a boat), marked as such
    const withGeneric = async (stops, settled) => {
      const want = every.filter((it) => !stops[it.id] && (settled || (!items.includes(it) && !center)));
      if (!want.length) return stops;
      const used = new Set(Object.values(stops).map((p) => p.url));
      // the towns are asked together: one after the other, five of them held the answer back
      late = 0;
      for (const it of want) { const at = whereIs(it); if (!at.home && at.town) townPhoto(at.town, at.lat, at.lon).catch(() => null); }
      const gen = await genericPhotos(want.map((it) => ({ id: it.id, title: it.title, category: it.category, time: it.time_label, day: it.day_number })), { city: cityFor }).catch(() => ({}));
      const out = { ...stops };
      // a generic picture never repeats a real one on the page; it may repeat across days
      for (const [id, p] of Object.entries(gen)) if (!used.has(p.url)) out[id] = p;
      return out;
    };
    if (!every.length) return answer({ stops: {} });

    if (lookupLimit.blocked(req.ip)) return res.status(429).json({ error: 'יותר מדי בקשות תמונה — נסו שוב בעוד כמה דקות' });
    lookupLimit.hit(req.ip);

    // A trip seen for the first time can hold dozens of stops nobody has asked about yet,
    // each a few lookups on someone else's server. The page gets what is ready by the
    // deadline and `pending` for the rest; the lookups keep going and land in the cache,
    // so the page's one follow-up ask (trip-photos.js) is answered from Postgres.
    const found = {};
    let pending = items.length;
    const all = Promise.all(items.map(async (it) => {
      const p = await stopPhoto({
        osmType: it.osm_type, osmId: it.osm_id, googlePlaceId: it.google_place_id, placeQuery: it.place_query,
        title: it.title, lat: it.lat, lon: it.lon,
      }).catch(() => null);
      pending--;
      if (p && p.url) found[it.id] = { url: p.url, large: p.large || p.url, credit: p.credit || null, link: p.link || null, w: p.w || null, source: p.source };
    }));
    // a stop with no pin at all is asked by its Hebrew name, near the pins of its own day
    // (or the closest day that has one: a 60-day trip crosses a country, its mean is nowhere)
    // the pins of the whole trip, not only of the cards asked about (?ids= holds few)
    const pinned = route.filter((x) => x.lat != null && x.lon != null);
    const areaOf = (it) => {
      if (!pinned.length) return null;
      const gap = (x) => Math.abs((x.day_number || 0) - (it.day_number || 0));
      const best = Math.min(...pinned.map(gap));
      const near = pinned.filter((x) => gap(x) === best);
      return { lat: near.reduce((a, x) => a + Number(x.lat), 0) / near.length, lon: near.reduce((a, x) => a + Number(x.lon), 0) / near.length };
    };
    const center = pinned.length ? true : null;
    const loose = center ? every.filter((it) => !items.includes(it)) : [];
    pending += loose.length;
    const byName = Promise.all(loose.map(async (it) => {
      const p = await namePhoto(it.title, areaOf(it), it.place_query).catch(() => null);
      pending--;
      if (p && p.url) found[it.id] = { url: p.url, large: p.large || p.url, credit: p.credit || null, link: p.link || null, w: p.w || null, source: p.source };
    }));
    await Promise.race([Promise.all([all, byName]), new Promise((done) => { setTimeout(done, DEADLINE_MS); })]);
    const stops = await withGeneric(onePerPhoto(every, found), pending === 0);
    if (pending + late > 0) return answer({ stops, pending: pending + late });
    answer({ stops });
  } catch (err) {
    console.error('stop photos failed', err.message);
    // never a 500 to the page: the itinerary is complete without pictures
    res.json({ stops: {} });
  }
});

module.exports = router;
module.exports._test = { onePerPhoto, cityPhotos, placeOf };
