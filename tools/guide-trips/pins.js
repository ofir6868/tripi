#!/usr/bin/env node
// The pins of the guides' trips (lib/guide-trips) against OpenStreetMap: is there a place
// by this name near where we put it? Photon is asked first, with the pin as its bias, and
// Nominatim (one request a second, by its rules) only about what Photon did not know.
// Run by .github/workflows/guide-pins.yml when a trip changes, or by hand; not part of
// `npm test`, because it needs the network and takes a while.
//
//   node tools/guide-trips/pins.js [--old dir] [slug …]     → one line for every pin worth a look
//
// It judges and prints, and never writes: a namesake two streets away is for eyes.
const path = require('path');
const T = require('../../lib/guide-trips');

const UA = { 'User-Agent': 'TRIPMAKER-guide-pins/1.0 (https://tripmaker.co.il)' };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const km = (a, b) => {
  const r = Math.PI / 180;
  const h = Math.sin((b.lat - a.lat) * r / 2) ** 2
    + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lon - a.lon) * r / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
};
const words = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/[^\p{L}\p{N}]+/gu, ' ').split(' ').filter((w) => w.length > 2 && !/^(the|and|del|della|dei|des|les|las|los|san|santa|saint|national|park|beach|old|town|city)$/.test(w));
// how much of the asked name the found one carries (one letter off still counts: Lazienki)
const near = (a, b) => a === b || (a.length > 4 && b.length > 4 && (a.startsWith(b.slice(0, 5)) || b.startsWith(a.slice(0, 5))));
const likeness = (want, got) => {
  const w = words(want), g = words(got);
  return w.length ? w.filter((x) => g.some((y) => near(x, y))).length / w.length : 1;
};

async function json(url) {
  for (let i = 0; i < 3; i++) {
    try {
      const res = await fetch(url, { headers: UA, signal: AbortSignal.timeout(15000) });
      if (res.ok) return await res.json();
      if (res.status === 429) await wait(10000);
    } catch { /* once more */ }
    await wait(1500 * (i + 1));
  }
  return null;
}
// Photon turns the runners of GitHub away: after a few refusals it is not asked again
let refused = 0;
async function photon(q, pin) {
  if (refused > 2) return null;
  await wait(350);
  const r = await json(`https://photon.komoot.io/api/?limit=8&lang=en&lat=${pin.lat}&lon=${pin.lon}&zoom=12&location_bias_scale=0.2&q=${encodeURIComponent(q)}`);
  refused = r ? 0 : refused + 1;
  return r && (r.features || []).map((f) => ({
    name: [f.properties.name, f.properties.street].filter(Boolean).join(' / '), kind: f.properties.osm_value,
    lat: f.geometry.coordinates[1], lon: f.geometry.coordinates[0],
  }));
}
let last = 0;
async function nominatim(q, pin, box) {
  await wait(Math.max(0, 1100 - (Date.now() - last)));
  last = Date.now();
  const area = box ? `&bounded=1&viewbox=${pin.lon - box},${pin.lat + box},${pin.lon + box},${pin.lat - box}` : '';
  const r = await json(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=8&accept-language=en&namedetails=1${area}&q=${encodeURIComponent(q)}`);
  return r && r.map((x) => ({
    name: [x.name, x.display_name.split(',')[0], ...Object.values(x.namedetails || {})].join(' / '), kind: x.type, lat: +x.lat, lon: +x.lon,
  }));
}

(async () => {
  const args = process.argv.slice(2);
  const at = args.indexOf('--old');
  const old = at >= 0 ? require(path.resolve(args.splice(at, 2)[1])) : null;
  const only = args;
  const seen = new Map();
  // --old: a folder with the trips as they were; a pin that has not moved is not asked again
  if (old) for (const slug of old.slugs()) for (const it of old.get(slug).items) seen.set(`${it.place_query}|${it.lat}|${it.lon}`, 1);
  let ok = 0, look = 0;
  for (const slug of T.slugs().filter((s) => !only.length || only.includes(s))) {
    for (const it of T.get(slug).items) {
      if (it.lat == null) continue;
      const key = `${it.place_query}|${it.lat}|${it.lon}`;
      if (seen.has(key)) continue;
      seen.set(key, 1);
      const own = it.place_query.split(',')[0];
      const best = (list) => (list || []).map((p) => ({ ...p, km: km(it, p), like: likeness(own, p.name) }))
        .filter((p) => p.like >= 0.5).sort((a, b) => a.km - b.km)[0] || null;
      let hit = best(await photon(own, it));
      if (!hit || hit.km > 0.35) {
        const more = best(await nominatim(own, it, 0.15)) || best(await nominatim(it.place_query, it));
        if (more && (!hit || more.km < hit.km)) hit = more;
      }
      if (hit && hit.km <= 0.35) { ok++; continue; }
      look++;
      console.log(`PIN ${slug} d${it.day_number} | ${it.place_query} | ${it.lat},${it.lon} | ${hit ? `${hit.km.toFixed(2)} km ${hit.lat.toFixed(4)},${hit.lon.toFixed(4)} ${hit.kind} ${hit.name.slice(0, 60)}` : 'nothing by that name'}`);
    }
    console.log(`-- ${slug} done (${ok} fine, ${look} to look at)`);
  }
})();
