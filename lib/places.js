// Does a place_query name a real, findable place? Geocoded against Photon — the same
// keyless OSM search the app's place-picker uses — and matched by name. One definition,
// shared by the build pipeline (which repairs or drops what fails) and by
// tools/ai-eval/places-audit.js (which measures it), so the audit's numbers and the
// pipeline's behavior can never mean different things.
//
// verifyPlace(query) → { verdict, best, activityLike, genericName }
//   ok        a candidate carrying this name exists in the right area
//   mismatch  the area answered, but nothing there carries this name
//   none      no geocoder results for any query variant
//   skipped   network trouble — NOT evidence about the place; callers fail open
//
// "mismatch"/"none" are evidence of — not proof of — an invented place: a real hole-in-
// the-wall restaurant can be missing from OSM. The audit run of 2026-08-16 put the
// split at roughly half truly invented, a quarter activity-style non-places, a quarter
// real places the matcher missed.

require('./env'); // the Google second opinion reads GOOGLE_PLACES_API_KEY — standalone runs (audit, tests) need it loaded too
const { meter, cacheGet, cacheGetWide, cacheSet, cacheFile, saved } = require('./api-budget');
const { keysOf, filingKeys, areaAgrees } = require('./place-alias');
const { keepAlive } = require('./background');
const { isTest } = require('./test-traffic');

// venue words that carry no identity: "Kyoto City Park" matching "some park in Kyoto"
// proves nothing, so these never count as the tokens that identify a place
const GENERIC = new Set([
  'temple', 'shrine', 'museum', 'market', 'park', 'garden', 'gardens', 'tower', 'hall',
  'palace', 'bridge', 'station', 'castle', 'center', 'centre', 'cultural', 'culture',
  'national', 'old', 'town', 'street', 'square', 'beach', 'bay', 'island', 'islands',
  'lake', 'mount', 'mountain', 'river', 'valley', 'falls', 'waterfall', 'gate', 'port',
  'harbor', 'harbour', 'cathedral', 'church', 'monastery', 'fort', 'fortress', 'grand',
  'observatory', 'aquarium', 'zoo', 'village', 'quarter', 'house', 'memorial', 'monument',
  'plaza', 'promenade', 'viewpoint', 'city', 'district', 'area', 'royal', 'big', 'little',
  // eatery/venue types: "Oshiyaga Sky Restaurant" must not verify off sky+restaurant
  // while the actual name token missed — the type words prove nothing about identity
  'restaurant', 'cafe', 'bar', 'bistro', 'grill', 'diner', 'tavern', 'taverna', 'pub',
  'hotel', 'hostel', 'resort', 'spa', 'club', 'lounge', 'bakery', 'brewery',
]);
// a business that wears a place's name: "Maya Bay Tours" (a booking office in Tonsai
// village, 7 km from the bay) outranked Google's own "Maya Bay" because only the office's
// address spelled out "Phi Phi" (Dec 24). A candidate whose name adds one of these words
// to the name asked for is the namesake's shop, not the place, unless the stop asked
// for that kind of place. Ranked below every clean candidate — still a fallback, since
// the model sometimes leaves "Hotel" off a hotel.
const TRADE = new Set([
  'tour', 'tours', 'travel', 'travels', 'agency', 'office', 'booking', 'ticket', 'tickets',
  'rental', 'rentals', 'rent', 'transfer', 'transfers', 'taxi', 'dive', 'diving', 'divers',
  'speedboat', 'sleepaboard', 'shop', 'store', 'souvenir', 'souvenirs', 'minimart', 'mart',
  'hotel', 'resort', 'hostel', 'guesthouse', 'bungalow', 'bungalows', 'villa', 'villas',
  'residence', 'apartment', 'apartments', 'restaurant', 'cafe', 'bar', 'spa', 'massage',
  'tattoo', 'pharmacy', 'school', 'academy', 'parking', 'visitor', 'visitors', 'mall',
]);
// The same name in other words. "Ciqikou Ancient Town" is Google's "Ciqikou, Chongqing",
// "Moray Archaeological Site" its "Zona Arqueologica Moray", "Yangtze River Cableway" its
// "The Ropeway Of Yangtze River" — and each was refused, sent to the corrector and lost its
// place (Dec 24-27 2026). Three kinds of word may differ, and nothing else may:
//   AGE and LAND  words that say nothing about which place it is
//   KIN           one kind of place in several words or languages
// Road and street are deliberately not in LAND: Google's "Jinli Road" is 9 km from the
// Jinli street everybody means.
const AGE = new Set(['ancient', 'historic', 'historical']);
const LAND = new Set(['town', 'city', 'area', 'district', 'site', 'sitio', 'zone', 'zona', 'the', 'and', 'del', 'las', 'los', 'les']);
const KIN = new Map([
  // kind 0 is also read by matchAlts
  ['cableway', 'ropeway', 'teleferico', 'telepherique', 'funivia', 'seilbahn'],
  ['archaeological', 'archeological', 'arqueologico', 'arqueologica', 'archeologico', 'archeologica', 'archeologique'],
  ['viewpoint', 'lookout', 'mirador', 'miradouro', 'belvedere'],
].flatMap((words, kind) => words.map((w) => [w, kind])));
// locality filler ("Chuo City", "Nara Prefecture") that shouldn't gate the area check
const CONTEXT_FILLER = new Set(['city', 'prefecture', 'province', 'district', 'ward', 'state']);
// Photon's single-letter element kinds, and the long forms the OSM API wants back
const OSM_TYPES = { n: 'node', w: 'way', r: 'relation', node: 'node', way: 'way', relation: 'relation' };
// macau/macao: the trips write "Macau", Google's English addresses say "Macao" —
// without the alias every real Macau stop fails the context check (audit 2026-08-24)
const COUNTRY_ALIAS = { usa: ['united', 'states'], us: ['united', 'states'], uk: ['united', 'kingdom'], uae: ['emirates'], macau: ['macao'], macao: ['macau'] };
// wording that describes an activity rather than a place — a report hint, not a verdict
const ACTIVITY_RE = /\b(tour|dinner|lunch|breakfast|shopping|walk|experience|show|cruise|class|tasting|transfer|free time|nightlife)\b/i;

// fold case, diacritics and hyphens so "Sensō-ji" ≈ "Sensoji" ≈ "Senso Ji"
const norm = (s) => (s || '')
  .toLowerCase()
  .normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/['’ʼ-]/g, '')
  .replace(/[^a-z0-9]+/g, ' ')
  .trim();
const toks = (s) => norm(s).split(' ').filter(Boolean);

// containment must start at a word boundary: "senso" opens "Sensō-ji" and counts,
// but "keiji" buried mid-word in "Gankei-ji" is a different temple wearing a
// coincidental suffix — Google's fuzzy search surfaces exactly these
const atBoundary = (tokens, joined, t) => {
  let offset = 0;
  for (const tok of tokens) {
    if (joined.startsWith(t, offset)) return true;
    offset += tok.length;
  }
  return false;
};
// one letter apart, same length or one longer — and only for long words, where a single
// letter is spelling and not identity: Barcelona's "Cerveseria Catalana" (Catalan) is
// Google's "Cerveceria Catalana" (Spanish), and the place lost its pin over the s
const oneOff = (a, b) => {
  if (a.length < 7 || b.length < 7 || Math.abs(a.length - b.length) > 1) return false;
  const [x, y] = a.length <= b.length ? [a, b] : [b, a];
  let i = 0;
  while (i < x.length && x[i] === y[i]) i++;
  return x.length === y.length ? x.slice(i + 1) === y.slice(i + 1) : x.slice(i) === y.slice(i + 1);
};
const tokenIn = (t, candTokens, candJoined) =>
  candTokens.includes(t) ||
  (t.length >= 4 && atBoundary(candTokens, candJoined, t)) ||
  candTokens.some((c) => c.length >= 4 && t.includes(c)) ||
  candTokens.some((c) => oneOff(t, c));

// a name like "Wat Saket (Golden Mount)" or "MAXXI - National Museum of ..." is
// several names in a trenchcoat — match each alone before judging the place missing
function altNames(name) {
  const alts = [name];
  const paren = name.match(/^([^(]*)\(([^)]*)\)/);
  if (paren) alts.push(paren[1], paren[2]);
  alts.push(...name.split(/\s[-–—]\s/));
  return [...new Set(alts.map((a) => a.trim()).filter(Boolean))];
}

function parseQuery(q) {
  const parts = String(q).split(',').map((p) => p.trim()).filter(Boolean);
  const expand = (ts) => ts.flatMap((t) => (COUNTRY_ALIAS[t] ? [t, ...COUNTRY_ALIAS[t]] : [t]));
  const ctxParts = parts.slice(1).map((p) => toks(p).filter((t) => !CONTEXT_FILLER.has(t)));
  const contextTokens = expand(ctxParts.flat());
  // the context parts before the last name the specific place (city, neighborhood);
  // the last is usually the country — evidence so weak that "…, Tokyo, Japan" once
  // matched a same-name park in Osaka on "Japan" alone. Tracked separately so a
  // candidate matching the city can be preferred over one matching only the country.
  const innerTokens = ctxParts.length >= 2 ? expand(ctxParts.slice(0, -1).flat()) : [];
  // with two of them or more, the widest: a state or a province, or the city of a quarter
  const regionTokens = ctxParts.length >= 3 ? expand(ctxParts[ctxParts.length - 2]) : [];
  const alts = altNames(parts[0] || '').map((name) => {
    const nameTokens = toks(name);
    // two-letter tokens are articles and fillers ("Ta", "tou", "de") — counting them
    // as identity sinks real matches under their own decoration
    return { nameTokens, distinctive: nameTokens.filter((t) => t.length > 2 && !GENERIC.has(t) && !contextTokens.includes(t)) };
  }).filter((a) => a.nameTokens.length);
  return { parts, contextTokens, innerTokens, regionTokens, alts };
}

// the one name-matching rule, shared by the OSM scorer and the Google scorer so the
// two opinions can never mean different things by "this is that place"
function matchAlts(parsed, candTokens, candJoined) {
  let score = 0, passing = false;
  for (const alt of parsed.alts) {
    // no distinctive words ("Tokyo Tower") → every name word must appear. With 1-2
    // distinctive words, all of them must — at two, letting one common word carry it
    // passed "Shuba Happy" on "Happy Owl Cafe". From three on, half is enough
    // ("Meiji" carries Meiji Jingu Main Shrine).
    const need = alt.distinctive.length ? alt.distinctive : alt.nameTokens;
    const hit = need.filter((t) => tokenIn(t, candTokens, candJoined)).length;
    const s = need.length ? hit / need.length : 0;
    if (s > score) score = s;
    if (need.length <= 2 || !alt.distinctive.length ? s === 1 : s >= 0.5) passing = true;
    // the canonical-core rule: registries answer a decorated query with the bare
    // name — "Jojoen" for "Yakiniku Jojoen", "Karamanlidika" for "Ta Karamanlidika
    // tou Fani". Every candidate token must appear INSIDE the queried name (exact,
    // or as a whole long substring of it — never the reverse, which once let
    // "HappyBridal" ride in on the "Happy" of "Shuba Happy"), anchored by a LONG
    // distinctive hit — a short anchor ("Sky") would wave through every same-type
    // venue in the city.
    const altJoined = alt.nameTokens.join('');
    const inName = (c) => alt.nameTokens.includes(c) || (c.length >= 4 && atBoundary(alt.nameTokens, altJoined, c));
    // a cable car is not the river it crosses: that one word is never decoration
    const ride = alt.nameTokens.find((t) => KIN.get(t) === 0);
    if (!passing && candTokens.length && (!ride || candTokens.some((c) => KIN.get(c) === 0))
      && need.some((t) => t.length >= 5 && tokenIn(t, candTokens, candJoined))
      && candTokens.every(inName)) {
      passing = true;
      if (s < 0.75) score = Math.max(score, 0.75); // a core match is a strong match
    }
  }
  const asked = new Set(parsed.alts.flatMap((a) => a.nameTokens));
  const trade = candTokens.some((t) => TRADE.has(t) && !asked.has(t));
  return { score, passing, trade };
}
// see AGE, LAND and KIN above. Both ways: every word asked for is in the candidate's name,
// and every word of the candidate was asked for. Only for a question that names its city
// (the caller checks that it matched): "Rhodes Ancient Town, Greece" is not the island.
function sameInOtherWords(parsed, candTokens) {
  if (!parsed.innerTokens.length || !candTokens.length) return false;
  const loose = (t) => t.length <= 2 || AGE.has(t) || LAND.has(t);
  const kin = (a, b) => KIN.has(a) && KIN.get(a) === KIN.get(b);
  const like = (a, b) => a === b || kin(a, b) || oneOff(a, b);
  return parsed.alts.some(({ nameTokens }) => {
    const asked = nameTokens.filter((t) => !loose(t));
    // a word of its own, not a kind of place and not the city again
    if (!asked.some((t) => t.length >= 4 && !GENERIC.has(t) && !KIN.has(t) && !parsed.contextTokens.includes(t))) return false;
    return asked.every((t) => candTokens.some((c) => like(t, c)))
      && candTokens.every((c) => loose(c) || parsed.contextTokens.includes(c) || nameTokens.some((t) => like(c, t)));
  });
}
// Two kinds of place the free last witness gets wrong with the right name in hand. A river
// answers with the middle of one stretch of it: "Chao Phraya River, Bangkok" stood in
// Ayutthaya, 55 km up. An airport answers with the hotels around it: "Courtyard by Marriott
// Bangkok Suvarnabhumi Airport" was the airport of a flight (both Dec 27)
function sureOf(parsed, name) {
  const asked = parsed.alts.flatMap((a) => a.nameTokens);
  if (asked.includes('river')) return false;
  if (!asked.includes('airport')) return true;
  return toks(name).every((t) => asked.includes(t) || parsed.contextTokens.includes(t) || t === 'international' || t.length <= 2);
}
// the order every picker shares: a candidate in the named city beats one that matched the
// country only, and a business wearing the name ranks under both (TRADE above)
const rankOf = (c) => (c.trade ? -1 : (c.contextOk ? 2 : 0) + (c.contextFull ? 1 : 0));
const byRankThenScore = (a, b) => rankOf(b) - rankOf(a) || b.score - a.score;

// OSM elements that carry a famous sight's name in the sight's own city and are not it.
// Nothing in the answer tells them apart, so they are named here, one by one, each seen on
// real trips. way/376312450: a neighbourhood Wat Pho in Taling Chan, 7 km from the
// Reclining Buddha; six trips between Dec 3 and Dec 20 2026 sent people there
const NAMESAKES = new Set(['way/376312450']);
function scoreCandidate(f, parsed) {
  const p = f.properties || {};
  if (!p.name) return null;
  if (NAMESAKES.has(`${OSM_TYPES[String(p.osm_type || '').toLowerCase()]}/${p.osm_id}`)) return null;
  const candTokens = toks(p.name);
  const candJoined = candTokens.join('');
  const locTokens = [p.country, p.state, p.city, p.district, p.county, p.locality].flatMap(toks);
  const contextOk = !parsed.contextTokens.length ||
    parsed.contextTokens.some((t) => tokenIn(t, locTokens, locTokens.join('')));
  // did the SPECIFIC part of the context (the city, not the country) also answer?
  // a word the country shares with a region is the country again: "Remarkable Rocks, …, South
  // Australia" matched its namesake in Queensland on "Australia", 2,000 km away (Dec 27)
  const country = toks(p.country);
  const own = (ts) => { const rest = ts.filter((t) => !tokenIn(t, country, country.join(''))); return rest.length ? rest : ts; };
  const answers = (ts) => own(ts).some((t) => tokenIn(t, locTokens, locTokens.join('')));
  const contextFull = !parsed.innerTokens.length || answers(parsed.innerTokens);
  let { score, passing, trade } = matchAlts(parsed, candTokens, candJoined);
  if (!passing && contextFull && sameInOtherWords(parsed, candTokens)) { passing = true; score = 0.9; }
  return {
    name: p.name,
    trade,
    where: [p.city || p.district, p.country].filter(Boolean).join(', '),
    // the country this candidate actually sits in — what tells a Paris stop on a
    // Japan trip apart from a Tokyo one, since both are perfectly real places
    cc: p.countrycode ? String(p.countrycode).toLowerCase() : null,
    score,
    passing,
    contextOk,
    contextFull,
    // "Street, Town, State, Country": is it in that state?
    regionOk: !parsed.regionTokens.length || answers(parsed.regionTokens),
    lat: f.geometry && f.geometry.coordinates ? f.geometry.coordinates[1] : null,
    lon: f.geometry && f.geometry.coordinates ? f.geometry.coordinates[0] : null,
    // Photon names the OSM element it matched, and that pair is the free key to
    // everything else OSM knows about the place — opening_hours above all
    // (lib/opening-hours.js). It costs nothing here: the geocoder call already paid
    // for it, exactly as the coordinates below it did.
    // Photon writes the element kind as a single letter ("N" / "W" / "R"); the OSM API
    // addresses it by the full word. Normalised here, at the one place it enters the
    // system, so nothing downstream has to know both spellings exist.
    osm_type: OSM_TYPES[String(p.osm_type || '').toLowerCase()] || null,
    osm_id: p.osm_id != null ? String(p.osm_id) : null,
  };
}

// ---------- the HTTP side ----------
// One module-wide limiter across every concurrent build and audit: the public Photon
// instance is the scarce resource, not this server. Each slot is held a beat after the
// response so total throughput stays polite.
const MAX_IN_FLIGHT = 3;
const SLOT_COOLDOWN_MS = 200;
let inFlight = 0;
const waiters = [];
const acquire = () => {
  if (inFlight < MAX_IN_FLIGHT) { inFlight++; return Promise.resolve(); }
  return new Promise((r) => waiters.push(r));
};
const release = () => setTimeout(() => {
  const next = waiters.shift();
  if (next) next(); else inFlight--;
}, SLOT_COOLDOWN_MS);

// What the geocoders actually cost a build, counted where the calls are made. On
// 2026-11-29 a six-day Berlin build spent 65 of its 92 seconds between the model's
// answer and the first verdict, and nothing anywhere said whether that was a slow
// Photon, a silent one, or the queue in front of it. The build reads a snapshot before
// and after (routes/ai.js) and logs the difference.
const stats = { photon: 0, photonMs: 0, photonTimeout: 0, photonHttp: 0, google: 0, googleMs: 0, googleMiss: 0, googleReused: 0, queueMs: 0, nominatim: 0, nominatimOk: 0, nominatimSkipped: 0 };
const statsSnapshot = () => ({ ...stats });

// That line's first reading, the same night, from a five-day Lisbon build: 52 Photon
// calls, 33 timed out at four seconds each and 12 were refused — seven answers in all,
// 53 seconds of a 71-second build, and Google carried the verification anyway. From
// the server's shared addresses the public Photon is throttled most of the time, so a
// call that has not answered in PHOTON_TIMEOUT_MS is not going to, and waiting four
// seconds for it three times per place is the wait travellers were leaving during.
const PHOTON_TIMEOUT_MS = 2500;

// Google has a limiter of its own: its quota is per minute and generous, and sharing
// Photon's three slots meant every rescue queued behind calls that were busy timing out.
const G_MAX_IN_FLIGHT = 5;
const G_COOLDOWN_MS = 100;
let gInFlight = 0;
const gWaiters = [];
const gAcquire = () => {
  if (gInFlight < G_MAX_IN_FLIGHT) { gInFlight++; return Promise.resolve(); }
  return new Promise((r) => gWaiters.push(r));
};
const gRelease = () => setTimeout(() => {
  const next = gWaiters.shift();
  if (next) next(); else gInFlight--;
}, G_COOLDOWN_MS);

let consecutiveFails = 0;
let breakerUntil = 0;

// null = network trouble (≠ an empty result, which is a real answer)
async function photonSearch(q, timeoutMs, bias = null) {
  const queued = Date.now();
  await acquire();
  const began = Date.now();
  stats.queueMs += began - queued;
  // a build asks about all of its places at once, so twenty of them are already in
  // this queue when the first three find Photon silent and trip the breaker. They used
  // to go on and time out one by one anyway — the breaker only turned away lookups
  // that had not started. The slot goes straight back and the place goes to Google.
  if (began < breakerUntil) {
    const next = waiters.shift();
    if (next) next(); else inFlight--;
    return null;
  }
  stats.photon++;
  // the timer starts only once a slot is held: it times the HTTP call, not the queue.
  // Started before acquire(), an audit-sized run aborts every query still waiting in
  // line — which is how the 2026-08-24 audit skipped 749/971 stops on a healthy Photon.
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const near = bias && Number.isFinite(bias.lat) && Number.isFinite(bias.lon)
      ? `&lat=${bias.lat.toFixed(4)}&lon=${bias.lon.toFixed(4)}&location_bias_scale=0.1` : '';
    const res = await fetch('https://photon.komoot.io/api/?limit=8&lang=en&q=' + encodeURIComponent(q) + near, {
      signal: ctrl.signal,
      headers: { 'user-agent': 'tripmaker-places/1' },
    });
    if (!res.ok) { stats.photonHttp++; return null; }
    return (await res.json()).features || [];
  } catch {
    stats.photonTimeout++;
    return null;
  } finally {
    stats.photonMs += Date.now() - began;
    clearTimeout(timer);
    release();
  }
}

// ---------- the third witness: Nominatim ----------
// Every day from 2026-12-12 the two witnesses above failed together. Photon refuses this
// host's shared addresses most of the time, so Google carries the verification — and
// Google's SearchText quota (150 a day, CONSOLE_DAILY_QUOTA) was spent by the evening:
// 1,386 refused rescues on 2026-12-21 alone. Past that point a place got 'skipped', the
// stop was saved with no coordinates, and whole days of trips reached the map empty
// (Rome days 12-20, every Samui day of a Phuket trip). Nominatim is OpenStreetMap's own
// geocoder: keyless, free, the same data Photon serves, and a different front door. Its
// rules are one request a second, an honest user-agent and no bulk runs — so it is only
// asked when both witnesses above could not answer, it is paced on a single slot, and a
// caller says how long it is willing to queue (a build waits seconds; the background
// sweep, lib/pin-sweep.js, can wait its turn).
const NOMINATIM_GAP_MS = 1100;
const NOMINATIM_SCOPE = 'nominatim.v1';
let nomNextAt = 0;
let nomFails = 0;
let nomBreakerUntil = 0;
const NOMINATIM_TYPES = { node: 'node', way: 'way', relation: 'relation', n: 'node', w: 'way', r: 'relation' };

// Nominatim's answer in Photon's shape, so scoreCandidate — the one matcher — judges it
function nominatimToFeatures(rows) {
  const out = [];
  for (const r of rows || []) {
    const a = r.address || {};
    const lat = Number(r.lat), lon = Number(r.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
    const props = {
      country: a.country, countrycode: a.country_code, state: a.state || a.region || a.province,
      city: a.city || a.town || a.village || a.municipality || a.island, district: a.city_district || a.suburb || a.borough,
      county: a.county || a.state_district, locality: a.neighbourhood || a.quarter || a.hamlet || a.archipelago,
      osm_type: NOMINATIM_TYPES[String(r.osm_type || '').toLowerCase()] || null, osm_id: r.osm_id,
    };
    const geometry = { coordinates: [lon, lat] };
    const names = [r.name, r.namedetails && r.namedetails['name:en'], r.namedetails && r.namedetails.name]
      .filter((n, i, all) => n && all.indexOf(n) === i);
    for (const name of names) out.push({ properties: { ...props, name }, geometry });
  }
  return out;
}

// null = no answer (breaker open, queue too long, network, refusal) — never evidence
// box: { lat, lon, km } — only places inside that square (bounded=1), for findNear
// kinds: the rows themselves with what each one is (onTheMap), kept apart in the cache
async function nominatimSearch(q, { timeoutMs = 6000, maxWaitMs = 8000, box = null, kinds = false } = {}) {
  let boxParam = '';
  if (box && Number.isFinite(box.lat) && Number.isFinite(box.lon) && box.km > 0) {
    const dLat = box.km / 111, dLon = box.km / (111 * Math.max(0.2, Math.cos(box.lat * Math.PI / 180)));
    const f = (n) => n.toFixed(2);
    boxParam = `&bounded=1&viewbox=${f(box.lon - dLon)},${f(box.lat + dLat)},${f(box.lon + dLon)},${f(box.lat - dLat)}`;
  }
  const shape = (rows) => (kinds ? rows : nominatimToFeatures(rows));
  const cacheKey = boxParam ? `${q} #${boxParam}` : kinds ? `${q} #kinds` : q;
  const hit = await cacheGet(NOMINATIM_SCOPE, cacheKey);
  if (hit.hit) return shape(hit.value);
  if (Date.now() < nomBreakerUntil) return null;
  // one slot: claim the next free second, or give up if it is further off than we'll wait
  const at = Math.max(Date.now(), nomNextAt);
  if (at - Date.now() > maxWaitMs) { stats.nominatimSkipped++; return null; }
  nomNextAt = at + NOMINATIM_GAP_MS;
  if (at > Date.now()) await new Promise((r) => setTimeout(r, at - Date.now()));
  stats.nominatim++;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&addressdetails=1&namedetails=1&accept-language=en&q=' + encodeURIComponent(q) + boxParam, {
      signal: ctrl.signal,
      headers: { 'user-agent': 'tripmaker-places/1 (+https://tripmaker.co.il)', 'accept-language': 'en' },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const rows = await res.json();
    nomFails = 0;
    stats.nominatimOk++;
    // keep only what the matcher reads: the answer is remembered, and the policy asks for that
    const slim = (Array.isArray(rows) ? rows : []).map((r) => ({
      lat: r.lat, lon: r.lon, name: r.name, osm_type: r.osm_type, osm_id: r.osm_id,
      address: r.address, namedetails: r.namedetails ? { name: r.namedetails.name, 'name:en': r.namedetails['name:en'] } : null,
      ...(kinds ? { category: r.category } : {}),
    }));
    await cacheSet(NOMINATIM_SCOPE, cacheKey, slim);
    return shape(slim);
  } catch (err) {
    // a refusal (429/403) or silence: back off for a minute rather than knock again
    if (++nomFails >= 2) {
      nomBreakerUntil = Date.now() + 60000;
      console.warn(`places: nominatim unavailable (${err.message || err.name}) — paused for a minute`);
    }
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// ---------- the second opinion ----------
// Google Places text search, consulted only after OSM failed to vouch for a place:
// the hole-in-the-wall eatery OSM has never heard of is exactly what Google knows
// best, and during a Photon outage it is the only witness left standing. The same
// name matcher judges Google's answer — Google fuzzy-matches as happily as Photon,
// and "Vanora, Chalkida" must not come back as some random Chalkida shop. Needs
// GOOGLE_PLACES_API_KEY; without it (or on any error, or when the quota runs dry)
// the answer is null and the OSM verdict stands. The field mask keeps the call in
// the cheapest tier that still returns a name to match and a country to check.
let google429s = 0;
// The rescue is the only part of verification that costs money — Photon is keyless and
// free — so it is the only part that is budgeted and remembered across deploys.
//
// The scope carries the field mask's shape: what is cached is what that mask bought, so
// changing the mask must not serve answers shaped by the old one. Bump the suffix with
// the mask, and with any change to scoreGooglePlace that would judge the same answer
// differently — a cache that outlives a matcher change is a cache that hides it.
const SEARCH_SCOPE = 'place_search.v1';
const searchBudget = meter('place_search'); // Text Search Pro — lib/google-skus.js

// The same places by name, whatever the question's wording (lib/place-alias.js). Rows here
// point at SEARCH_SCOPE rows and hold no answer of their own. Bump the suffix with any
// change to the keys: fileKnown() then files everything again under the new ones.
const NAME_SCOPE = 'place_name.v1';
const REUSE_KM = 0.3; // two entries this close are one place that Google holds twice

// A place already bought under another wording, or null. `others` are the answers filed
// under this question's name; each was vouched for when it was bought, so what is left to
// ask is whether the area is the same, and whether the name is one place there or two.
function reusable(q, others) {
  const fits = [];
  for (const o of others || []) {
    const p = (o.value || []).find((x) => x.id === o.id);
    if (p && p.location && areaAgrees(q, o.key, p.formattedAddress)) fits.push({ place: p, askedAs: o.key });
  }
  if (!fits.length) return null;
  const at = (p) => ({ lat: p.location.latitude, lon: p.location.longitude });
  return fits.every((f) => kmBetween(at(f.place), at(fits[0].place)) <= REUSE_KM) ? fits[0] : null;
}

// bought: an object to mark when this call really went to Google.
// reuse: also accept a place filed under another wording; the answer is then { reused }.
async function googleSearch(q, timeoutMs, lang = 'en', { bought = {}, reuse = false } = {}) {
  const key = process.env.GOOGLE_PLACES_API_KEY;
  if (!key) return null;
  // the answer depends on the language it was asked in, so each language is its own entry
  const cacheKey = lang === 'en' ? q : `${q} #${lang}`;

  // an answer we already hold, including a remembered "Google found nothing" — the
  // places that reach the rescue are exactly the ones that reach it again on the next
  // build, so this is where the repeat spending was
  const hit = reuse
    ? await cacheGetWide(SEARCH_SCOPE, cacheKey, NAME_SCOPE, keysOf(q))
    : await cacheGet(SEARCH_SCOPE, cacheKey);
  if (hit.hit) return hit.value;
  const known = reuse ? reusable(q, hit.others) : null;
  if (known) {
    saved(SEARCH_SCOPE);
    stats.googleReused++;
    console.log(`places: "${q}" answered by "${known.askedAs}" — no new search`);
    return { reused: known.place };
  }

  // budget before the limiter, so a spent month costs no waiting either. A refusal here
  // is indistinguishable to the caller from a missing key or an error: null, the OSM
  // verdict stands, and nothing about a place is decided by our billing.
  if (!(await searchBudget.claim())) return null;

  // paced like Photon, on its own limiter (above): Google's per-minute quota is a scarce
  // resource too, and an unpaced rescue during a Photon outage fires every pending
  // query at once — the 2026-08-24 audit burned the quota exactly that way
  await gAcquire();
  const began = Date.now();
  stats.google++;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    // send, not fetch: the claim is already held, and send gives it back for any answer
    // Google did not serve (lib/api-budget.js)
    const res = await searchBudget.send('https://places.googleapis.com/v1/places:searchText', {
      method: 'POST',
      signal: ctrl.signal,
      headers: {
        'content-type': 'application/json',
        'X-Goog-Api-Key': key,
        'X-Goog-FieldMask': 'places.id,places.displayName,places.formattedAddress,places.location,places.addressComponents',
      },
      body: JSON.stringify({ textQuery: q, languageCode: lang, maxResultCount: 5 }),
    });
    if (!res.ok) {
      // an exhausted quota is routine per call but news per run: silent 429s are how
      // an entire audit shipped without its second opinion and nothing said so
      if (res.status === 429) { if (google429s++ % 50 === 0) console.warn(`google places 429 — quota exhausted (×${google429s} this process)`); }
      else console.warn('google places', res.status, (await res.text().catch(() => '')).slice(0, 150));
      return null; // never cached, and never billed: a 429 or a 500 is not an answer
    }
    const places = (await res.json()).places || [];
    // an empty array is a real answer — "Google looked and there is nothing" is the
    // evidence that hardens a 'skipped' verdict into 'mismatch', and it costs the same
    // to ask for as a full one, so it is worth remembering too
    await cacheSet(SEARCH_SCOPE, cacheKey, places);
    bought.yes = true;
    return places;
  } catch {
    return null;
  } finally {
    stats.googleMs += Date.now() - began;
    clearTimeout(timer);
    gRelease();
  }
}

// country → the language its places are named in, where that language is written in the
// Latin alphabet (see googleRescue)
const LOCAL_LANG = {
  it: 'it', sm: 'it', va: 'it', pt: 'pt', br: 'pt', es: 'es', mx: 'es', ar: 'es', co: 'es', pe: 'es', cl: 'es',
  cr: 'es', cu: 'es', ec: 'es', bo: 'es', uy: 'es', pa: 'es', gt: 'es', do: 'es', fr: 'fr', mc: 'fr', ma: 'fr',
  de: 'de', at: 'de', ch: 'de', li: 'de', nl: 'nl', be: 'nl', cz: 'cs', pl: 'pl', hu: 'hu', ro: 'ro', hr: 'hr',
  si: 'sl', sk: 'sk', tr: 'tr', dk: 'da', se: 'sv', no: 'no', fi: 'fi', is: 'is', ee: 'et', lv: 'lv', lt: 'lt',
  al: 'sq', vn: 'vi', id: 'id', my: 'ms',
};

function scoreGooglePlace(p, parsed) {
  const name = p.displayName && p.displayName.text;
  if (!name) return null;
  const candTokens = toks(name);
  const locTokens = toks(p.formattedAddress || '');
  const locJoined = locTokens.join('');
  const country = (p.addressComponents || []).find((c) => (c.types || []).includes('country'));
  let { score, passing, trade } = matchAlts(parsed, candTokens, candTokens.join(''));
  // Google often leaves the city out of the address and puts it in the name: "Ciqikou,
  // Chongqing" at "Shapingba District, China"
  const contextFull = !parsed.innerTokens.length || parsed.innerTokens.some((t) => tokenIn(t, locTokens, locJoined) || candTokens.includes(t));
  if (!passing && contextFull && sameInOtherWords(parsed, candTokens)) { passing = true; score = 0.9; }
  return {
    name,
    trade,
    where: p.formattedAddress || '',
    cc: country && country.shortText ? String(country.shortText).toLowerCase() : null,
    score,
    passing,
    contextOk: !parsed.contextTokens.length || parsed.contextTokens.some((t) => tokenIn(t, locTokens, locJoined)),
    contextFull,
    lat: p.location ? p.location.latitude : null,
    lon: p.location ? p.location.longitude : null,
    place_id: p.id || null,
  };
}

// the best of Google's candidates, and whether it is good enough to vouch for the place
function pickGoogle(places, parsed) {
  let best = null;
  for (const p of places) {
    const s = scoreGooglePlace(p, parsed);
    if (!s) continue;
    if (!best || byRankThenScore(s, best) < 0) best = s;
  }
  return { best, good: !!(best && best.passing && best.contextOk) };
}
// Asked in English, Google answers in English — "Theatre of Marcellus" for the model's
// "Teatro di Marcello", "Church of Saint Louis of the French" for "San Luigi dei
// Francesi" — and the matcher, comparing names, called six real Roman places missing
// in one build (2026-11-29). So a place Google found in the right area under another
// name is asked for once more in the country's own language, and vouched for only if
// that answer is the SAME place (same id) carrying the name that was asked for. Latin
// alphabets only: the matcher cannot read the others, and the model romanises those.
const inArea = (places, parsed) => places.filter((p) => { const s = scoreGooglePlace(p, parsed); return s && s.contextOk; });
function localLang(places, parsed) {
  const first = inArea(places, parsed)[0];
  const s = first && scoreGooglePlace(first, parsed);
  return (s && s.cc && LOCAL_LANG[s.cc]) || null;
}
function pickLocal(places, local, parsed) {
  const here = inArea(places, parsed);
  for (const lp of local || []) {
    const en = here.find((p) => p.id && p.id === lp.id);
    const name = lp.displayName && lp.displayName.text;
    if (!en || !name) continue;
    const t = toks(name);
    const m = matchAlts(parsed, t, t.join(''));
    if (m.passing) return { ...scoreGooglePlace(en, parsed), name, score: m.score, passing: true };
  }
  return null;
}
// what Google did find in the named area when the name did not match, best first: the
// corrector (routes/ai.js repairPlaces) is shown these, because a matcher that compares
// letters cannot know that "Chocolate Museum" is the Schokoladenmuseum, or read 锦里
const SEEN_MAX = 4;
function seenBy(places, parsed) {
  return places.map((p) => scoreGooglePlace(p, parsed))
    .filter((c) => c && c.contextOk && !c.trade && c.lat != null)
    .slice(0, SEEN_MAX)
    .map((c) => ({ name: c.name, where: c.where, cc: c.cc, lat: c.lat, lon: c.lon, place_id: c.place_id, contextFull: c.contextFull }));
}
const filing = (query, best) => filingKeys(query, best.name).map((key) => ({ key, pair: [query, best.place_id] }));

// null = Google never answered (no key / error / quota); otherwise { answered, best }
// with best only when a candidate passed the same name + context bar OSM answers face
async function googleRescue(query, parsed, timeoutMs) {
  const bought = {};
  const places = await googleSearch(query, Math.max(timeoutMs, 5000), 'en', { bought, reuse: true });
  if (places === null) return null;
  if (places.reused) {
    const r = scoreGooglePlace(places.reused, parsed);
    // the name was matched when the place was bought, under a key equal to this one's
    if (r) return { answered: true, best: { name: r.name, where: r.where, cc: r.cc, score: 1, lat: r.lat, lon: r.lon,
      place_id: r.place_id, source: 'google', osm_type: null, osm_id: null } };
    return null;
  }
  let { best, good } = pickGoogle(places, parsed);
  if (!good) {
    const lang = localLang(places, parsed);
    const local = lang ? await googleSearch(query, Math.max(timeoutMs, 5000), lang, { bought }) : null;
    const hit = pickLocal(places, local, parsed);
    if (hit) { best = hit; good = true; }
  }
  // filed under its names for the next wording. Only when something was just bought: the
  // claim has used the database a moment ago, so the write wakes nothing, and nobody waits
  if (good && bought.yes && best.place_id) {
    keepAlive(cacheFile(NAME_SCOPE, filing(query, best)).catch((err) => console.error('places: could not file a place by name —', err.message)));
  }
  // Google is the last witness a place gets, so its "no" is worth a line: a real place
  // refused here loses its pin (Lisbon's Padrão dos Descobrimentos did, 2026-11-29),
  // and without the name Google answered with there is no telling why
  if (!good) {
    stats.googleMiss++;
    console.log(`places: google did not vouch for "${query}" — ${places.length} result(s)` +
      (best ? `, closest "${best.name}" (${best.where}) name ${best.passing ? 'ok' : 'differs'}, area ${best.contextOk ? 'ok' : 'differs'}` : ''));
  }
  return {
    answered: true,
    seen: good ? [] : seenBy(places, parsed),
    best: good ? {
      name: best.name, where: best.where, cc: best.cc, score: +best.score.toFixed(2),
      lat: best.lat, lon: best.lon, place_id: best.place_id, source: 'google', contextFull: !!best.contextFull, trade: !!best.trade,
      osm_type: null, osm_id: null, // Google's answer carries no OSM identity
    } : null,
  };
}

// a Photon outage must cost a build seconds, not minutes: a few all-variants-failed
// lookups in a row trip a breaker and everything inside the window comes back 'skipped'
const BREAKER_AFTER_FAILS = 3;
// 8s, not a minute: on 2026-08-19 Photon went quiet for about twenty minutes and every
// build inside that window shipped unverified and unpinned. A short breaker still
// spares a build the timeouts of a dead geocoder, but lets the retry below find it the
// moment it comes back instead of writing the whole trip off.
const BREAKER_MS = 8000;
// (consecutiveFails and breakerUntil live above photonSearch, which reads them too)

const cache = new Map(); // query → result; popular places repeat across trips
const CACHE_MAX = 5000;

// allowGoogle:false keeps a call on the keyless road — Photon decides, and the paid
// second opinion is never consulted. The backfill (lib/osm-backfill.js) runs that way:
// it wants the OSM element id and nothing else, and Google's answer carries none, so
// paying for it would buy a thousand lookups of something it cannot supply.
async function verifyPlace(query, { timeoutMs = 4000, allowGoogle = true, nominatimWaitMs = 8000, nominatimVariants = 2, photon = true } = {}) {
  // a Photon-only verdict is not the same answer as a full one, so it must not be
  // served from — or written into — the cache the full path shares
  if (allowGoogle && cache.has(query)) return cache.get(query);
  const parsed = parseQuery(query);
  const flags = {
    activityLike: ACTIVITY_RE.test(parsed.parts[0] || ''),
    genericName: !parsed.alts.some((a) => a.distinctive.length),
  };
  if (!parsed.alts.length) return { verdict: 'none', best: null, ...flags };

  let sawAnswer = false;
  let best = null;
  // an open breaker skips the Photon pass, not the whole verdict — Google below
  // still gets its say, which is what keeps builds verified through an OSM outage
  if (photon && Date.now() >= breakerUntil) {
    // the full query first; then the bare name with just the city, then just the
    // country — Photon chokes on middle locality parts and on decorated names
    const name = parsed.parts[0];
    const short = altNames(name).find((a) => a !== name) || name;
    const variants = [...new Set([
      query,
      parsed.parts.length >= 3 ? `${short}, ${parsed.parts[1]}` : null,
      parsed.parts.length >= 2 ? `${short}, ${parsed.parts[parsed.parts.length - 1]}` : null,
    ].filter(Boolean))];

    for (const v of variants) {
      const feats = await photonSearch(v, Math.min(timeoutMs, PHOTON_TIMEOUT_MS));
      // silence is about the geocoder, not about this spelling of the place — the next
      // variant would wait for the same silence. Stop here; Google gets its say below.
      if (feats === null) break;
      sawAnswer = true;
      for (const f of feats) {
        const s = scoreCandidate(f, parsed);
        if (!s) continue;
        // a candidate in the named city beats one that matched only the country —
        // contextFull with inner tokens implies contextOk, so the tiers stay ordered
        if (!best || byRankThenScore(s, best) < 0) best = s;
      }
      // keep trying variants while only a country-level match answered: the shorter
      // queries are exactly where the right-city candidate tends to surface
      if (best && best.passing && best.contextOk && best.contextFull && !best.trade) break;
    }
    if (sawAnswer) consecutiveFails = 0;
    else if (++consecutiveFails >= BREAKER_AFTER_FAILS) breakerUntil = Date.now() + BREAKER_MS;
  }

  // the verdict judges existence, so country-level context still earns 'ok' — a
  // right-name-wrong-city candidate is a real place with a bad pin, and distance
  // (day spread, replacement circles) is the caller's check, not this one's
  let verdict = best && best.passing && best.contextOk ? 'ok' : best ? 'mismatch' : sawAnswer ? 'none' : 'skipped';
  // lat/lon are the matched candidate's — meaningful when the verdict is ok, and
  // free either way: the geocoder call already paid for them
  let chosen = best ? {
    name: best.name, where: best.where, cc: best.cc, score: +best.score.toFixed(2),
    lat: best.lat, lon: best.lon, place_id: null,
    osm_type: best.osm_type || null, osm_id: best.osm_id || null, contextFull: !!best.contextFull,
  } : null;

  // OSM wouldn't vouch — Google gets the second opinion. A pass upgrades to 'ok'
  // (with the place_id that makes maps links deterministic); a Google that answered
  // and found nothing during an OSM outage is real evidence, so 'skipped' hardens to
  // 'mismatch' instead of failing open.
  let googleAnswered = false;
  let seen = [];
  if (verdict !== 'ok' && allowGoogle) {
    const g = await googleRescue(query, parsed, timeoutMs);
    googleAnswered = !!g;
    if (g && g.seen) seen = g.seen;
    if (g && g.best) {
      verdict = 'ok';
      chosen = g.best;
    } else if (g && verdict === 'skipped') {
      verdict = 'mismatch';
    }
  }

  // Still no one has vouched — Photon silent or unconvinced, and Google out of quota (or
  // not asked): the third witness, free and paced (see nominatimSearch). Where Photon
  // answered and missed, Nominatim reads the same OSM rows but carries every name a place
  // has: Photon's English-only "lang=en" answer for the Kunsthistorisches Museum did not
  // match its own name, and with Google spent the stop lost its place (2026-12-22).
  // A second spelling when the first found nothing that matched: Nominatim reads "Name,
  // Area, City, Country" literally, and the bare name with the country is where a real
  // place it missed usually turns up (a live Samui build, Dec 22: every full-string ask
  // came back empty; the sweep, asking both, pinned the same places). The caller's queue
  // limit still bounds the wait.
  let nominatimAnswered = false;
  const nameOnly = parsed.parts.length >= 2 ? `${altNames(parsed.parts[0]).find((a) => a !== parsed.parts[0]) || parsed.parts[0]}, ${parsed.parts[parsed.parts.length - 1]}` : null;
  const nomQueries = [query, nameOnly].filter((q, i, all) => q && all.indexOf(q) === i).slice(0, Math.max(1, nominatimVariants));
  for (const nq of nomQueries) {
    if (verdict === 'ok' || googleAnswered || nominatimWaitMs <= 0) break;
    const feats = await nominatimSearch(nq, { maxWaitMs: nominatimWaitMs });
    if (feats !== null) {
      nominatimAnswered = true;
      let nb = null;
      for (const f of feats) {
        const sc = scoreCandidate(f, parsed);
        if (sc && (!nb || byRankThenScore(sc, nb) < 0)) nb = sc;
      }
      // it can only vouch, never convict: Nominatim reads a full "Name, City, Country"
      // far more literally than Photon, so its "nothing" for a real place is common, and
      // a 'none' here would send a real stop to the corrector to be renamed or struck
      // and only with the area itself matched: a "Name, Country" ask finds the namesake
      // anywhere in the country — "Tonsai Bay, Thailand" answered with a resort at Railay,
      // 35 km from the Tonsai Bay on Ko Phi Phi the stop meant (Dec 24). The last witness
      // must be sure of where, or say nothing.
      // nor a business that wears the name: "Cham Islands, Hoi An" came back as the visitors
      // center on the mainland, 16 km from the islands (Dec 27)
      // the bare name searches a whole country, so there the state has to answer too: "Lakes
      // Entrance Foreshore, …, Victoria" was a bus stop on Lakes Entrance Drive in Brisbane
      if (nb && nb.passing && nb.contextOk && nb.contextFull && !nb.trade && sureOf(parsed, nb.name) && (nq === query || nb.regionOk)) {
        verdict = 'ok';
        chosen = {
          name: nb.name, where: nb.where, cc: nb.cc, score: +nb.score.toFixed(2),
          lat: nb.lat, lon: nb.lon, place_id: null, source: 'nominatim',
          osm_type: nb.osm_type || null, osm_id: nb.osm_id || null, contextFull: !!nb.contextFull,
        };
      }
    }
  }

  // nominatimAnswered: 'skipped' here still means "unconvicted", but a witness did look
  const out = { verdict, best: chosen, ...flags, ...(nominatimAnswered ? { nominatimAnswered } : {}),
    ...(verdict !== 'ok' && seen.length ? { seen } : {}) };
  // a half-answer never enters the shared cache, and a test's answer is one: Google was not
  // asked, and the next traveller to want this place must still get to ask
  if (!allowGoogle || isTest()) return out;
  if (verdict === 'skipped') return out; // never cached — it says nothing about the place
  if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value);
  cache.set(query, out);
  return out;
}

// "Krabi International Airport, Krabi, Thailand to Ella, Sri Lanka" is a journey, not a
// place: asked as one it is found nowhere, or at the wrong end of it. The traveller has to
// be where it starts, so a start that is a station, an airport or a pier is the place; a
// start that is a whole town ("Phuket to Ao Nang") is none.
// → undefined: not a journey · null: a journey with no place of its own · string: its start
const HUB_RE = /\b(airport|station|terminal|pier|port|harbou?r|dock)\b/i;
function journeyStart(query, isTravel = false) {
  const m = /^(.+?)\s+to\s+(.+)$/i.exec(String(query || '').trim());
  if (!m || /^(road|gateway|stairway|stairs|path|trail|bridge|train|bus|ferry|boat)$/i.test(m[1].trim())) return undefined;
  const start = m[1].trim();
  const hub = HUB_RE.test(start.split(',')[0]);
  if (!hub && !isTravel) return undefined;
  if (!hub) return null;
  // "X Airport to Khao Lak, Thailand" names its country once, at the end
  const end = m[2].split(',').map((p) => p.trim()).filter(Boolean);
  return start.includes(',') || end.length < 2 ? start : `${start}, ${end[end.length - 1]}`;
}

// verify many queries concurrently (the limiter above paces the actual HTTP)
//
// opts.until (a time): somebody is waiting for the whole list, so a place that has no answer
// by then is 'skipped', marked `late`. Its lookup goes on by itself and fills the cache, for
// whoever asks next.
const LATE = { verdict: 'skipped', best: null, late: true };
async function byThen(asked, until) {
  let timer;
  const late = new Promise((resolve) => { timer = setTimeout(resolve, Math.max(0, until - Date.now()), LATE); });
  const got = await Promise.race([asked, late]);
  clearTimeout(timer);
  if (got === LATE) keepAlive(asked.catch(() => {}));
  return got;
}
async function verifyPlaces(queries, { until = 0, ...opts } = {}) {
  const out = new Map();
  let done = 0;
  await Promise.all(queries.map(async (q) => {
    const asked = verifyPlace(q, opts);
    out.set(q, await (until ? byThen(asked, until) : asked));
    done++;
    if (opts.onProgress) opts.onProgress(done, queries.length);
  }));
  return out;
}

// The same place asked for again, this time near a point: a stop whose pin landed far
// from the rest of its day (lib/place-near.js) may have matched a namesake — "The
// Palace Museum, Beijing" answered with a node by the airport, 30 km from the Forbidden
// City (2026-12-14), because "Beijing" is a 16,000 km² municipality and the name passed.
// Only a candidate that passes the same name + context bar AND sits within `km` of the
// point counts; none → null, and the caller keeps the pin it had (a far place can be the
// right one: the Great Wall is 70 km out). Photon first, biased to the point; Google
// (paid, budgeted) only when Photon gave no close match.
function kmBetween(a, b) {
  const R = 6371, rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad, dLon = (b.lon - a.lon) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
async function findNear(query, point, km, { timeoutMs = 4000, allowGoogle = true } = {}) {
  const parsed = parseQuery(query);
  if (!parsed.alts.length || !point || !Number.isFinite(point.lat) || !Number.isFinite(point.lon)) return null;
  const close = (c) => c && c.passing && c.contextOk && c.lat != null && kmBetween(point, c) <= km;
  const nearFirst = (a, b) => (a.trade ? 1 : 0) - (b.trade ? 1 : 0) || b.score - a.score || kmBetween(point, a) - kmBetween(point, b);
  const pick = (list) => list.filter(close).sort(nearFirst)[0] || null;
  if (Date.now() >= breakerUntil) {
    const name = parsed.parts[0];
    const variants = [...new Set([query, parsed.parts.length >= 2 ? `${name}, ${parsed.parts[1]}` : null, name].filter(Boolean))];
    for (const v of variants) {
      const feats = await photonSearch(v, Math.min(timeoutMs, PHOTON_TIMEOUT_MS), point);
      if (feats === null) break;
      const best = pick(feats.map((f) => scoreCandidate(f, parsed)).filter(Boolean));
      if (best) {
        return { name: best.name, where: best.where, cc: best.cc, lat: best.lat, lon: best.lon,
          place_id: null, osm_type: best.osm_type || null, osm_id: best.osm_id || null };
      }
    }
  }
  // free and bounded to the circle: the namesake elsewhere in the country cannot answer.
  // Asked with the full query and with the bare name, since the box already says where
  for (const v of [...new Set([query, parsed.parts[0]])]) {
    const feats = await nominatimSearch(v, { maxWaitMs: 6000, box: { lat: point.lat, lon: point.lon, km } });
    if (feats === null) break;
    // inside the box the area is the box: the city/country words need not match, the name must
    const best = feats.map((f) => scoreCandidate(f, parsed)).filter(Boolean)
      .filter((c) => c.passing && c.lat != null && kmBetween(point, c) <= km)
      .sort(nearFirst)[0];
    if (best) {
      return { name: best.name, where: best.where, cc: best.cc, lat: best.lat, lon: best.lon,
        place_id: null, osm_type: best.osm_type || null, osm_id: best.osm_id || null, contextFull: true };
    }
  }
  if (!allowGoogle) return null;
  const places = await googleSearch(query, Math.max(timeoutMs, 5000));
  const best = places ? pick(places.map((p) => scoreGooglePlace(p, parsed)).filter(Boolean)) : null;
  return best ? { name: best.name, where: best.where, cc: best.cc, lat: best.lat, lon: best.lon,
    place_id: best.place_id || null, osm_type: null, osm_id: null } : null;
}

// The answers bought before places were filed by name, filed once. Reads the search rows a
// single time per NAME_SCOPE version (a marker row remembers), asks Google nothing, and
// changes no search row. Called from lib/pin-sweep.js, when the database is awake anyway.
let filedKnown = false;
async function fileKnown() {
  if (filedKnown || !process.env.DATABASE_URL) return 0;
  const { pool } = require('./db');
  const { rows: mark } = await pool.query('SELECT 1 FROM api_cache WHERE scope = $1 AND key = $2', [NAME_SCOPE + '.filed', 'all']);
  filedKnown = true;
  if (mark.length) return 0;
  const { rows } = await pool.query(
    `SELECT key, value FROM api_cache WHERE scope = $1 AND jsonb_typeof(value) = 'array'
      AND fetched_at > now() - interval '30 days' ORDER BY fetched_at`, [SEARCH_SCOPE]);
  const byKey = new Map(rows.map((r) => [r.key, r.value]));
  const entries = [];
  for (const { key, value } of rows) {
    if (/ #[a-z]{2}$/.test(key)) continue; // the local-language half of a pair
    const parsed = parseQuery(key);
    if (!parsed.alts.length) continue;
    const { best, good } = pickGoogle(value, parsed);
    const lang = good ? null : localLang(value, parsed);
    const hit = good ? best : lang && pickLocal(value, byKey.get(`${key} #${lang}`), parsed);
    if (hit && hit.place_id) entries.push(...filing(key, hit));
  }
  for (let i = 0; i < entries.length; i += 1000) await cacheFile(NAME_SCOPE, entries.slice(i, i + 1000));
  // no sweep date of its own to outlive: when it is swept, filing again changes nothing
  await pool.query(
    `INSERT INTO api_cache (scope, key, value, fetched_at) VALUES ($1, 'all', 'true', now())
     ON CONFLICT (scope, key) DO UPDATE SET fetched_at = now()`, [NAME_SCOPE + '.filed']);
  console.log(`places: filed ${rows.length} known searches under ${entries.length} names`);
  return entries.length;
}

// Does the map know a town, a region, an island, a mountain by this name? true / false, or
// null when it did not answer. A street, a shop or a statue that carries the name is not a
// destination (lib/real-place.js).
async function onTheMap(name) {
  const rows = await nominatimSearch(name, { kinds: true, maxWaitMs: 4000 });
  return rows ? rows.some((r) => ['place', 'boundary', 'natural', 'leisure', 'tourism', 'waterway'].includes(r.category)) : null;
}

module.exports = { onTheMap, verifyPlace, verifyPlaces, findNear, fileKnown, journeyStart, statsSnapshot, _test: { pickGoogle, parseQuery, seenBy } };
