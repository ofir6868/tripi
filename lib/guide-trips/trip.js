// A guide's ready route as the row and the stops of a trip (routes/guide-trips.js writes them).
// Apart from index.js, which lib/seo.js reads: this one reads lib/seo.js.
const guideTrips = require('./index');
const seo = require('../seo');

const listNames = (names) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} ו${names[names.length - 1]}`);

// consecutive days in one area → the split the planner keeps (lib/trips.js areasCoverTrip)
function areasOf(days) {
  const out = [];
  for (const d of days) {
    const last = out[out.length - 1];
    if (last && last.area === d.area) last.to = d.day; else out.push({ area: d.area, from: d.day, to: d.day, cities: [d.area] });
  }
  return out;
}

// everything the trip row and its stops hold, with nothing asked of anyone
function tripOf(slug) {
  const g = guideTrips.get(slug);
  const d = seo.BY_SLUG.get(slug);
  if (!g || !d) return null;
  const areas = areasOf(g.days);
  const towns = [...new Set(areas.map((a) => a.area))];
  const mid = (k) => { const v = g.items.map((i) => i[k]).filter((n) => n != null).sort((a, b) => a - b); return v[Math.floor(v.length / 2)]; };
  return {
    title: seo.tripPhrase(d.dest),
    destination: d.dest,
    country: d.country,
    description: `${listNames(towns.length > 2 ? towns : g.days.map((x) => x.name))}.`,
    cover_image: seo.guideCover(d),
    days: g.days.length,
    destinations: [{ name: d.dest, country: d.country, lat: mid('lat'), lon: mid('lon') }],
    plan_state: { stage: 'done', build: 'once', basics: true, quick: true, areas, guide: slug },
    names: g.days.map((x) => x.name),
    items: g.items,
  };
}

module.exports = { tripOf };
