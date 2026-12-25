// Every guide's day-by-day route as a real trip: days, stops, hours and a pin for each.
//
// The button under a guide used to hand its route to the planner as a chat message, and an
// AI permission sheet stood between the reader and a trip we had already written. The trip
// is written once, here, so opening it asks nobody anything: no model, no geocoder, no map
// call (routes/guide-trips.js copies the rows).
//
// The format, one string per guide:
//   # day | the day's short name | area in Hebrew @ Town, Country     (area carries over)
//   09:00 | title | English place | kind | lat,lon | note
// The place is completed with the area's "Town, Country"; one that starts with "=" is
// already whole. A pin nobody but us vouches for is written "-": the stop keeps its hour in the
// day and stands on no map (a wrong pin is worse than none), and it carries no place name, so
// no geocoder of ours goes and finds it a namesake. A note only says what decides the visit (a timed ticket, a closed day).
// Held by tools/guide-trips-check.js; pins checked against OpenStreetMap by
// tools/guide-trips/pins.js.
const KINDS = {
  h: 'היסטוריה', a: 'אטרקציה', f: 'אוכל', n: 'טבע', s: 'ים', c: 'תרבות', k: 'קניות',
  v: 'נוף', l: 'חיי לילה', t: 'נסיעה', r: 'אמנות', u: 'עיר',
};
const SOURCES = { ...require('./cities'), ...require('./near'), ...require('./far-asia'), ...require('./far-america') };

function parse(slug, text) {
  const days = [];
  const items = [];
  let area = null, tail = null;
  const bad = (line, why) => { throw new Error(`guide trip "${slug}": ${why}: ${line}`); };
  for (const line of text.split('\n').map((l) => l.trim()).filter(Boolean)) {
    if (line.startsWith('#')) {
      const [n, name, where] = line.slice(1).split('|').map((x) => x.trim());
      if (where) {
        const at = where.indexOf(' @ ');
        if (at < 0) bad(line, 'an area without its English town');
        area = where.slice(0, at).trim();
        tail = where.slice(at + 3).trim();
      }
      if (!name || !area || +n !== days.length + 1) bad(line, 'a day out of order, or with no name or area');
      days.push({ day: +n, name, area });
      continue;
    }
    const [time, title, place, kind, pin, note] = line.split('|').map((x) => x.trim());
    const nowhere = pin === '-';
    const [lat, lon] = nowhere ? [null, null] : String(pin || '').split(',').map(Number);
    if (!days.length || !/^\d\d:\d\d$/.test(time) || !title || !place || !KINDS[kind]
      || (!nowhere && (!Number.isFinite(lat) || !Number.isFinite(lon)))) bad(line, 'a stop that does not read');
    items.push({
      day_number: days.length, time_label: time, title, note: note || null,
      place_query: nowhere ? null : place.startsWith('=') ? place.slice(1).trim() : `${place}, ${tail}`,
      category: KINDS[kind], area, lat, lon,
    });
  }
  return { slug, days, items };
}

const TRIPS = new Map(Object.entries(SOURCES).map(([slug, text]) => [slug, parse(slug, text)]));

const has = (slug) => TRIPS.has(slug);
const get = (slug) => TRIPS.get(slug) || null;

module.exports = { has, get, slugs: () => [...TRIPS.keys()], KINDS };
