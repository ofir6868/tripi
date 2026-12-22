// A photo for a stop in the itinerary — only when we know it is a photo of that place.
//
// The rule that shapes everything below: a wrong photo is worse than no photo. The
// itinerary's whole credibility problem is places that look real and aren't, and a card
// showing a stranger's restaurant, or the Wikipedia article a fuzzy search happened to
// rank first, is that same problem wearing a picture. (Measured 2026-08-20 on real stops:
// loose Wikipedia matching paired a Hiroshima food market with the atomic bombing
// article.) So nothing here searches by name. Every source is reached through an
// identity the stop already carries, and a stop with no identity keeps its emoji tile.
//
// Three roads, free ones first (PLAYBOOK §2):
//
//   OSM → Wikidata → Commons   A stop verified against the map carries its OSM element
//     (osm_type/osm_id, migration 25). The element's own `wikidata` tag names the exact
//     entity, and that entity's P18 is its representative image, chosen by people for
//     exactly that job. A `wikimedia_commons` tag naming a File is used the same way.
//     `brand:wikidata` is deliberately not: that is the chain's logo, not this branch.
//     Keyless and free; Commons asks for attribution, which travels with the answer.
//
//   name + place → Wikidata    (added 2026-12-14) Measured that day: of 4,877 stops, 1,625
//     carried only a Google place_id — every one of them waiting on a paid photo with a
//     900-a-month cap — and of the OSM stops, 448 of 814 came back with nothing, mostly
//     landmarks whose element has no `wikidata` tag (Kenroku-en, Torre de Belém, the
//     Arashiyama bamboo grove). This road asks Wikidata for entities *near the stop's own
//     coordinates* whose names agree with the stop's name both ways (the same namesAgree
//     below), and takes the entity's P18 — or, when it has none, the free lead image of its
//     English Wikipedia article. It is not the name search that illustrated a Hiroshima
//     market with the bombing: a match has to be the stop's name AND within a few
//     kilometres of where the stop is, and the name check is two-way. Keyless and free.
//
//   Google                     A stop picked in the place picker carries a Google
//     place_id. Its photo is the paid road — lib/place-photos.js, budgeted on the same
//     meter as the recommendation cards (lib/google-skus.js), and cached per place so a
//     place the recs already bought costs nothing here.
//
// Every answer, including "nothing", is cached per place identity for 30 days, so a trip
// viewed a hundred times asks once.
const { cacheGet, cacheSet, once } = require('./api-budget');
const { googlePhoto } = require('./place-photos');

// ---- is this element really the stop? ----
// An OSM id on a stop means the verifier accepted the match, and the verifier is
// deliberately lenient: it asks "does a place by roughly this name exist here", which is
// the right question for a pin. A photo asks more. Measured 2026-09-16 on 71 stops of four
// real trips that had a photo: the chain was faithful every time, but the element was not
// always the stop — "traditional dinner" stored as Haneda Airport, a snooker game stored as
// the city of Hanoi, "The National Museum of Modern Art" matched to the one in Saitama,
// "Osaka Bay" to a Grand Prince hotel. On a pin those pass unseen; as a picture they are the
// first thing on the card. Three checks close that, before any picture is fetched:

// 1. A settlement is where a stop is, never what it is. Villages, quarters and islands stay:
//    those are real destinations ("Cat Cat Village", "Alfama").
const SETTLEMENT = new Set(['city', 'town', 'municipality', 'county', 'state', 'region', 'province', 'country', 'borough', 'suburb']);
// 2. Nobody's stop is the airport or the station — a travel leg is excluded upstream, so an
//    element like that on a stop is a placeholder the model reached for.
function wrongKind(tags) {
  if (tags.boundary === 'administrative' || SETTLEMENT.has(tags.place)) return 'settlement';
  if (tags.aeroway || tags.public_transport || ['station', 'halt'].includes(tags.railway)
    || ['bus_station', 'ferry_terminal'].includes(tags.amenity)) return 'transport';
  return null;
}

// 3. The names agree, both ways. Forward: the words that identify the stop's place are in
//    one of the element's names. Backward: that name adds no words of its own — "Saitama",
//    "Grand Prince Hotel", "Zoo" — which is what a neighbouring or same-type place looks like.
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/['’ʼ-]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
// the same type word in the languages a place's own name comes in, read as one: the model
// writes "Jardin des Tuileries" or "Arco da Rua Augusta" where Wikidata's English name is
// "Tuileries Garden" and "Rua Augusta Arch" (2026-12-14: the garden lost to the metro
// station named after it, the arch to a stock tram)
const SAME = {
  garden: 'jardin jardins jardim jardins giardino giardini garten jardines tuin',
  park: 'parque parco parc',
  arch: 'arco arc bogen',
  gate: 'porta puerta porte tor',
  museum: 'museo musee museu',
  palace: 'palacio palazzo palais palast palau',
  church: 'iglesia chiesa eglise igreja kirche',
  cathedral: 'catedral cattedrale cathedrale dom duomo',
  basilica: 'basilique basilika',
  square: 'plaza piazza place praca platz plac',
  bridge: 'ponte pont puente brucke',
  tower: 'torre tour turm',
  castle: 'castelo castillo castello chateau schloss',
  market: 'mercado mercato marche markt',
  fountain: 'fontana fuente fontaine fonte brunnen',
  monastery: 'mosteiro monastero monasterio monastere kloster',
  street: 'rua rue calle via strasse',
};
const CANON = new Map(Object.entries(SAME).flatMap(([en, all]) => all.split(' ').map((w) => [w, en])));
const toks = (s) => norm(s).split(' ').filter(Boolean).map((t) => CANON.get(t) || t);
// joining words and honorifics that vary between languages without changing the place
const FILLER = new Set(['the', 'of', 'and', 'at', 'in', 'on', 'de', 'di', 'da', 'do', 'du', 'des', 'del', 'della', 'degli', 'la', 'le', 'il', 'el', 'saint', 'san', 'santa', 'sankt', 'st']);
// type words: they cannot identify a place on their own, so the forward check does not
// lean on them — but the backward check still counts them, since "Ueno Zoo" is not "Ueno Park"
const TYPE = new Set(['temple', 'shrine', 'museum', 'market', 'markets', 'park', 'garden', 'gardens', 'tower', 'hall',
  'palace', 'bridge', 'castle', 'center', 'centre', 'national', 'old', 'town', 'street', 'square', 'beach', 'bay',
  'island', 'lake', 'river', 'church', 'cathedral', 'district', 'area', 'quarter', 'village', 'city', 'plaza', 'road',
  'arch', 'gate', 'fountain', 'monastery', 'basilica']);

// `strict` (the name + place road): every identifying word must be found. The lenient
// form lets one long word carry the match, which is fine for an element the verifier
// already pinned to the stop, but a search by name would let a statue called "Mozart"
// stand in for Café Mozart.
function namesAgree(placeQuery, names, { strict = false } = {}) {
  const parts = String(placeQuery || '').split(',').map((p) => p.trim()).filter(Boolean);
  if (!parts.length || !names.length) return false;
  const context = new Set(parts.slice(1).flatMap(toks));
  const nameTokens = toks(parts[0]).filter((t) => !FILLER.has(t) && !context.has(t));
  if (!nameTokens.length) return false;
  const queryJoined = toks(parts.join(' ')).join('');
  const queryTokens = new Set(toks(parts.join(' ')));
  const distinct = nameTokens.filter((t) => !TYPE.has(t));

  return names.some((name) => {
    const ts = toks(name);
    const joined = ts.join('');
    const found = (t) => ts.includes(t) || (t.length >= 3 && joined.includes(t)) || ts.some((x) => x.length >= 4 && t.includes(x));
    const forward = distinct.length
      ? distinct.every(found) || (!strict && distinct.some((t) => t.length >= 5 && found(t)))
      : nameTokens.every(found);
    if (!forward) return false;
    const extra = ts.filter((t) => t.length > 2 && !FILLER.has(t) && !queryTokens.has(t) && !queryJoined.includes(t));
    return extra.length === 0;
  });
}

// v1 answered without the checks above; v2 had no name+place road and asked Commons for a
// 320px thumb, which is off its standard width ladder and was stretched across a full-width
// card. Neither is served again.
// v3 let a station named after a place picture the place, and read "Jardin" and "Garden" as two names.
const SCOPE = 'stop_photo.v4';
// Wikimedia and OSM are someone else's servers, and this file is now asked from two
// directions at once: the itinerary's own stops (routes/photos.js, which paced itself at
// four) and every recommendation card (routes/ai.js), where a six-day block of free-day
// picks can ask for eighteen places in one breath. So the pacing lives here instead of in
// one caller: four lookups in flight across the whole process, cache hits never queueing.
const CONCURRENCY = 4;
let running = 0;
const waiting = [];
function paced(fn) {
  if (running < CONCURRENCY) {
    running++;
    return fn().finally(release);
  }
  return new Promise((resolve, reject) => {
    waiting.push(() => fn().then(resolve, reject).finally(release));
  });
}
function release() {
  const next = waiting.shift();
  if (next) next();
  else running--;
}
const UA = { 'User-Agent': 'TRIPMAKER/1.0 (https://tripmaker.co.il; stop photos)', Accept: 'application/json' };
// Commons serves a fixed ladder of thumbnail widths (…250, 330, 500, 960, 1280…); a width
// off the ladder is rendered on demand, slower and rate-limited. 330 is the tile's size (a
// 64px stamp on a 3x screen); `large`, 960, is what a full-width card and the sheet show.
const THUMB = 330;
const LARGE = 960;
const OSM_KIND = { n: 'node', w: 'way', r: 'relation', node: 'node', way: 'way', relation: 'relation' };

// { ok, data } — a failed request is never an answer about the place (never cached)
async function getJson(url, timeoutMs = 6000) {
  try {
    const res = await fetch(url, { headers: UA, signal: AbortSignal.timeout(timeoutMs) });
    if (!res.ok) return { ok: false, status: res.status };
    const data = await res.json();
    // a busy search answers 200 with an error inside: that is not "no such photo" either
    const code = data && data.error && String(data.error.code || '');
    if (code && /busy|ratelimit|maxlag|readonly|internal|backend/i.test(code)) {
      console.warn(`stop photos: ${new URL(url).hostname} said ${code}`);
      return { ok: false, status: code };
    }
    return { ok: true, data };
  } catch (err) {
    return { ok: false, status: err.name === 'TimeoutError' ? 'timeout' : 'network' };
  }
}

const stripHtml = (s) => String(s || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

// File name → a thumbnail URL and the attribution Commons asks for. null = no such file
// (or not a picture); { error } = Commons did not answer, which says nothing.
async function commonsFile(fileName) {
  const title = `File:${String(fileName).replace(/^File:/i, '').trim()}`;
  const r = await getJson('https://commons.wikimedia.org/w/api.php?action=query&format=json&formatversion=2'
    + `&prop=imageinfo&iiprop=url|mime|size|extmetadata&iiurlwidth=${THUMB}&titles=${encodeURIComponent(title)}`);
  if (!r.ok) return { error: r.status };
  const page = r.data && r.data.query && r.data.query.pages && r.data.query.pages[0];
  const info = page && !page.missing && page.imageinfo && page.imageinfo[0];
  if (!info || !/^image\/(jpeg|png|webp)$/.test(info.mime || '')) return null;
  const meta = info.extmetadata || {};
  const artist = stripHtml(meta.Artist && meta.Artist.value).slice(0, 80);
  const license = stripHtml(meta.LicenseShortName && meta.LicenseShortName.value);
  const url = info.thumburl || info.url;
  return {
    url,
    // the sheet shows it wide: Commons serves a fixed ladder of thumbnail widths, 960 is
    // on it, and a file smaller than that has no such thumb — the page falls back to `url`
    large: /\/\d+px-/.test(url) && (info.width || 0) > LARGE ? url.replace(/\/\d+px-/, `/${LARGE}px-`) : (info.width || 0) > THUMB ? info.url : url,
    credit: ['Wikimedia Commons', artist, license].filter(Boolean).join(' · '),
    link: info.descriptionurl || null,
    // how wide the file really is: the page spreads only a picture that can take it
    // across a full card, and keeps a smaller one as the tile it was
    w: info.width || null,
    source: 'commons',
  };
}

// The element's tags: the two that can name a picture, the names it goes by, and whether
// it is the kind of thing a stop can be. { error } when OSM is quiet.
async function osmElement(osmType, osmId) {
  const type = OSM_KIND[String(osmType || '').toLowerCase()];
  if (!type || !/^\d+$/.test(String(osmId))) return null;
  const r = await getJson(`https://api.openstreetmap.org/api/0.6/${type}/${osmId}.json`);
  if (!r.ok) return { error: r.status };
  const el = r.data && Array.isArray(r.data.elements) ? r.data.elements[0] : null;
  const tags = (el && el.tags) || {};
  const names = ['name', 'name:en', 'int_name', 'alt_name', 'official_name', 'official_name:en', 'old_name']
    .flatMap((k) => String(tags[k] || '').split(';')).map((s) => s.trim()).filter(Boolean);
  return {
    wikidata: /^Q\d+$/.test(tags.wikidata || '') ? tags.wikidata : null,
    commons: tags.wikimedia_commons || null,
    names,
    wrongKind: wrongKind(tags),
  };
}

// One entity's parts this file uses: its P18 file, its English names, its English
// Wikipedia title and its coordinates
function entityParts(e) {
  const claim = (pid) => {
    const all = (e.claims && e.claims[pid]) || [];
    // a preferred-rank value first, if the entity marks one
    const best = all.find((c) => c.rank === 'preferred') || all.find((c) => c.rank !== 'deprecated');
    return best && best.mainsnak && best.mainsnak.datavalue ? best.mainsnak.datavalue.value : null;
  };
  const p18 = claim('P18');
  const p625 = claim('P625');
  const kinds = ((e.claims && e.claims.P31) || []).map((c) => c.mainsnak && c.mainsnak.datavalue && c.mainsnak.datavalue.value && c.mainsnak.datavalue.value.id).filter(Boolean);
  return {
    file: typeof p18 === 'string' ? p18 : null,
    names: [e.labels && e.labels.en && e.labels.en.value, ...((e.aliases && e.aliases.en) || []).map((a) => a.value)].filter(Boolean),
    enwiki: (e.sitelinks && e.sitelinks.enwiki && e.sitelinks.enwiki.title) || null,
    coord: p625 && typeof p625.latitude === 'number' ? { lat: p625.latitude, lon: p625.longitude } : null,
    kinds,
    desc: (e.descriptions && e.descriptions.en && e.descriptions.en.value) || '',
  };
}

async function wikidataEntities(ids) {
  return getJson('https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=claims|labels|aliases|sitelinks|descriptions'
    + `&languages=en&sitefilter=enwiki&ids=${ids.map(encodeURIComponent).join('|')}`);
}

// Wikidata entity → its P18 image file name (or null), its English label and aliases, and
// its English Wikipedia title, in one request
async function wikidataEntity(qid) {
  const r = await wikidataEntities([qid]);
  if (!r.ok) return { error: r.status };
  const e = r.data && r.data.entities && r.data.entities[qid];
  if (!e || e.missing !== undefined) return { file: null, names: [] };
  return entityParts(e);
}

// An English Wikipedia article → its lead image's file name, only a free one (PageImages'
// default `pilicense=free`). A file that lives on Wikipedia rather than Commons (a fair-use
// poster) then answers "missing" in commonsFile and is dropped there.
async function wikipediaLeadFile(title) {
  if (!title) return null;
  const r = await getJson('https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2'
    + `&prop=pageimages&piprop=name&titles=${encodeURIComponent(title)}`);
  if (!r.ok) return { error: r.status };
  const page = r.data && r.data.query && r.data.query.pages && r.data.query.pages[0];
  return (page && page.pageimage) || null;
}

// P18, then the article's lead image — the file an entity is best pictured by
async function entityPhoto(parts) {
  if (parts.file) {
    const f = await commonsFile(parts.file);
    if (f) return f; // an error or a missing/non-image file: try the article
  }
  const lead = await wikipediaLeadFile(parts.enwiki);
  if (!lead || lead.error) return lead;
  return commonsFile(lead);
}

// ---- the third road: the stop's name, where the stop is ----
const NEAR_KM = 3;
// kinds of entity that are never what a stop pictures, whatever their name: a person, a
// list or disambiguation page, a family name — and an airport or a station, which the
// travel legs already cover (same reason as wrongKind above)
const NEVER_KIND = new Set(['Q5', 'Q13406463', 'Q4167410', 'Q101352', 'Q1248784', 'Q644371', 'Q55488', 'Q719456']);
// A station, a stop or a car park named after the place beside it: "Tuileries", the metro
// station 190 m from the garden, agreed by name with "Jardin des Tuileries" and gave the
// garden a photo of a platform (2026-12-14). Wikidata's own kind first, then its English
// description ("Paris Métro station", "bus stop in …", "parking garage"). A stop that is
// itself transport (its own name says station or terminal) may still be pictured by one.
const TRANSIT_KIND = new Set(['Q928830', 'Q953806', 'Q2175765', 'Q6501349', 'Q13218805', 'Q55491', 'Q1793804', 'Q22808404', 'Q4663385', 'Q12819564', 'Q18543139', 'Q55488', 'Q719456', 'Q1248784', 'Q644371']);
const TRANSIT_DESC = /\b(station|stop|halt|terminal|platform|interchange|parking|car park|garage|airport|subway|metro line|railway line|tram line|bus line)\b/i;
const TRANSIT_STOP = /station|terminal|airport|bus stop|tram stop|parking|תחנ|טרמינל|נמל התעופה|שדה התעופה|חניון/i;
const isTransitStop = (...names) => names.some((n) => TRANSIT_STOP.test(String(n || '')));
function transitEntity(parts) {
  return parts.kinds.some((k) => TRANSIT_KIND.has(k)) || TRANSIT_DESC.test(parts.desc || '');
}
function km(a, b) {
  const r = Math.PI / 180;
  const h = Math.sin((b.lat - a.lat) * r / 2) ** 2
    + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lon - a.lon) * r / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}
// the words of the stop's own name, stripped of anything CirrusSearch reads as syntax
const searchText = (placeQuery) => String(String(placeQuery || '').split(',')[0] || '')
  .normalize('NFC').replace(/[^\p{L}\p{N}\s'’]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);

// stop name + its coordinates → { url, credit, link, source } | null | { error }
async function nearbyPhoto(placeQuery, lat, lon, radiusKm = NEAR_KM, title = null) {
  const transit = isTransitStop(placeQuery, title);
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || (lat === 0 && lon === 0)) return null;
  const q = searchText(placeQuery);
  if (q.length < 3) return null;
  const s = await getJson('https://www.wikidata.org/w/api.php?action=query&format=json&formatversion=2&list=search&srlimit=6&srprop='
    + `&srsearch=${encodeURIComponent(`${q} nearcoord:${radiusKm}km,${lat.toFixed(5)},${lon.toFixed(5)}`)}`);
  if (!s.ok) return { error: s.status };
  const ids = ((s.data && s.data.query && s.data.query.search) || []).map((r) => r.title).filter((t) => /^Q\d+$/.test(t));
  if (!ids.length) return null;
  const e = await wikidataEntities(ids);
  if (!e.ok) return { error: e.status };
  const here = { lat, lon };
  // in the search's own order (its relevance): the first that is near, the right kind and
  // agrees by name both ways — and has a picture
  for (const id of ids) {
    const ent = e.data && e.data.entities && e.data.entities[id];
    if (!ent || ent.missing !== undefined) continue;
    const parts = entityParts(ent);
    if (parts.kinds.some((k) => NEVER_KIND.has(k))) continue;
    if (!transit && transitEntity(parts)) continue;
    if (parts.coord && km(here, parts.coord) > radiusKm) continue;
    if (!namesAgree(placeQuery, parts.names, { strict: true })) continue;
    if (!parts.file && !parts.enwiki) continue;
    const photo = await entityPhoto(parts);
    if (photo) return photo; // a picture, or a source that did not answer (not a verdict)
  }
  return null;
}

// ---- the fourth road: what stands at the pin (added 2026-12-14) ----
// The name road above asks Wikidata in English, and a stop's English name is often the
// model's own translation: "Basilica of Saint Mary Major" for what Wikidata calls Santa
// Maria Maggiore, so the search found nothing and the card fell to a generic dinner photo,
// while the stop sheet's loose Commons search showed the basilica (Ofir, 2026-12-14). This
// road starts from the other end: the Wikipedia articles a few hundred metres from the pin,
// nearest first, and takes the first whose Wikidata names agree with the stop — in English
// (the same two-way check, lenient: the place is already pinned here) or in Hebrew, where
// the stop's own title is usually exactly the Hebrew label. Distance does the work a name
// search can't: nothing 300 m away is a different "Santa Maria Maggiore".
const GEO_M = 300;
const heToks = (s) => String(s || '').normalize('NFC').replace(/[֑-ׇ]/g, '')
  .replace(/["'״׳`’-]/g, '').replace(/[^א-ת0-9]+/g, ' ').trim().split(' ').filter(Boolean);
// joining words a Hebrew title adds around a name ("ביקור ב…", "סיור ב…")
const HE_FILLER = new Set(['של', 'את', 'עם', 'על', 'ביקור', 'סיור', 'ב', 'ה', 'ו']);
function heAgree(title, names) {
  const want = heToks(String(title || '').split(/[,–—(]/)[0]).filter((t) => !HE_FILLER.has(t));
  if (!want.length || !names.length) return false;
  const want2 = want.map((t) => t.replace(/^[בהו](?=.{3,})/, ''));
  return names.some((n) => {
    const ts = heToks(n);
    if (!ts.length) return false;
    const bare = ts.map((t) => t.replace(/^[בהו](?=.{3,})/, ''));
    const hit = (t, i) => ts.includes(t) || bare.includes(want2[i]);
    if (!want.every(hit)) return false;
    // the label adds nothing of its own beyond a short joining word ("די")
    return bare.every((t) => t.length <= 2 || want2.includes(t) || want.includes(t));
  });
}
// The pin road's second Hebrew test: the label stands whole inside the stop's title, as in
// "הפוגה בגני הטווילרי" for "גני הטווילרי" — the title adds what the traveller does there.
// Only next to the pin (300 m) and only for a label with a word of its own, not "גן" or
// "כיכר" alone, which would match any garden or square in the title.
const HE_GENERIC = new Set(['גן', 'גני', 'גנים', 'כיכר', 'רחוב', 'שדרות', 'פארק', 'שוק', 'מוזיאון', 'כנסיית', 'כנסייה', 'כנסיה',
  'ארמון', 'מגדל', 'גשר', 'חוף', 'נמל', 'שער', 'קשת', 'מקדש', 'טירת', 'טירה', 'העיר', 'עיר', 'העתיקה', 'עתיקה', 'הר', 'אגם', 'נהר', 'אי']);
function heInside(title, names) {
  const bare = (t) => t.replace(/^[בהו](?=.{3,})/, '');
  const have = new Set(heToks(title).flatMap((t) => [t, bare(t)]));
  return names.some((n) => {
    const ts = heToks(n).filter((t) => !HE_FILLER.has(t));
    // two words at least: one word inside a title is a district or a neighbour
    // ("ארוחת צהריים בטרסטוורה" is lunch, not Trastevere)
    if (ts.length < 2) return false;
    if (!ts.some((t) => t.length >= 3 && !HE_GENERIC.has(t) && !HE_GENERIC.has(bare(t)))) return false;
    return ts.every((t) => have.has(t) || have.has(bare(t)));
  });
}
async function geoPhoto(placeQuery, title, lat, lon) {
  const transit = isTransitStop(placeQuery, title);
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || (lat === 0 && lon === 0)) return null;
  const g = await getJson('https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&list=geosearch'
    + `&gscoord=${lat.toFixed(5)}|${lon.toFixed(5)}&gsradius=${GEO_M}&gslimit=20&gsprop=`);
  if (!g.ok) return { error: g.status };
  const near = ((g.data && g.data.query && g.data.query.geosearch) || []).slice().sort((a, b) => a.dist - b.dist);
  if (!near.length) return null;
  const p = await getJson('https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&prop=pageprops&ppprop=wikibase_item'
    + `&pageids=${near.map((r) => r.pageid).join('|')}`);
  if (!p.ok) return { error: p.status };
  const qOf = new Map(((p.data && p.data.query && p.data.query.pages) || []).map((pg) => [pg.pageid, pg.pageprops && pg.pageprops.wikibase_item]));
  const ids = near.map((r) => qOf.get(r.pageid)).filter((q) => /^Q\d+$/.test(q || ''));
  if (!ids.length) return null;
  const e = await getJson('https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=claims|labels|aliases|sitelinks|descriptions'
    + `&languages=en|he&sitefilter=enwiki&ids=${[...new Set(ids)].join('|')}`);
  if (!e.ok) return { error: e.status };
  for (const id of ids) {
    const ent = e.data && e.data.entities && e.data.entities[id];
    if (!ent || ent.missing !== undefined) continue;
    const parts = entityParts(ent);
    if (parts.kinds.some((k) => NEVER_KIND.has(k))) continue;
    if (!transit && transitEntity(parts)) continue;
    const he = [ent.labels && ent.labels.he && ent.labels.he.value, ...((ent.aliases && ent.aliases.he) || []).map((a) => a.value)].filter(Boolean);
    if (!(namesAgree(placeQuery, parts.names) || heAgree(title, he) || heInside(title, he))) continue;
    if (!parts.file && !parts.enwiki) continue;
    const photo = await entityPhoto(parts);
    if (photo) return photo;
  }
  return null;
}

// Where a landmark stands, by Wikidata, for a build whose geocoder did not know it (Noto's
// cathedral and Taormina's theatre came out of a Sicily build with no pin, 2026-12-22): the
// item near `center` that carries the stop's own name, both ways. → { lat, lon } | null
async function pinNear(placeQuery, center, radiusKm) {
  const q = searchText(placeQuery);
  if (q.length < 4 || !center || !Number.isFinite(center.lat) || !Number.isFinite(center.lon)) return null;
  const s = await getJson('https://www.wikidata.org/w/api.php?action=query&format=json&formatversion=2&list=search&srlimit=6&srprop='
    + `&srsearch=${encodeURIComponent(`${q} nearcoord:${Math.round(radiusKm)}km,${center.lat.toFixed(4)},${center.lon.toFixed(4)}`)}`, 3500);
  const ids = s.ok ? ((s.data.query && s.data.query.search) || []).map((r) => r.title).filter((t) => /^Q\d+$/.test(t)) : [];
  if (!ids.length) return null;
  const e = await wikidataEntities(ids);
  if (!e.ok) return null;
  for (const id of ids) {
    const ent = e.data && e.data.entities && e.data.entities[id];
    if (!ent || ent.missing !== undefined) continue;
    const parts = entityParts(ent);
    if (!parts.coord || km(center, parts.coord) > radiusKm) continue;
    if (parts.kinds.some((k) => NEVER_KIND.has(k)) || transitEntity(parts)) continue;
    if (namesAgree(placeQuery, parts.names, { strict: true })) return { lat: parts.coord.lat, lon: parts.coord.lon };
  }
  return null;
}

// ---- the fifth road: a photo taken there, named after it (added 2026-12-22) ----
// Palazzo Nicolaci in Noto and the Benedictine monastery in Catania have no Wikidata photo,
// so their cards wore another town "להמחשה" — while the stop sheet, which searches Commons
// by name, showed the place itself. Same source here, held to two rules the sheet's search
// doesn't have: the photo was taken within COMMONS_KM of the pin, and its file name carries
// every identifying word of the stop's.
const COMMONS_KM = 1;
// one search at a time: a trip opened for the first time asks for a dozen, and the search
// that got them all at once came back empty for a palace it has five photos of
let commonsLine = Promise.resolve();
const inLine = (fn) => { const p = commonsLine.then(fn, fn); commonsLine = p.catch(() => {}); return p; };
const NOT_THE_PLACE = /\.(svg|gif|tiff?)$|\b(map|plan|plaque|targa|sign|logo|stamp|coat of arms|stemma|drawing|menu|poster|inscription)\b/i;
async function commonsNear(placeQuery, title, lat, lon) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || (lat === 0 && lon === 0)) return null;
  const q = searchText(placeQuery);
  const context = new Set(String(placeQuery || '').split(',').slice(1).flatMap(toks));
  const want = toks(q).filter((t) => !FILLER.has(t) && !context.has(t));
  // a type word alone ("Cathedral", "Old Market") names nothing
  if (!want.some((t) => !TYPE.has(t) && t.length >= 4)) return null;
  const r = await inLine(() => getJson('https://commons.wikimedia.org/w/api.php?action=query&format=json&formatversion=2&generator=search&gsrnamespace=6&gsrlimit=15'
    + `&gsrsearch=${encodeURIComponent(`filetype:bitmap ${q} nearcoord:${COMMONS_KM}km,${lat.toFixed(5)},${lon.toFixed(5)}`)}`
    + '&prop=imageinfo&iiprop=mime|size'));
  if (!r.ok) return { error: r.status };
  if (r.data && r.data.error) return { error: r.data.error.code || 'error' };
  const pages = ((r.data && r.data.query && r.data.query.pages) || []).slice().sort((a, b) => (a.index || 0) - (b.index || 0));
  for (const p of pages) {
    const info = p.imageinfo && p.imageinfo[0];
    const name = String(p.title || '').replace(/^File:/i, '');
    if (!info || !/^image\/(jpeg|png|webp)$/.test(info.mime || '') || NOT_THE_PLACE.test(name.replace(/_/g, ' '))) continue;
    const ratio = (info.width || 0) / (info.height || 1);
    if ((info.width || 0) < 900 || ratio < 1.1 || ratio > 2.6) continue;
    const have = toks(name.replace(/\.[a-z]+$/i, ''));
    const joined = have.join('');
    if (!want.every((t) => have.includes(t) || (t.length >= 5 && joined.includes(t)))) continue;
    const f = await commonsFile(name);
    if (f) return f;
  }
  return null;
}

// The town a stop stands in, as itself: Wikidata's own photo of it, else its article's lead.
// For a stop with no photo of its own: Noto on a Noto card is "להמחשה", Taormina is a lie.
async function townPhoto(town, lat, lon) {
  if (!town || !Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  const key = `town.2|${norm(town)}|${lat.toFixed(1)},${lon.toFixed(1)}`;
  const hit = await cacheGet(SCOPE, key);
  if (hit.hit) return hit.value;
  return once(SCOPE + key, () => paced(async () => {
    const t = await require('./town-names').findTown(town, lat, lon);
    if (t === false) return null;
    let out = null;
    if (t && t.id) {
      const parts = await wikidataEntity(t.id);
      if (parts.error) return null;
      if (parts.file && NOT_A_COVER.test(parts.file)) parts.file = null;
      const f = await entityPhoto(parts);
      if (f && f.error) return null;
      if (f && (f.w || 0) >= 600) out = f;
    }
    await cacheSet(SCOPE, key, out);
    return out;
  }));
}

// ---- a stop with no pin at all: its Hebrew name, in the trip's area (added 2026-12-14) ----
// Some stops reach the page with no place found for them (the map search was down, the
// budget for Google spent): "הקטקומבות של סן קליסטו" on day 8 of a Rome trip. They used to
// get the city's photo "להמחשה" — Trevi on the catacombs. Their Hebrew title is often a
// Wikidata Hebrew label, so Wikidata is asked by that name, and an answer counts only when
// the entity stands within AREA_KM of the trip's other stops and its Hebrew name agrees both
// ways (heAgree). → photo | null | { error }. Cached per title and area.
const AREA_KM = 40;
async function namePhoto(title, center, placeQuery) {
  const transit = isTransitStop(placeQuery, title);
  if (!center || !Number.isFinite(center.lat) || !Number.isFinite(center.lon)) return null;
  // the English name the model wrote ("Circus Maximus, Rome"), searched in the trip's area
  // with the same strict name check as a pinned stop
  if (searchText(placeQuery).length >= 3) {
    const k = `area|${searchText(placeQuery).toLowerCase()}|${center.lat.toFixed(1)},${center.lon.toFixed(1)}`;
    const hit = await cacheGet(SCOPE, k);
    let byArea = hit.hit ? hit.value : await once(SCOPE + k, () => paced(() => nearbyPhoto(placeQuery, center.lat, center.lon, AREA_KM, title)));
    if (!hit.hit && !(byArea && byArea.error)) await cacheSet(SCOPE, k, byArea || null);
    if (byArea && byArea.url) return byArea;
  }
  const q = String(title || '').split(/[,–—(]/)[0].trim();
  if (heToks(q).length < 1 || q.length < 4) return null;
  const key = `hename|${heToks(q).join(' ')}|${center.lat.toFixed(1)},${center.lon.toFixed(1)}`;
  const hit = await cacheGet(SCOPE, key);
  if (hit.hit) return hit.value;
  return once(SCOPE + key, () => paced(async () => {
    const s = await getJson('https://www.wikidata.org/w/api.php?action=wbsearchentities&format=json&language=he&uselang=he&type=item&limit=7'
      + `&search=${encodeURIComponent(q)}`);
    if (!s.ok) return { error: s.status };
    const ids = ((s.data && s.data.search) || []).map((r) => r.id).filter((x) => /^Q\d+$/.test(x));
    let out = null;
    if (ids.length) {
      const e = await getJson('https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=claims|labels|aliases|sitelinks|descriptions'
        + `&languages=en|he&sitefilter=enwiki&ids=${ids.join('|')}`);
      if (!e.ok) return { error: e.status };
      for (const id of ids) {
        const ent = e.data && e.data.entities && e.data.entities[id];
        if (!ent || ent.missing !== undefined) continue;
        const parts = entityParts(ent);
        if (parts.kinds.some((k) => NEVER_KIND.has(k))) continue;
        if (!transit && transitEntity(parts)) continue;
        if (!parts.coord || km(center, parts.coord) > AREA_KM) continue;
        const he = [ent.labels && ent.labels.he && ent.labels.he.value, ...((ent.aliases && ent.aliases.he) || []).map((a) => a.value)].filter(Boolean);
        if (!heAgree(q, he)) continue;
        if (!parts.file && !parts.enwiki) continue;
        const photo = await entityPhoto(parts);
        if (photo && photo.error) return photo;
        if (photo) { out = photo; break; }
      }
    }
    await cacheSet(SCOPE, key, out);
    return out;
  }));
}

// OSM element + the stop's own place_query → { url, credit, link, source } | null | { error }
async function freePhoto(osmType, osmId, placeQuery) {
  const el = await osmElement(osmType, osmId);
  if (!el || el.error) return el;
  if (el.wrongKind) return null;
  let names = el.names;
  let entity = null;
  if (el.wikidata) {
    const w = await wikidataEntity(el.wikidata);
    if (w.error) return w;
    names = names.concat(w.names);
    entity = w;
  }
  // checked before any picture is fetched: a mismatched element costs one or two lookups
  if (!namesAgree(placeQuery, names)) return null;
  if (el.commons && /^File:/i.test(el.commons)) {
    const f = await commonsFile(el.commons);
    if (f) return f; // a Category: tag or a missing file falls through to Wikidata
  }
  return entity && (entity.file || entity.enwiki) ? entityPhoto(entity) : null;
}

// One stop → its photo or null. Never throws; a source that could not be reached is not
// remembered, so the next look asks again.
// `spend`: false asks only for what is free or already paid for — the OSM road in full,
// and Google's answer only when it is already in the cache. The backfill in
// routes/day-recs.js uses it; a photo nobody is waiting for must not buy anything.
async function stopPhoto({ osmType = null, osmId = null, googlePlaceId = null, placeQuery = null, title = null, lat = null, lon = null, spend = true } = {}) {
  lat = lat == null ? NaN : Number(lat);
  lon = lon == null ? NaN : Number(lon);
  const located = Number.isFinite(lat) && Number.isFinite(lon);
  // the verdict depends on the stop's own place_query as much as on the element, so both
  // are the key: two stops pinned to one element under different names are two questions
  const key = osmId
    ? `osm:${OSM_KIND[String(osmType || '').toLowerCase()] || osmType}/${osmId}|${norm(placeQuery)}`
    : googlePlaceId ? `g:${googlePlaceId}`
      // a stop with neither id is asked by its name where it stands — to ~10m, so a pin
      // nudged across the street is the same question
      : (located && norm(placeQuery) ? `geo:${lat.toFixed(4)},${lon.toFixed(4)}|${norm(placeQuery)}` : null);
  if (!key) return null;
  // the pin road, asked once per stop and remembered on its own key: it also answers a
  // stop whose "nothing" was written before this road existed
  const geoKey = `geo|${key}|${heToks(title).join(' ')}`;
  const byPin = async () => {
    if (!located || !(placeQuery || title)) return null;
    const known = await cacheGet(SCOPE, geoKey);
    if (known.hit) return known.value;
    const r = await geoPhoto(placeQuery, title, lat, lon).catch(() => ({ error: 'exception' }));
    if (r && r.error) return r;
    await cacheSet(SCOPE, geoKey, r || null);
    return r || null;
  };
  // the photo taken there, the same way: on its own key, so an older "nothing" still asks
  const byCommons = async () => {
    if (!located || !placeQuery) return null;
    const k = `commons.2|${key}`;
    const known = await cacheGet(SCOPE, k);
    if (known.hit) return known.value;
    const r = await commonsNear(placeQuery, title, lat, lon).catch(() => ({ error: 'exception' }));
    if (r && r.error) return r;
    await cacheSet(SCOPE, k, r || null);
    return r || null;
  };
  const hit = await cacheGet(SCOPE, key);
  if (hit.hit && hit.value) return hit.value;
  if (hit.hit) {
    if (!located) return null;
    return once(SCOPE + geoKey, () => paced(async () => {
      const r = await byPin();
      if (r && !r.error) return r;
      const c = await byCommons();
      return c && !c.error ? c : null;
    }));
  }

  return once(SCOPE + key, () => paced(async () => {
    const again = await cacheGet(SCOPE, key);
    if (again.hit) return again.value;
    const keep = async (out) => { await cacheSet(SCOPE, key, out); return out; };

    let unreachable = false;
    if (osmId && placeQuery) {
      const free = await freePhoto(osmType, osmId, placeQuery).catch(() => ({ error: 'exception' }));
      if (free && !free.error) return keep(free);
      if (free && free.error) unreachable = true;
    }
    // the stop's own name where the stop is — free, so it goes before Google's paid road,
    // and it is what pictures a landmark whose element carries no wikidata tag
    // Its "nothing here" is remembered on its own, so a stop that is waiting on Google (a
    // spent month is never written down) does not ask Wikidata again on every page load.
    if (located && placeQuery) {
      const nearKey = `near|${key}`;
      const known = await cacheGet(SCOPE, nearKey);
      if (!(known.hit && !known.value)) {
        const near = await nearbyPhoto(placeQuery, lat, lon, NEAR_KM, title).catch(() => ({ error: 'exception' }));
        if (near && !near.error) return keep(near);
        if (near && near.error) unreachable = true;
        else await cacheSet(SCOPE, nearKey, null);
      }
    }
    const pin = await byPin();
    if (pin && !pin.error) return keep(pin);
    if (pin && pin.error) unreachable = true;
    const there = await byCommons();
    if (there && !there.error) return keep(there);
    if (there && there.error) unreachable = true;
    // Google's road only for a stop with no OSM element: its place_id came from the picker
    // (the traveller chose it) or from a Google match that already passed the verifier's
    // name check — and an element we just judged not to be the stop must not get a picture
    // by the back door
    if (googlePlaceId && !osmId) {
      // the recs' own width, so a place they already bought is a cache hit, not a purchase
      const g = await googlePhoto(googlePlaceId, { width: 900, cachedOnly: !spend }).catch(() => null);
      if (g) return keep({ url: g.url, large: g.url, credit: g.credit, link: null, w: 900, source: 'google' });
      // null from Google is also "spent this month", or a lookup we declined to make —
      // not a fact about the place, so it is never written down as one
      unreachable = true;
    }
    if (!unreachable) await cacheSet(SCOPE, key, null);
    return null;
  }));
}

// ---- a cover for a whole destination (added 2026-12-14) ----
// The trip's cover comes from a short hand-checked list (routes/ai.js COVER_OPTIONS); a
// place that list doesn't know — Hong Kong, measured that day — used to wear the generic
// desert road. This is the free fallback: the lead image of the place's own Wikipedia
// article, in the language its name is written in. The article is found by exact title
// (with redirects), never by search, and a disambiguation page, a flag, a map, a coat of
// arms or any drawing (SVG) is refused: those are what an article leads with when it has
// no photo, and a flag is not a cover. → { url, credit, link } | null. Cached 30 days.
const NOT_A_COVER = /\.svg$|flag|map|locator|location|coat[_ ]of[_ ]arms|emblem|seal|logo|דגל|מפה|סמל/i;
async function wikiLead(title) {
  const lang = /[֐-׿]/.test(title) ? 'he' : 'en';
  const r = await getJson(`https://${lang}.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&redirects=1`
    + `&prop=pageimages|pageprops&piprop=name&titles=${encodeURIComponent(title)}`, 3500);
  if (!r.ok) return { error: r.status };
  const page = r.data && r.data.query && r.data.query.pages && r.data.query.pages[0];
  if (!page || page.missing !== undefined || (page.pageprops && 'disambiguation' in page.pageprops)) return null;
  return page.pageimage && !NOT_A_COVER.test(page.pageimage) ? page.pageimage : null;
}
async function placeCover(names) {
  for (const raw of (names || []).slice(0, 2)) {
    const name = String(raw || '').split(',')[0].trim().slice(0, 80);
    if (name.length < 2) continue;
    const key = `cover:${name.toLowerCase()}`;
    const hit = await cacheGet(SCOPE, key);
    if (hit.hit) { if (hit.value) return hit.value; continue; }
    const file = await wikiLead(name);
    if (file && file.error) continue; // Wikipedia quiet: not a verdict, not cached
    const photo = file ? await commonsFile(file) : null;
    if (photo && photo.error) continue;
    // a cover is shown wide: the 960 thumb, or the file itself when it is smaller
    const out = photo && (photo.w || 0) >= 640 ? { url: photo.large || photo.url, credit: photo.credit, link: photo.link } : null;
    await cacheSet(SCOPE, key, out);
    if (out) return out;
  }
  return null;
}

module.exports = { stopPhoto, namePhoto, commonsFile, placeCover, townPhoto, pinNear, _test: { commonsNear, freePhoto, nearbyPhoto, geoPhoto, heAgree, heInside, transitEntity, isTransitStop, toks, commonsFile, wikidataEntity, osmElement, namesAgree, wrongKind, searchText, km } };
