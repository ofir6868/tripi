// A destination with no point of its own gets one from what the trip already knows.
//
// Destinations reach a trip from many doors — a typed name in the planner, the AI's own
// split of a country into regions ("סיאול והסביבה", "מרכז נורבגיה"), the prompt box, the
// planning chat — and most of them write { lat: null, lon: null } and trust someone to
// geocode later. Nobody did: 32 destinations in the last two months had no point, and a
// destination without one costs the trip its weather strip, the map's centre, and the
// "is this pin near where the trip is" check that placed (or refused) every stop of that
// area — a Phuket trip's Samui days never reached the map (2026-12-21).
//
// No geocoder is asked here, so it is free and instant, and it is right by construction:
//   a whole country → the point well inside it (COUNTRIES.pointByCc — the same one the
//                     globe uses; a geocoder's point for a country sits on its coast)
//   anything else   → the median of the trip's own pinned stops in that area
// What neither can place stays null and is asked again next time (more stops get pinned
// by lib/pin-sweep.js meanwhile). Only lat/lon are ever added; nothing else is touched.
const COUNTRIES = require('../public/js/countries.js');

const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const located = (p) => p && p.lat != null && p.lon != null && Number.isFinite(+p.lat) && Number.isFinite(+p.lon);

// A country name as people type it: "וויאטנם" is וייטנאם with the vowel letters moved
// (six trips since Nov 20 carry it). Exact first; then the consonant skeleton — the
// letters left once ו/י/א, geresh, quotes and spaces are gone and final forms are folded —
// and only when exactly one country has that skeleton.
const FINALS = { 'ם': 'מ', 'ן': 'נ', 'ץ': 'צ', 'ף': 'פ', 'ך': 'כ' };
const skeleton = (s) => String(s || '').replace(/[ויא'׳"״\s\-־]/g, '').replace(/[םןץףך]/g, (c) => FINALS[c]);
let bySkeleton = null;
function editDistance(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  }
  return d[a.length][b.length];
}
function ccOfName(name) {
  const raw = String(name || '').trim();
  if (!raw) return null;
  const exact = COUNTRIES.ccByName(raw);
  if (exact) return exact;
  if (!bySkeleton) {
    bySkeleton = new Map();
    for (const c of COUNTRIES.all()) {
      const k = skeleton(c.name);
      if (k.length < 2) continue;
      bySkeleton.set(k, bySkeleton.has(k) && bySkeleton.get(k)?.cc !== c.cc ? { cc: null } : { cc: c.cc, name: c.name });
    }
  }
  // same skeleton is not enough on its own: "אורלנדו" and "אירלנד" share one. The typo
  // keeps the length and moves a letter or two; a different place does not
  const k = skeleton(raw);
  const hit = k.length >= 3 ? bySkeleton.get(k) : null;
  if (!hit || !hit.cc) return null;
  const a = raw.replace(/\s/g, ''), b = hit.name.replace(/\s/g, '');
  return a.length === b.length && editDistance(a, b) <= 3 ? hit.cc : null;
}

// a destination that IS a country: its name is one, and it names no other country
function countryCcOf(d) {
  const cc = ccOfName(d.name);
  if (!cc) return null;
  const other = d.country ? ccOfName(d.country) : null;
  return !other || other === cc ? cc : null;
}

// → { dests, changed } — a new array; the input is not mutated
function fillDestPoints(dests, items) {
  if (!Array.isArray(dests)) return { dests, changed: 0 };
  let changed = 0;
  const out = dests.map((d) => {
    if (!d || typeof d !== 'object' || located(d)) return d;
    const cc = countryCcOf(d);
    const pt = cc ? COUNTRIES.pointByCc(cc) : null;
    if (pt) { changed++; return { ...d, lat: pt[0], lon: pt[1] }; }
    let mine = (items || []).filter((it) => it && it.area && it.area === d.name && located(it));
    // a trip with one destination: every stop is in it, whatever the stops call their area
    // (a pasted request saved as the destination's name, Dec 14)
    if (!mine.length && dests.length === 1) mine = (items || []).filter(located);
    if (!mine.length) return d;
    changed++;
    return { ...d, lat: +median(mine.map((it) => +it.lat)).toFixed(5), lon: +median(mine.map((it) => +it.lon)).toFixed(5) };
  });
  return { dests: out, changed };
}

// fill and store; the UPDATE only lands if the destinations are still what was read, so a
// traveller's edit in between always wins
async function storeDestPoints(pool, trip, items) {
  const { dests, changed } = fillDestPoints(trip.destinations, items);
  if (!changed) return trip.destinations;
  const { rowCount } = await pool.query(
    'UPDATE trips SET destinations = $1::jsonb WHERE id = $2 AND destinations = $3::jsonb',
    [JSON.stringify(dests), trip.id, JSON.stringify(trip.destinations)]);
  return rowCount ? dests : trip.destinations;
}

module.exports = { fillDestPoints, storeDestPoints, ccOfName };
