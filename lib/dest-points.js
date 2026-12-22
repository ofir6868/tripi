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

// a destination that IS a country: its name is one, and it names no other country
function countryCcOf(d) {
  const cc = COUNTRIES.ccByName(String(d.name || '').trim());
  if (!cc) return null;
  const other = d.country ? COUNTRIES.ccByName(String(d.country).trim()) : null;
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
    const mine = (items || []).filter((it) => it && it.area && it.area === d.name && located(it));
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

module.exports = { fillDestPoints, storeDestPoints };
