// The Hebrew name of a town the route sleeps in ("Agrigento" near 37.3, 13.6 → "אגריג'נטו").
//
// The stops carry their towns in English, off the map (public/js/trip-bases.js reads them),
// and a Hebrew page says no English. The site's own list answers first (public/js/
// places-en.js, no request at all); the rest is one question to Wikidata, asked *where the
// town is*, so the Syracuse in Sicily is never the one in New York. Free, no key, and cached
// here, at the edge and in the browser.
const { cacheGet, cacheSet, once } = require('./api-budget');
const { keepAlive } = require('./background');
const bases = require('../public/js/trip-bases.js');
const PLACES_EN = require('../public/js/places-en.js');

const plain = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’'`´-]/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
const OURS = new Map();
for (const [he, en] of Object.entries(PLACES_EN)) if (!OURS.has(plain(en))) OURS.set(plain(en), he);

// where the way people write it isn't the spelling of the planner's own list
for (const [he, en] of [["צ'יאנג מאי", 'Chiang Mai'], ["צ'יאנג ראי", 'Chiang Rai'], ['לואנג פרבאנג', 'Luang Prabang']]) OURS.set(plain(en), he);

const SCOPE = 'town.v3';
const NEAR_KM = 25;
const UA = { 'User-Agent': 'TRIPMAKER/1.0 (https://tripmaker.co.il; town names)', Accept: 'application/json' };
async function ask(params) {
  try {
    const res = await fetch(`https://www.wikidata.org/w/api.php?format=json&${params}`, { headers: UA, signal: AbortSignal.timeout(6000) });
    return res.ok ? await res.json() : null;
  } catch { return null; }
}

// Wikidata's answer → { id, he } of the town itself (`he` null when it has no Hebrew name),
// or null when nothing there is this town
function pick(town, entities, here = null) {
  const want = plain(town);
  let best = null;
  for (const e of entities) {
    if (!e || e.missing !== undefined) continue;
    const names = [...Object.values(e.labels || {}).map((l) => l.value), ...Object.values(e.aliases || {}).flat().map((a) => a.value)].map(plain);
    if (!names.includes(want)) continue;
    const at = ((((e.claims || {}).P625 || [])[0] || {}).mainsnak || {}).datavalue;
    if (here && at && at.value && bases.km(here, { lat: at.value.latitude, lon: at.value.longitude }) > NEAR_KM) continue;
    if (here && !at) continue; // a diocese or a club has no place on the map
    const label = (e.labels && e.labels.he && e.labels.he.value) || (e.sitelinks && e.sitelinks.hewiki && e.sitelinks.hewiki.title) || '';
    const he = label.replace(/\s*\([^)]*\)\s*$/, '').trim();
    // the town, its province and its football club share a name: the town is the one the
    // most Wikipedias write about
    const n = Object.keys(e.sitelinks || {}).length;
    if (!best || n > best.n) best = { id: e.id || null, he: /[א-ת]/.test(he) && he.length <= 40 ? he : null, n };
  }
  return best ? { id: best.id, he: best.he } : null;
}

const clean = (town) => String(town || '').replace(/[^\p{L}\p{N}\s'’.-]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
const cacheKey = (name, lat, lon) => `${plain(name)}|${lat.toFixed(1)},${lon.toFixed(1)}`;

// → { id, he } of the town in Wikidata, null (not there), or false (nobody answered)
async function findTown(town, lat, lon) {
  const name = clean(town);
  if (name.length < 2 || !Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  const key = cacheKey(name, lat, lon);
  const hit = await cacheGet(SCOPE, key);
  if (hit.hit) return hit.value || null;
  return once(`${SCOPE}|${key}`, async () => {
    // by name and by place, both: around Cefalù eighty items carry the word, and the town
    // itself was not among the first twenty the place search returned
    const [byName, s] = await Promise.all([
      ask(`action=wbsearchentities&type=item&language=en&uselang=en&limit=10&search=${encodeURIComponent(name)}`),
      ask(`action=query&list=search&srlimit=20&srprop=&srsearch=${encodeURIComponent(`${name} nearcoord:${NEAR_KM}km,${lat.toFixed(3)},${lon.toFixed(3)}`)}`),
    ]);
    if (!s || !s.query || !byName) return false;
    const ids = [...new Set([...(byName.search || []).map((r) => r.id), ...(s.query.search || []).map((r) => r.title)])].filter((t) => /^Q\d+$/.test(t)).slice(0, 30);
    let found = null;
    if (ids.length) {
      const e = await ask(`action=wbgetentities&props=labels|aliases|sitelinks|claims&languages=en|he|it|es|fr|de|pt&ids=${ids.join('|')}`);
      if (!e || !e.entities) return false;
      found = pick(name, ids.map((id) => e.entities[id]), { lat, lon });
    }
    await cacheSet(SCOPE, key, found);
    return found;
  });
}

const ourName = (town) => OURS.get(plain(clean(town))) || null;
// → the Hebrew name, null (there is none), or false (nobody answered: ask again later)
async function townName(town, lat, lon) {
  if (clean(town).length < 2) return null;
  const ours = ourName(town);
  if (ours) return ours;
  const t = await findTown(town, lat, lon);
  return t === false ? false : (t && t.he) || null;
}

// The names of the towns a trip sleeps in, as the page keys them ({ "Agrigento|37.3,13.6":
// "אגריג'נטו" }), from what is already known — no request to anyone holds the trip back.
// What isn't known yet is asked for in the background, for the next look.
async function tripTowns(trip, items) {
  const beds = bases.compute(trip, items || []);
  const out = {};
  await Promise.all(beds.filter((b) => b.town && !b.one && b.lat != null).slice(0, 60).map(async (b, i) => {
    const k = bases.keyOf(b);
    const ours = ourName(b.town);
    if (ours) { out[k] = ours; return; }
    const hit = await cacheGet(SCOPE, cacheKey(clean(b.town), b.lat, b.lon));
    if (hit.hit) out[k] = (hit.value && hit.value.he) || null;
    else if (i < 20) keepAlive(findTown(b.town, b.lat, b.lon).catch(() => null));
  }));
  return out;
}

module.exports = { townName, findTown, tripTowns, ourName, _test: { pick, plain, OURS } };
