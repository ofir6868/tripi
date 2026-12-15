// Nobody visits a place before they have landed (Ofir, 2026-12-15: "איך נוחתים ברומא
// ב-9:20 והקולוסיאום תוכנן ל-9").
//
// The rule is public/js/travel-rules.js fitArrivals, shared with the page; this applies it
// to a saved trip. It runs where an arrival hour can change: a leg added or edited
// (routes/trips.js), the flights card confirmed (routes/plan.js), and the build itself
// (lib/travel-fit.js, in memory). The stops of an arrival's day that fall between takeoff
// and the way out of the airport move to the first hour after it, in the day's own order;
// the rest of the day stays as planned.
const RULES = require('../public/js/travel-rules');

const timeOf = (it) => String(it.time_label || '');

// in memory: items of a whole trip, changed in place → [{ item, from, to }]
function fitItems(items, days = null) {
  const moved = [];
  if (!Array.isArray(items) || !items.length) return moved;
  const want = days ? new Set(days) : new Set(items.map((it) => it.day_number));
  for (const day of want) {
    const arrivals = RULES.arrivalsOn(items, day);
    if (!arrivals.length) continue;
    const dayItems = items.filter((it) => it.day_number === day).sort((a, b) => timeOf(a).localeCompare(timeOf(b)));
    const { moves } = RULES.fitArrivals(dayItems.map((it) => ({ id: it, time: it.time_label, category: it.category })), arrivals);
    for (const m of moves) {
      moved.push({ item: m.id, day, from: m.from, to: m.to, landed: m.landed });
      m.id.time_label = m.to;
    }
  }
  return moved;
}

// a saved trip: the days given (or all), written back → [{ id, title, day, from, time_label }]
async function fitTrip(db, tripId, days = null) {
  const { rows } = await db.query('SELECT id, day_number, time_label, title, category, transit FROM trip_items WHERE trip_id = $1', [tripId]);
  const moved = fitItems(rows, days);
  for (const m of moved) {
    await db.query('UPDATE trip_items SET time_label = $1 WHERE id = $2 AND trip_id = $3', [m.to, m.item.id, tripId]);
  }
  return moved.map((m) => ({ id: m.item.id, title: m.item.title, day: m.day, from: m.from, time_label: m.to, landed: m.landed }));
}

// the days a leg can land on: its own, and the next ones when it flies overnight
function daysOf(item) {
  if (!item) return [];
  const t = item.transit || {};
  const d = item.day_number;
  const extra = parseInt(t.arr_days, 10) || 0;
  return extra ? [d, d + extra] : [d];
}

module.exports = { fitItems, fitTrip, daysOf };
