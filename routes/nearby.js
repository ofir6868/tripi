// "מה עושים עכשיו כאן?" — the in-trip screen (public/js/trip-nearby.js).
//
// A traveller standing somewhere on day 4 has two questions the itinerary does not
// answer: what is worth doing around here right now, and where do we eat. Both are a
// question about *places near a point*, and the source we trust for that is the one this
// codebase already pays for and already budgets: Google Places (New). It is the only
// source here that knows how good a place is — a rating and how many people gave it —
// and that is what "the most recommended" means. OSM knows a place exists; it does not
// know which of the forty cafés on the street people actually go back to.
//
// The rules are lib/api-budget.js's, unchanged:
//   · every answer is cached by a grid cell, not by the traveller's exact position, so
//     two people at the same square — or one person walking across it — share it;
//   · a monthly ceiling per SKU (lib/google-skus.js) is the real guarantee, and a spent
//     month — or a spent day on the console's own quota, which Google enforces with a 429
//     our meter then honours until midnight Pacific — answers 503, which the page shows
//     as "not available right now" with the navigation links still working;
//   · only the participants of the trip can ask (they are the ones travelling), and a
//     per-user limiter counts only the requests that reach Google.
//
// One call carries everything the card shows, details included — rating, hours, the
// short description, a few reviews — so opening a card's details fetches nothing. The
// photos are the exception, because they bill per picture: the page asks for each one
// through /api/nearby/photo only when it scrolls into view.
const express = require('express');
const crypto = require('crypto');
const { authRequired, JWT_SECRET } = require('../lib/auth');
const { tripWithEditAuth } = require('../lib/trips');
const { meter, cacheGet, cacheSet, once, TTL_DAYS: CACHE_CEILING_DAYS } = require('../lib/api-budget');
const { budget: photoBudget } = require('../lib/place-photos');
const { rateLimiter } = require('../lib/rate-limit');
const KINDS = require('../public/js/nearby-kinds');

const router = express.Router();
const KEY = () => process.env.GOOGLE_PLACES_API_KEY || '';

const nearbyBudget = meter('nearby_search');
const textBudget = meter('nearby_kosher'); // every text search of this screen: kosher, and the rest when SearchNearby is shut
const TEXT_URL = 'https://places.googleapis.com/v1/places:searchText';

// The scope names carry the field mask's shape: what is cached is what that mask bought,
// so a change to FIELDS or to shape() bumps the suffix (same rule as lib/places.js).
const SCOPE = 'nearby.v1';
const KOSHER_SCOPE = 'nearby_kosher.v1';
// Fourteen days, not the thirty the terms allow: a list of "what is good here" can wait
// a fortnight, but hours and a closed-for-renovation status are part of the card.
const TTL_DAYS = 14;

const FIELDS = [
  'id', 'displayName', 'primaryType', 'primaryTypeDisplayName', 'types', 'businessStatus',
  'rating', 'userRatingCount', 'priceLevel', 'location', 'shortFormattedAddress',
  'regularOpeningHours', 'utcOffsetMinutes', 'websiteUri', 'internationalPhoneNumber',
  'googleMapsUri', 'photos', 'editorialSummary', 'reviews',
];
const MASK = FIELDS.map((f) => 'places.' + f).join(',');

// What "things to do" are. Only long-standing Table A types: one unknown type and Google
// refuses the whole request.
const SIGHT_TYPES = ['tourist_attraction', 'museum', 'art_gallery', 'historical_landmark', 'park', 'national_park', 'zoo', 'aquarium', 'amusement_park'];

// The grid a request is answered on, per kind: how far a traveller walks before the
// answer should change. Sights are a few kilometres' question, lunch is a few streets'.
// The search is centred on the cell, so everyone in it gets the same — cacheable — list,
// and the page measures distances from where the traveller actually is.
const KIND = {
  sights: { cell: 0.02, radius: 4000 },
  food: { cell: 0.01, radius: 1500 },
  kosher: { cell: 0.03, radius: 10000, within: 25000 }, // kosher kitchens are sparse: wider, and a hard cut after
};

// The same questions, asked through Text Search: the way in when SearchNearby is shut. Until
// 2026-12-29 this screen had never had one answer from Google. The console held SearchNearby
// at 0 a day, so its first call of any day was refused, while SearchText stood open beside it.
// Text Search knows the same places and sells the same fields, under a SKU of its own with
// 1,000 free a month (the nearby_kosher meter, which stops at 600). What it lacks is a list
// of types and one to leave out, so `keep` does that reading here.
const AGENT = /agency|operator|lodging|hotel|hostel|store|shop|restaurant|transit|station/;
const boxAround = (lat, lon, radius) => {
  const dy = radius / 111320;
  const dx = Math.min(179, dy / Math.max(0.02, Math.cos((lat * Math.PI) / 180)));
  const wrap = (x) => ((((x + 180) % 360) + 360) % 360) - 180; // a box across the date line has low > high, which Google reads as one
  return {
    low: { latitude: Math.max(-90, lat - dy), longitude: wrap(lon - dx) },
    high: { latitude: Math.min(90, lat + dy), longitude: wrap(lon + dx) },
  };
};
// Which words bring the sights a traveller came for: tried on the live site on 2026-12-29,
// since only there is the key. Out again as soon as one is chosen.
const TRIAL = {
  t1: (d, box) => ({ textQuery: 'top sights', ...box }),
  t2: (d, box) => ({ textQuery: 'must-see landmarks and museums', ...box }),
  t3: (d, box, bias) => ({ textQuery: 'tourist attractions', ...bias }),
  t4: (d, box) => ({ textQuery: 'famous landmarks', minRating: 4.5, ...box }),
  t5: (d, box) => ({ textQuery: 'אתרי תיירות שחובה לראות', ...box }),
  t6: (d, box) => ({ textQuery: `top tourist attractions in ${d}`, ...box }),
  t7: (d, box) => ({ textQuery: 'top attractions', includedType: 'tourist_attraction', minRating: 4.5, ...box }),
};
function textAsk(kind, cuisine, clat, clon) {
  const c = cuisine && KINDS.byKey.get(cuisine);
  const body = {
    textQuery: kind === 'sights' ? 'tourist attractions' : c ? c.ask || c.types[0].replace(/_/g, ' ') : 'best restaurants',
    languageCode: 'he', maxResultCount: 20,
    locationRestriction: { rectangle: boxAround(clat, clon, KIND[kind].radius) },
  };
  const keep = kind === 'sights'
    ? (p) => !AGENT.test(p.ptype) && [p.ptype, ...p.types].some((t) => SIGHT_TYPES.includes(t))
    : c ? (p) => KINDS.matches(cuisine, p.ptype, p.types)
      : (p) => p.ptype !== 'fast_food_restaurant' && [p.ptype, ...p.types].includes('restaurant');
  return { body, keep };
}

// Counts only the requests that reach Google — a traveller re-opening the screen in the
// same square is a cache hit and costs nothing. Thirty fresh squares in ten minutes is
// not someone walking.
const lookupLimit = rateLimiter({ windowMs: 10 * 60 * 1000, max: 30, error: 'יותר מדי חיפושים — נסו שוב בעוד כמה דקות' });
const photoLimit = rateLimiter({ windowMs: 10 * 60 * 1000, max: 150, error: 'יותר מדי תמונות' });

const PRICE = { PRICE_LEVEL_FREE: 0, PRICE_LEVEL_INEXPENSIVE: 1, PRICE_LEVEL_MODERATE: 2, PRICE_LEVEL_EXPENSIVE: 3, PRICE_LEVEL_VERY_EXPENSIVE: 4 };
const isHebrew = (code) => /^(he|iw)\b/i.test(String(code || ''));

// "the most recommended" as a number: the rating, pulled toward an ordinary 4.0 until
// enough people have rated (a 5.0 from six reviews is not better than a 4.6 from six
// thousand), then a nudge for every review written in Hebrew among the ones Google picked
// — Google leads with reviews in the reader's language, so one showing up means
// Israelis actually went and bothered to write about it.
function score(p, prior) {
  const r = p.rating || 0;
  const n = p.count || 0;
  const bayes = n ? (n / (n + prior)) * r + (prior / (n + prior)) * 4.0 : 3.5;
  return +(bayes + 0.04 * Math.log10(n + 1) + 0.08 * Math.min(p.he, 3)).toFixed(4);
}

// Google's place → the card the page draws. Everything the details panel needs is here.
function shape(g, { fromKosherSearch = false } = {}) {
  const reviews = Array.isArray(g.reviews) ? g.reviews : [];
  const he = reviews.filter((r) => isHebrew((r.originalText || r.text || {}).languageCode)).length;
  const name = (g.displayName && g.displayName.text) || '';
  const summary = (g.editorialSummary && g.editorialSummary.text) || '';

  // kosher: the place's own words count at once; diners' words count once if Google
  // matched the place to "kosher" in the first place, twice otherwise
  let kosher = null;
  if (KINDS.mentionsKosher(name)) kosher = 'name';
  else if (KINDS.mentionsKosher(summary)) kosher = 'summary';
  else {
    const said = reviews.filter((r) => KINDS.mentionsKosher((r.text || {}).text) || KINDS.mentionsKosher((r.originalText || {}).text)).length;
    if (said >= (fromKosherSearch ? 1 : 2)) kosher = 'reviews';
  }

  const hours = g.regularOpeningHours || null;
  const photos = (Array.isArray(g.photos) ? g.photos : []).slice(0, 3).map((ph) => ({
    ref: ph.name,
    credit: ((ph.authorAttributions || [])[0] || {}).displayName || null,
  })).filter((ph) => ph.ref);

  return {
    id: g.id,
    name,
    type: (g.primaryTypeDisplayName && g.primaryTypeDisplayName.text) || '',
    ptype: g.primaryType || '',
    types: Array.isArray(g.types) ? g.types.slice(0, 12) : [],
    status: g.businessStatus || 'OPERATIONAL',
    rating: typeof g.rating === 'number' ? g.rating : null,
    count: g.userRatingCount || 0,
    price: g.priceLevel in PRICE ? PRICE[g.priceLevel] : null,
    lat: g.location ? g.location.latitude : null,
    lon: g.location ? g.location.longitude : null,
    address: g.shortFormattedAddress || '',
    summary,
    hours: hours ? { lines: hours.weekdayDescriptions || [], periods: hours.periods || [] } : null,
    utc: typeof g.utcOffsetMinutes === 'number' ? g.utcOffsetMinutes : null,
    website: g.websiteUri || null,
    phone: g.internationalPhoneNumber || null,
    maps: g.googleMapsUri || null,
    photos,
    he,
    reviews: reviews.slice(0, 3).map((r) => ({
      text: String((r.text || r.originalText || {}).text || '').slice(0, 420),
      rating: r.rating || null,
      when: r.relativePublishTimeDescription || '',
      he: isHebrew((r.originalText || r.text || {}).languageCode),
    })).filter((r) => r.text),
    kosher,
  };
}

// A photo link the page can put in an <img> (which carries no Bearer token): signed, so
// /api/nearby/photo only ever buys a picture this route handed out — not whatever photo
// name someone pastes into a loop.
const sign = (ref) => crypto.createHmac('sha256', JWT_SECRET).update('nearby-photo:' + ref).digest('base64url').slice(0, 22);
const photoUrl = (ref, w) => `/api/nearby/photo?r=${encodeURIComponent(ref)}&w=${w}&s=${sign(ref)}`;

const distM = (a, b, c, d) => {
  const R = 6371000, rad = Math.PI / 180;
  const x = Math.sin(((c - a) * rad) / 2) ** 2 + Math.cos(a * rad) * Math.cos(c * rad) * Math.sin(((d - b) * rad) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
};

async function postJson(budgetMeter, url, body, timeoutMs = 9000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await budgetMeter.fetch(url, {
      method: 'POST',
      signal: ctrl.signal,
      headers: { 'content-type': 'application/json', 'X-Goog-Api-Key': KEY(), 'X-Goog-FieldMask': MASK },
      body: JSON.stringify(body),
    });
    if (!res) return { refused: true }; // the month (or today's pace) said no
    if (!res.ok) {
      console.error('nearby: google', res.status, (await res.text().catch(() => '')).slice(0, 240));
      return res.status === 429 ? { refused: true } : { failed: true }; // a closed quota is "no budget", not a fault
    }
    return { places: (await res.json()).places || [] };
  } catch (err) {
    console.error('nearby: google', err.name === 'AbortError' ? 'timeout' : err.message);
    return { failed: true };
  } finally {
    clearTimeout(timer);
  }
}

// one kind, one cell → the shaped list, from the cache or from Google
async function lookup(kind, cuisine, clat, clon, userKey, trial = null) {
  const k = KIND[kind];
  const scope = kind === 'kosher' ? KOSHER_SCOPE : SCOPE;
  const key = `${kind}|${cuisine || ''}${trial ? '#' + trial.id : ''}|${clat.toFixed(3)},${clon.toFixed(3)}`;
  const hit = await cacheGet(scope, key, { ttlDays: TTL_DAYS });
  if (hit.hit) return { places: hit.value || [] };
  if (lookupLimit.blocked(userKey)) return { limited: true };

  return once(scope + key, async () => {
    const again = await cacheGet(scope, key, { ttlDays: TTL_DAYS });
    if (again.hit) return { places: again.value || [] };
    lookupLimit.hit(userKey);

    const center = { latitude: clat, longitude: clon };
    let out;
    let keep = null;
    if (kind === 'kosher') {
      out = await postJson(textBudget, TEXT_URL, {
        textQuery: 'kosher restaurant', languageCode: 'he', maxResultCount: 20,
        locationBias: { circle: { center, radius: k.radius } },
      });
    } else {
      const c = cuisine && KINDS.byKey.get(cuisine);
      const body = {
        includedTypes: kind === 'sights' ? SIGHT_TYPES : c ? c.types : ['restaurant'],
        maxResultCount: 20, rankPreference: 'POPULARITY', languageCode: 'he',
        locationRestriction: { circle: { center, radius: k.radius } },
      };
      // the general list is "where to eat well", and a chain counter is rarely the answer;
      // asking for burgers by name is the one place it might be
      if (kind === 'food' && !c) body.excludedPrimaryTypes = ['fast_food_restaurant'];
      out = await postJson(nearbyBudget, 'https://places.googleapis.com/v1/places:searchNearby', body);
      if (out.refused) {
        const ask = textAsk(kind, cuisine, clat, clon);
        if (trial) {
          ask.body = { languageCode: 'he', maxResultCount: 20, ...TRIAL[trial.id](trial.dest, { locationRestriction: ask.body.locationRestriction }, { locationBias: { circle: { center, radius: k.radius } } }) };
          ask.keep = () => true;
        }
        out = await postJson(textBudget, TEXT_URL, ask.body);
        keep = ask.keep;
      }
    }
    if (!out.places) return out; // refused or failed: never cached, the next ask tries again

    let places = out.places
      .map((g) => shape(g, { fromKosherSearch: kind === 'kosher' }))
      .filter((p) => p.id && p.name && p.lat != null && p.status !== 'CLOSED_PERMANENTLY');
    if (keep) places = places.filter(keep);
    if (kind === 'kosher') places = places.filter((p) => p.kosher && distM(clat, clon, p.lat, p.lon) <= k.within);
    // an empty list is a real answer about this square, and costs the same to ask for
    await cacheSet(scope, key, places);
    return { places };
  });
}

// When Google will not answer — the console's daily quota is spent (a 429 our meter
// then honours until midnight Pacific), the month is paced out, or Google failed — the
// screen used to go blank with "try tomorrow". On 2026-11-02 a traveller in Japan got
// exactly that three hours into Google's day, and Google's midnight is 17:00 there. What
// we already bought is still a good answer: this square's list even past the fortnight
// (Google's terms allow thirty days, the same ceiling the cache sweep keeps), else the
// list of a neighbouring square — the next cell over is a few streets away, well inside
// the radius each list was searched on. Nothing here reaches Google.
const RING = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
async function fromCache(kind, cuisine, clat, clon) {
  const scope = kind === 'kosher' ? KOSHER_SCOPE : SCOPE;
  const cell = KIND[kind].cell;
  const keyAt = (a, o) => `${kind}|${cuisine || ''}|${a.toFixed(3)},${o.toFixed(3)}`;
  const hits = await Promise.all(RING.map(([dy, dx]) =>
    cacheGet(scope, keyAt(clat + dy * cell, clon + dx * cell), { ttlDays: CACHE_CEILING_DAYS })));
  const found = hits.find((h) => h.hit && Array.isArray(h.value) && h.value.length);
  return found ? found.value : null;
}

// And when nothing was bought nearby either, "what is worth seeing around here" still
// has a free answer that knows how much a place matters: Wikipedia. A place with an
// article is notable by definition, and how many people read that article in the last
// month is the best free proxy for "the most recommended" there is — the temple everyone
// visits has ten times the readers of the one only locals know. English Wikipedia,
// because it covers Tokyo and Lisbon far better than Hebrew does; the Hebrew title is
// used when the article has one. The geosearch also returns stations, wards and schools,
// so a description has to read like a place to visit. The server reaches Wikimedia
// (lib/stop-photos.js does every day), and the answer is ours to keep, so it is cached
// by the same cell. No ratings, no hours, no reviews — the page says where it came from.
// Restaurants have no such source; the page asks OpenStreetMap itself for those
// (public/js/trip-nearby.js), because OSM's servers refuse datacenter addresses.
const WIKI_SCOPE = 'nearby_wiki.v1';
const WIKI_UA = { 'User-Agent': 'TRIPMAKER/1.0 (https://tripmaker.co.il; nearby sights)', Accept: 'application/json' };
const NOT_A_SIGHT = /\b(station|railway|metro|subway|line|school|university|college|hospital|clinic|company|corporation|ward|neighbou?rhood|prefecture|municipality|constituency|electoral|embassy|consulate|hotel|office|headquarters|bank|airport|expressway|highway|interchange|apartment|residential|condominium|footballer|politician|born|election|tunnel|road|avenue|ministry|agency|court|prison|police|power plant|substation)\b/i;
const A_SIGHT = /museum|temple|shrine|park|garden|castle|palace|tower|monument|memorial|cathedral|church|basilica|chapel|mosque|synagogue|gallery|zoo|aquarium|market|square|plaza|landmark|observ|theat|beach|viewpoint|lookout|fort|ruin|abbey|monastery|convent|statue|sculpture|fountain|bridge|street|promenade|harbou?r|pier|waterfall|lake|mountain|hill|island|old town|historic|heritage|amusement|shopping|bazaar|souk|stadium|arena|opera|concert|cemetery|mausoleum|tomb|pagoda|gate|lighthouse|archaeolog|attraction|skyscraper|observation|botanical|onsen|bath|village|quarter|canal|cave|crossing|alley/i;

function wikiShape(pg) {
  const c = (pg.coordinates || [])[0] || {};
  const he = (pg.langlinks || []).find((l) => l.lang === 'he');
  const views = Object.values(pg.pageviews || {}).reduce((a, v) => a + (v || 0), 0);
  const img = pg.thumbnail && pg.thumbnail.source;
  return {
    id: 'wiki:' + pg.pageid,
    source: 'wikipedia',
    name: (he && he.title) || pg.title || '',
    type: '',
    ptype: '',
    types: [],
    status: 'OPERATIONAL',
    rating: null,
    count: 0,
    views,
    price: null,
    lat: typeof c.lat === 'number' ? c.lat : null,
    lon: typeof c.lon === 'number' ? c.lon : null,
    address: '',
    summary: String(pg.description || '').slice(0, 200),
    hours: null,
    utc: null,
    website: he ? `https://he.wikipedia.org/wiki/${encodeURIComponent(he.title.replace(/ /g, '_'))}` : (pg.fullurl || null),
    phone: null,
    maps: c.lat != null ? `https://www.google.com/maps/search/?api=1&query=${c.lat},${c.lon}` : null,
    photos: img ? [{ thumb: img, large: img, credit: 'Wikipedia' }] : [],
    he: 0,
    reviews: [],
    kosher: null,
  };
}

// the readers of the month, as a rank: log so a famous temple does not drown the rest
const wikiScore = (p) => +Math.log10(1 + (p.views || 0)).toFixed(4);

function wikiPick(pages) {
  const all = pages.map(wikiShape).filter((p) => p.name && p.lat != null);
  const text = (pg) => `${pg.title || ''} ${pg.description || ''}`;
  const keep = pages.filter((pg) => !NOT_A_SIGHT.test(text(pg)));
  const sights = keep.filter((pg) => A_SIGHT.test(text(pg)));
  // a description-less article is common outside the big cities: when the sure ones are
  // too few, the ones that at least do not read as a station or a school make up the list
  const chosen = new Set((sights.length >= 3 ? sights : keep).map((pg) => 'wiki:' + pg.pageid));
  return all.filter((p) => chosen.has(p.id)).sort((a, b) => b.views - a.views).slice(0, 20);
}

async function wikiSights(clat, clon) {
  const key = `${clat.toFixed(3)},${clon.toFixed(3)}`;
  const hit = await cacheGet(WIKI_SCOPE, key, { ttlDays: TTL_DAYS });
  if (hit.hit) return hit.value || [];
  return once(WIKI_SCOPE + key, async () => {
    const url = 'https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2'
      + `&generator=geosearch&ggscoord=${clat.toFixed(5)}%7C${clon.toFixed(5)}&ggsradius=${KIND.sights.radius}&ggslimit=60`
      + '&prop=coordinates%7Cpageimages%7Cdescription%7Cpageviews%7Clanglinks%7Cinfo'
      + '&piprop=thumbnail&pithumbsize=480&pilimit=60&pvipdays=30&lllang=he&lllimit=max&inprop=url&colimit=60';
    try {
      const r = await fetch(url, { headers: WIKI_UA, signal: AbortSignal.timeout(7000) });
      if (!r.ok) { console.error('nearby: wikipedia', r.status); return null; }
      const d = await r.json();
      const places = wikiPick((d.query && d.query.pages) || []);
      await cacheSet(WIKI_SCOPE, key, places);
      return places;
    } catch (err) {
      console.error('nearby: wikipedia', err.name === 'TimeoutError' ? 'timeout' : err.message);
      return null; // never cached: the next ask tries again
    }
  });
}

// GET ?kind=sights|food|kosher&lat=&lon=[&cuisine=burgers]
router.get('/api/trips/code/:code/nearby', authRequired, async (req, res) => {
  try {
    const trip = await tripWithEditAuth(req, res);
    if (!trip) return;
    const kind = String(req.query.kind || 'sights');
    if (!KIND[kind]) return res.status(400).json({ error: 'סוג לא מוכר' });
    const cuisine = kind === 'food' && req.query.cuisine ? String(req.query.cuisine) : null;
    if (cuisine && !KINDS.byKey.has(cuisine)) return res.status(400).json({ error: 'סוג אוכל לא מוכר' });
    const lat = parseFloat(req.query.lat);
    const lon = parseFloat(req.query.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
      return res.status(400).json({ error: 'מיקום לא תקין' });
    }
    if (!KEY()) return res.status(503).json({ error: 'ההמלצות באזור לא זמינות כרגע', reason: 'off' });

    const cell = KIND[kind].cell;
    const clat = Math.round(lat / cell) * cell;
    const clon = Math.round(lon / cell) * cell;
    const trial = kind === 'sights' && Object.hasOwn(TRIAL, String(req.query.trial)) ? { id: String(req.query.trial), dest: String(trip.destination || '').slice(0, 60) } : null;
    let out = await lookup(kind, cuisine, clat, clon, 'u' + req.user.id, trial);
    if (out.limited) return res.status(429).json({ error: 'יותר מדי חיפושים — נסו שוב בעוד כמה דקות' });
    let stale = false;
    if (out.refused || out.failed) {
      const kept = await fromCache(kind, cuisine, clat, clon);
      if (kept) { out = { places: kept }; stale = true; }
    }
    if ((out.refused || out.failed) && kind === 'sights') {
      const wiki = await wikiSights(clat, clon);
      if (wiki && wiki.length) {
        const places = wiki.map((p) => ({ ...p, score: wikiScore(p) }));
        return res.json({ kind, cuisine, center: { lat: clat, lon: clon }, places, source: 'wikipedia' });
      }
    }
    // `until` is when Google's gate opens again, so the page can say the hour in the
    // traveller's own clock — "tomorrow" was wrong for anyone east of California
    if (out.refused) {
      // two ways in, so the earlier of the two; kosher has only the one
      const until = new Date(Math.min(...(kind === 'kosher' ? [textBudget] : [nearbyBudget, textBudget]).map((b) => +b.reopensAt())));
      return res.status(503).json({ error: 'ההמלצות באזור לא זמינות כרגע', reason: 'budget', until: until.toISOString() });
    }
    // 503, not 502, for a Google that did not answer: Cloudflare sits in front of the site
    // and replaces an origin's 502 (and 504) with its own error page, so the message here
    // never reached the traveller — they saw "the server did not answer (502)" and a
    // retry button that bought another refusal (2026-11-01). A 503 passes through as is.
    if (out.failed) return res.status(503).json({ error: 'גוגל לא ענה — נסו שוב בעוד רגע', reason: 'failed' });

    const prior = kind === 'sights' ? 80 : 40;
    const places = out.places
      .map((p) => ({
        ...p,
        score: score(p, prior),
        photos: p.photos.map((ph) => ({ thumb: photoUrl(ph.ref, 400), large: photoUrl(ph.ref, 900), credit: ph.credit })),
      }))
      .sort((a, b) => b.score - a.score);
    res.json({ kind, cuisine, center: { lat: clat, lon: clon }, places, stale });
  } catch (err) {
    console.error('nearby failed', err);
    res.status(500).json({ error: 'שגיאת שרת' });
  }
});

// GET ?r=<photo resource name>&w=400|900&s=<signature> → 302 to the hosted image.
// Bills as Place Details Photos — the same SKU, and so the same meter, as the
// recommendation cards' photos (lib/place-photos.js). A spent month is a 404 and the page
// draws its emoji tile instead.
router.get('/api/nearby/photo', async (req, res) => {
  const ref = String(req.query.r || '');
  const w = parseInt(req.query.w, 10) === 900 ? 900 : 400;
  const sig = String(req.query.s || '');
  if (!/^places\/[\w-]+\/photos\/[\w-]+$/.test(ref) || ref.length > 600) return res.status(400).end();
  const want = Buffer.from(sign(ref));
  const got = Buffer.from(sig);
  if (want.length !== got.length || !crypto.timingSafeEqual(want, got)) return res.status(403).end();
  if (!KEY()) return res.status(404).end();

  const key = `ref:${ref}@${w}`;
  const go = (url) => { res.set('Cache-Control', 'private, max-age=86400'); res.redirect(302, url); };
  try {
    const hit = await cacheGet('place_photo', key, { ttlDays: TTL_DAYS });
    if (hit.hit) return hit.value ? go(hit.value) : res.status(404).end();
    if (photoLimit.blocked(req.ip)) return res.status(429).end();

    const url = await once('nearby-photo' + key, async () => {
      const again = await cacheGet('place_photo', key, { ttlDays: TTL_DAYS });
      if (again.hit) return again.value;
      photoLimit.hit(req.ip);
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 6000);
      try {
        const r = await photoBudget.fetch(`https://places.googleapis.com/v1/${ref}/media?maxWidthPx=${w}&skipHttpRedirect=true`, {
          signal: ctrl.signal, headers: { 'X-Goog-Api-Key': KEY(), Accept: 'application/json' },
        });
        if (!r || !r.ok) return null; // spent, refused or stale name: not cached, never a verdict
        const data = await r.json();
        if (!data.photoUri) return null;
        await cacheSet('place_photo', key, data.photoUri);
        return data.photoUri;
      } catch {
        return null;
      } finally {
        clearTimeout(timer);
      }
    });
    return url ? go(url) : res.status(404).end();
  } catch (err) {
    console.error('nearby photo failed', err.message);
    return res.status(404).end();
  }
});

module.exports = router;
// for tools/nearby-check.js: the reading of a Google answer, with no network behind it
module.exports.shape = shape;
module.exports.score = score;
module.exports.fromCache = fromCache;
module.exports.lookup = lookup;
module.exports.boxAround = boxAround;
module.exports.wikiPick = wikiPick;
module.exports.cellKey = (kind, cuisine, clat, clon) => `${kind}|${cuisine || ''}|${clat.toFixed(3)},${clon.toFixed(3)}`;
