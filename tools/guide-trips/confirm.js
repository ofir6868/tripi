#!/usr/bin/env node
// Does something by this name really stand where a guide's pin is? The second, stricter look
// after pins.js, which compares a pin to the middle point of a place: here the shape itself
// counts (a pin inside the park, on the bank of the river), and local names count
// (tools/guide-trips/names.js). OpenStreetMap through Overpass first; what it does not
// confirm is asked of Wikidata and Wikipedia. No key, no Google. Prints, never writes.
//
//   node tools/guide-trips/confirm.js [--named] [--shard 1/4] [slug …]
//     --named: only the stops that names.js lists, the ones the first look did not settle
//     OK  pin | how far, what          MISS pin | the nearest things by that name
const T = require('../../lib/guide-trips');
const NAMES = require('./names');

const UA = { 'User-Agent': 'TRIPMAKER-guide-pins/1.0 (https://tripmaker.co.il)' };
// being inside a district or a time zone of that name says nothing about the pin
const AREA = /administrative|political|statistical|timezone|region|province|metropolis|municipality|district|city|town|suburb|quarter|religious|local_authority|historic$|geomorph|island|coastline|^$/;
const NEAR = 350, WIDE = 4000, BATCH = 6;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const km = (a, b) => {
  const r = Math.PI / 180;
  const h = Math.sin((b.lat - a.lat) * r / 2) ** 2
    + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lon - a.lon) * r / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
};
const fold = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/ł/g, 'l').replace(/ø/g, 'o').replace(/đ/g, 'd').replace(/ð/g, 'd').replace(/þ/g, 'th').replace(/ß/g, 'ss').replace(/ı/g, 'i')
  .replace(/['’`]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
// words that say what a place is and not which one it is
const KIND = new Set(('the and of at in de del della delle dei di da do la le les las los el il al a national park beach old new town city great grand central main royal '
  + 'temple museum market harbour harbor port station railway train bus terminal airport international square street bridge church cathedral basilica monastery palace castle '
  + 'fortress tower river lake mount mountain hill island islands bay waterfall waterfalls falls viewpoint view point cable car garden gardens gallery village center centre area '
  + 'calle via rua rue chiesa church convento laguna mirador hot springs biological station reserve parque aeropuerto muelle puerto terminal bahnhof hacienda finca '
  + 'pier ferry stop house walls gate cave caves playa praia plaza san santa saint st').split(' '));
const own = (name) => { const w = fold(name).split(' ').filter((x) => x.length > 1 || !/[a-z]/.test(x)); const k = w.filter((x) => !KIND.has(x)); return k.length ? k : w; };
const same = (a, b) => a === b || (a.length > 4 && b.length > 4 && (a.startsWith(b.slice(0, 5)) || b.startsWith(a.slice(0, 5)))) || (!/[a-z]/.test(a) && a.length > 1 && b.includes(a));
// every telling word of one of the names, in one of the names the found place carries
const fits = (names, got) => names.some((n) => { const w = own(n); return got.some((g) => { const f = fold(g).split(' '); return w.every((x) => f.some((y) => same(x, y))); }); });
// the longest telling word, open to accents, for Overpass to look by (its regex goes by bytes,
// so an accented letter is an alternative and not a class)
const ACCENTS = { a: 'áàâãäåāăą', c: 'çćč', d: 'đð', e: 'éèêëēėęě', g: 'ğ', i: 'íìîïīı', l: 'ł', n: 'ñńň', o: 'óòôõöøōő', r: 'ř', s: 'śšşș', t: 'ţț', u: 'úùûüūůű', y: 'ýÿ', z: 'źżž' };
const stem = (name) => {
  const w = own(name).sort((a, b) => b.length - a.length)[0] || '';
  return /[a-z]/.test(w) ? [...w.slice(0, 6)].map((x) => (ACCENTS[x] ? `(${[x, ...ACCENTS[x], ...ACCENTS[x].toUpperCase()].join('|')}).?` : x)).join("'?") : w;
};

const HOSTS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter'];
async function overpass(q) {
  for (let i = 0; i < 6; i++) {
    try {
      const r = await fetch(HOSTS[i % HOSTS.length], { method: 'POST', headers: { ...UA, 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'data=' + encodeURIComponent(q), signal: AbortSignal.timeout(45000) });
      if (r.ok) { const d = await r.json(); if (!d.remark) return d.elements; } else if (process.env.DEBUG) console.log('overpass', i, r.status);
    } catch { /* the next one */ }
    await wait(3000);
  }
  return null;
}
const KEYS = '"^(name|name:en|alt_name|int_name|official_name|old_name|loc_name|short_name)$"';
const namesOf = (t) => Object.entries(t || {}).filter(([k]) => /^(name|alt_name|int_name|official_name|old_name|loc_name|short_name)(:|$)/.test(k)).flatMap(([, v]) => v.split(';'));

async function look(pins, radius) {
  const q = `[out:json][timeout:40];` + pins.map((p, i) => {
    const rx = [...new Set(p.names.map(stem).filter((s) => s.length > 1))].join('|').replace(/"/g, '');
    const at = `${p.lat},${p.lon}`;
    return `make pin n="${i}";out;nwr(around:${radius},${at})[~${KEYS}~"${rx}",i];out center 250;`
      + (radius <= NEAR ? `is_in(${at})->.a;area.a[~${KEYS}~"${rx}",i];out tags 20;` : '');
  }).join('');
  const els = await overpass(q);
  if (!els) return null;
  const out = pins.map(() => []);
  let at = 0;
  for (const e of els) {
    if (e.type === 'pin') { at = +e.tags.n; continue; }
    const names = namesOf(e.tags);
    if (!fits(pins[at].names, names)) continue;
    const c = e.center || e;
    const t = e.tags;
    const kind = t.tourism || t.historic || t.natural || t.leisure || t.amenity || t.railway || t.aeroway || t.place || t.waterway || t.highway || t.shop || t.boundary || t.building || '';
    if (e.type === 'area' && AREA.test(kind)) continue;
    out[at].push({ name: t['name:en'] || t.name || names[0], inside: e.type === 'area', kind, lat: c.lat, lon: c.lon, km: c.lat ? km(pins[at], c) : 0 });
  }
  return out;
}
async function json(url) {
  for (let i = 0; i < 3; i++) {
    try { const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(15000) }); if (r.ok) return await r.json(); } catch { /* once more */ }
    await wait(1500);
  }
  return {};
}
// Nominatim, one request a second by its rules: the same map, for when Overpass is busy
let turn = Promise.resolve();
const nominatim = (q, p) => { const r = turn.then(async () => { await wait(1100); return json(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=8&accept-language=en&namedetails=1&bounded=1&viewbox=${p.lon - 0.04},${p.lat + 0.04},${p.lon + 0.04},${p.lat - 0.04}&q=${encodeURIComponent(q)}`); }); turn = r.catch(() => {}); return r; };
async function wiki(p) {
  const found = [];
  for (const n of p.names.slice(0, 3)) {
    for (const x of [].concat(await nominatim(n, p)).filter((y) => y && y.lat)) {
      const names = [x.name, ...Object.values(x.namedetails || {})].filter(Boolean);
      if (fits(p.names, names)) found.push({ name: x.name, kind: `nominatim ${x.type}`, lat: +x.lat, lon: +x.lon, km: km(p, { lat: +x.lat, lon: +x.lon }) });
    }
  }
  const g = await json(`https://en.wikipedia.org/w/api.php?action=query&format=json&list=geosearch&gscoord=${p.lat}|${p.lon}&gsradius=10000&gslimit=300`);
  for (const x of g.query?.geosearch || []) if (fits(p.names, [x.title])) found.push({ name: x.title, kind: 'wikipedia', lat: x.lat, lon: x.lon, km: x.dist / 1000 });
  for (const n of p.names.slice(0, 4)) {
    const s = await json(`https://www.wikidata.org/w/api.php?action=wbsearchentities&format=json&language=en&uselang=en&limit=15&search=${encodeURIComponent(n)}`);
    const ids = (s.search || []).map((x) => x.id);
    if (!ids.length) continue;
    const e = await json(`https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=claims|labels&languages=en&ids=${ids.join('|')}`);
    for (const x of Object.values(e.entities || {})) {
      const c = x.claims?.P625?.[0]?.mainsnak?.datavalue?.value;
      if (c) found.push({ name: x.labels?.en?.value || n, kind: 'wikidata', lat: c.latitude, lon: c.longitude, km: km(p, { lat: c.latitude, lon: c.longitude }) });
    }
  }
  return found.filter((f) => f.km < 40).sort((a, b) => a.km - b.km);
}

(async () => {
  const args = process.argv.slice(2);
  const n = args.indexOf('--named');
  const named = n >= 0 && !!args.splice(n, 1);
  const s = args.indexOf('--shard');
  const [part, of] = s >= 0 ? args.splice(s, 2)[1].split('/').map(Number) : [1, 1];
  const seen = new Set();
  let pins = [];
  for (const slug of T.slugs().filter((x) => !args.length || args.includes(x))) {
    for (const it of T.get(slug).items) {
      const key = `${it.place_query}|${it.lat}|${it.lon}`;
      if (it.lat == null || seen.has(key)) continue;
      seen.add(key);
      const name = it.place_query.split(',')[0];
      const local = NAMES[it.place_query] || NAMES[name];
      if (named && !local) continue;
      pins.push({ slug, day: it.day_number, q: it.place_query, lat: it.lat, lon: it.lon, names: local && local[0] === '!' ? local.slice(1) : [name, ...(local || [])] });
    }
  }
  pins = pins.filter((_, i) => i % of === part - 1);
  const say = (w, p, list) => console.log(`${w} ${p.slug} d${p.day} | ${p.q} | ${p.lat},${p.lon} | ${list.slice(0, 6).map((h) => `${h.inside || h.lat == null ? 'inside' : `${h.km.toFixed(2)}km ${h.lat.toFixed(4)},${h.lon.toFixed(4)}`} ${h.kind} "${String(h.name).slice(0, 44)}"`).join(' ; ') || 'nothing'}`);
  const open = [];
  for (let i = 0; i < pins.length; i += BATCH) {
    const some = pins.slice(i, i + BATCH);
    const r = await look(some, NEAR);
    some.forEach((p, k) => { if (r && r[k].length) say('OK', p, r[k].sort((a, b) => b.inside - a.inside || a.km - b.km).slice(0, 4)); else open.push({ ...p, silent: !r }); });
  }
  for (let i = 0; i < open.length; i += 5) {
    const some = open.slice(i, i + 5);
    const [r, ...w] = await Promise.all([look(some, WIDE), ...some.map(wiki)]);
    some.forEach((p, k) => {
      const all = [...(r ? r[k] : []), ...w[k]].sort((a, b) => a.km - b.km);
      say(all[0] && all[0].km <= NEAR / 1000 ? 'OK' : (r ? 'MISS' : 'SILENT'), p, all);
    });
  }
  console.log(`-- ${pins.length} pins, ${open.length} asked twice`);
})();
