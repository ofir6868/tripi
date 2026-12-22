// The Hebrew name of a town the route sleeps in ("Agrigento" near 37.3, 13.6 → "אגריג'נטו").
//
// The stops carry their towns in English, off the map (public/js/trip-bases.js reads them),
// and a Hebrew page says no English. The site's own list answers first (public/js/
// places-en.js, no request at all); the rest is one question to Wikidata, asked *where the
// town is*, so the Syracuse in Sicily is never the one in New York. Free, no key, and cached
// here, at the edge and in the browser.
const { cacheGet, cacheSet, once } = require('./api-budget');
const PLACES_EN = require('../public/js/places-en.js');

const plain = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’'`´-]/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
const OURS = new Map();
for (const [he, en] of Object.entries(PLACES_EN)) if (!OURS.has(plain(en))) OURS.set(plain(en), he);

const SCOPE = 'town_he.v1';
const NEAR_KM = 25;
const UA = { 'User-Agent': 'TRIPMAKER/1.0 (https://tripmaker.co.il; town names)', Accept: 'application/json' };
async function ask(params) {
  try {
    const res = await fetch(`https://www.wikidata.org/w/api.php?format=json&${params}`, { headers: UA, signal: AbortSignal.timeout(6000) });
    return res.ok ? await res.json() : null;
  } catch { return null; }
}

// Wikidata's answer → the Hebrew name, or null when nothing there is this town in Hebrew
function pick(town, entities) {
  const want = plain(town);
  let best = null;
  for (const e of entities) {
    if (!e || e.missing !== undefined) continue;
    const names = [...Object.values(e.labels || {}).map((l) => l.value), ...Object.values(e.aliases || {}).flat().map((a) => a.value)].map(plain);
    if (!names.includes(want)) continue;
    const label = (e.labels && e.labels.he && e.labels.he.value) || (e.sitelinks && e.sitelinks.hewiki && e.sitelinks.hewiki.title) || '';
    const he = label.replace(/\s*\([^)]*\)\s*$/, '').trim();
    if (!/[א-ת]/.test(he) || he.length > 40) continue;
    // the town, its province and its football club share a name: the town is the one the
    // most Wikipedias write about
    const n = Object.keys(e.sitelinks || {}).length;
    if (!best || n > best.n) best = { he, n };
  }
  return best ? best.he : null;
}

// → the Hebrew name, null (there is none), or false (nobody answered: ask again later)
async function townName(town, lat, lon) {
  const name = String(town || '').replace(/[^\p{L}\p{N}\s'’.-]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
  if (name.length < 2 || !Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  const ours = OURS.get(plain(name));
  if (ours) return ours;
  const key = `${plain(name)}|${lat.toFixed(1)},${lon.toFixed(1)}`;
  const hit = await cacheGet(SCOPE, key);
  if (hit.hit) return hit.value && hit.value.he ? hit.value.he : null;
  return once(`${SCOPE}|${key}`, async () => {
    const s = await ask(`action=query&list=search&srlimit=20&srprop=&srsearch=${encodeURIComponent(`${name} nearcoord:${NEAR_KM}km,${lat.toFixed(3)},${lon.toFixed(3)}`)}`);
    if (!s || !s.query) return false;
    const ids = (s.query.search || []).map((r) => r.title).filter((t) => /^Q\d+$/.test(t));
    let he = null;
    if (ids.length) {
      const e = await ask(`action=wbgetentities&props=labels|aliases|sitelinks&languages=en|he|it|es|fr|de|pt&ids=${ids.join('|')}`);
      if (!e || !e.entities) return false;
      he = pick(name, ids.map((id) => e.entities[id]));
    }
    await cacheSet(SCOPE, key, { he });
    return he;
  });
}

module.exports = { townName, _test: { pick, plain, OURS } };
