// A pin that matched the right name in the right city can still be the wrong place.
//
// The place check (lib/places.js) asks "is there a place by this name in this city" and
// a city can be huge: "The Palace Museum, Beijing" passed on a node by the airport, 30 km
// from the Forbidden City, because Beijing is a 16,000 km² municipality (trip 1316, day
// 41, added through the planning chat, 2026-12-14). The day-spread check in routes/ai.js
// only convicts a stop 150 km from its day — it exists for the wrong-island class, not
// this one.
//
// So: a stop whose pin sits far from the rest of its day, measured against how tight
// that day is, is asked for again NEAR the day (findNear). If a place by the same name
// passes there, the pin moves to it. If not, the pin stays as it was: a far stop can be
// the right one (the Great Wall is 70 km from central Beijing), and losing a correct pin
// would be the worse mistake. Used by the build (after its own repairs) and by the
// planning chat's edits (verifyEditOps), so both doors get the same check.

const MIN_KM = 12;      // never call anything inside this "far": a city day spans it easily
const SPREAD_FACTOR = 3; // far = this many times the day's own spread (its loosest neighbour)
const COUNTRY_ONLY_FACTOR = 1.5; // the same, for a pin that matched on the country alone
const LONE_KM = 80;      // and how far such a pin may be when the day has one other stop

function km(a, b) {
  const R = 6371, rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad, dLon = (b.lon - a.lon) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
const minutes = (s) => {
  const m = /^(\d{1,2}):(\d{2})/.exec(String(s || '').trim());
  return m ? +m[1] * 60 + +m[2] : null;
};
const located = (it) => it && it.lat != null && it.lon != null && Number.isFinite(+it.lat) && Number.isFinite(+it.lon);
const pt = (it) => ({ lat: +it.lat, lon: +it.lon });

// judge: the entries whose pins are in question (new or changed ones); day: every located
// stop of the trip, judge included, each with day_number (and category for travel days).
// → [{ entry, center, km, dist }] for entries that sit far from their day.
function strays(judge, all) {
  const out = [];
  const byDay = new Map();
  for (const it of all) {
    if (it.day_number == null) continue;
    if (!byDay.has(it.day_number)) byDay.set(it.day_number, []);
    byDay.get(it.day_number).push(it);
  }
  for (const e of judge) {
    if (!located(e) || e.day_number == null || !e.place_query) continue;
    const day = byDay.get(e.day_number) || [];
    // a day that moves between places has no single "rest of the day" — but the stops
    // between the same two journeys do: the 19:00 dinner after the 08:00 ferry to Phi Phi
    // belongs with that afternoon's beaches, not with the morning in Krabi (Dec 24). Read
    // by the clock; a travel day whose stops carry no times is still not judged.
    const travel = day.filter((it) => it.category === 'נסיעה');
    let anchors;
    if (travel.length) {
      const t = minutes(e.time_label);
      if (t == null) continue;
      const tt = travel.map((it) => minutes(it.time_label));
      if (tt.some((x) => x == null)) continue;
      const after = Math.max(-1, ...tt.filter((x) => x <= t));
      const before = Math.min(24 * 60 + 1, ...tt.filter((x) => x > t));
      anchors = day.filter((it) => it !== e && located(it) && it.category !== 'נסיעה'
        && minutes(it.time_label) != null && minutes(it.time_label) > after && minutes(it.time_label) < before);
    } else {
      anchors = day.filter((it) => it !== e && located(it));
    }
    // one other stop cannot say how wide the day is, but it can say "not in another city":
    // the hotpot dinner in Chongqing pinned in Chengdu, 270 km from the evening walk before
    // it (trip 2291, Dec 24). Only for a pin whose own city never matched
    const lone = anchors.length === 1 && e.geoFull === false;
    if (anchors.length < 2 && !lone) continue;
    // the day's own spread: the loosest nearest-neighbour distance among the others
    let spread = 0;
    if (!lone) for (const a of anchors) {
      const nn = Math.min(...anchors.filter((b) => b !== a).map((b) => km(pt(a), pt(b))));
      if (nn > spread) spread = nn;
    }
    // a pin only the country vouched for (its city or island never matched) gets less
    // benefit of the doubt: Railay's Tonsai sat 23 km from a Phi Phi day whose stops are
    // 9 km apart, inside the 3x allowance, and stayed (Dec 24)
    const limit = lone ? LONE_KM : Math.max(MIN_KM, (e.geoFull === false ? COUNTRY_ONLY_FACTOR : SPREAD_FACTOR) * spread);
    const dist = Math.min(...anchors.map((a) => km(pt(e), pt(a))));
    if (dist <= limit) continue;
    const center = {
      lat: anchors.reduce((s, a) => s + +a.lat, 0) / anchors.length,
      lon: anchors.reduce((s, a) => s + +a.lon, 0) / anchors.length,
    };
    // the search circle reaches every anchor and a little past the day's own reach
    const reach = Math.max(...anchors.map((a) => km(center, pt(a)))) + limit;
    out.push({ entry: e, center, km: Math.round(reach * 10) / 10, dist: Math.round(dist * 10) / 10 });
  }
  return out;
}

// move each stray's pin to a namesake near its day when one exists; leave it otherwise.
// findNear(query, center, km) → { lat, lon, place_id, osm_type, osm_id } | null.
// Returns how many moved. Never throws: a failed look-up keeps the pin it had.
async function reanchor(list, findNear) {
  let moved = 0;
  let dropped = 0;
  await Promise.all(list.map(async (s) => {
    const e = s.entry;
    const hit = await Promise.resolve(findNear(e.place_query, s.center, s.km)).catch(() => null);
    if (!hit || hit.lat == null) {
      // nothing by that name near the day, and the far pin was vouched for by the country
      // alone: it is a namesake, not the place. "Tonsai Bay, Ko Phi Phi" pinned at Railay,
      // 35 km off, and "Tonsai Beach, Ko Phi Phi" 150 km up the coast (Dec 24). No pin is
      // the honest answer — the stop keeps its name, and a later look (lib/pin-sweep.js,
      // the page) can still place it. A far pin whose city matched stays: the Great Wall.
      if (e.geoFull === false) {
        console.log(`place-near: "${e.place_query}" was ${s.dist} km from its day, matched on the country only, nothing by that name nearer — pin dropped`);
        e.lat = null; e.lon = null; e.google_place_id = null; e.osm_type = null; e.osm_id = null;
        dropped++;
      }
      return;
    }
    if (km(pt(hit), pt(e)) < 0.2) return;
    console.log(`place-near: "${e.place_query}" was ${s.dist} km from its day — moved to a namesake ${Math.round(km(s.center, pt(hit)) * 10) / 10} km from its centre`);
    e.lat = hit.lat; e.lon = hit.lon;
    e.google_place_id = hit.place_id || null;
    e.osm_type = hit.osm_type || null;
    e.osm_id = hit.osm_id || null;
    e.geoFull = true;
    moved++;
  }));
  if (dropped) console.log(`place-near: ${dropped} far pin(s) dropped, ${moved} moved`);
  return moved;
}

module.exports = { strays, reanchor, _test: { km, MIN_KM, SPREAD_FACTOR } };
