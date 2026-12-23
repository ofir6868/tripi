// A leg of transit — a flight, a train, a bus or a ferry — as its own kind of item.
//
// A stop has a place; a leg has two ends and a clock at each. The leg rides on the
// itinerary row it always was (category 'נסיעה', its day and its time label), with the
// details in one JSONB column, `trip_items.transit`, so the schema grows by one column
// and every older reader of trip_items keeps working.
//
// Everything here is typed by a person or read from their own ticket, so it is cleaned
// as such: short strings, known keys, nothing else. The ticket FILE never comes here —
// it stays on the phone with the other documents (public/js/trip-docs.js).
const MODES = ['flight', 'train', 'bus', 'ferry'];

const str = (v, n) => {
  if (v === null || v === undefined) return null;
  const s = String(v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);
  return s || null;
};
const hhmm = (v) => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(v || '').trim());
  if (!m || +m[1] > 23 || +m[2] > 59) return null;
  return `${m[1].padStart(2, '0')}:${m[2]}`;
};
const coord = (v, lim) => (v === null || v === undefined || v === '' || !Number.isFinite(+v) || Math.abs(+v) > lim ? null : +(+v).toFixed(5));

function end(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const e = {
    code: str(raw.code, 4) ? str(raw.code, 4).toUpperCase().replace(/[^A-Z0-9]/g, '') || null : null,
    name: str(raw.name, 80),
    where: str(raw.where, 40), // terminal, platform, pier
    lat: coord(raw.lat, 90),
    lon: coord(raw.lon, 180),
  };
  return e.code || e.name ? e : null;
}

// the client's object → the one stored, or null when there is nothing in it
function cleanTransit(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const t = {
    mode: MODES.includes(raw.mode) ? raw.mode : 'flight',
    from: end(raw.from),
    to: end(raw.to),
    dep: hhmm(raw.dep),
    arr: hhmm(raw.arr),
    arr_days: Math.min(Math.max(parseInt(raw.arr_days, 10) || 0, 0), 3), // +1 when it lands tomorrow
    carrier: str(raw.carrier, 60),
    number: str(raw.number, 20),
    booking: str(raw.booking, 20),
    seat: str(raw.seat, 20),
    baggage: str(raw.baggage, 60),
    notes: str(raw.notes, 300),
    // the tickets kept on the phone for this leg (trip-docs.js) — a name and a size to
    // find each again, never the file
    tickets: (Array.isArray(raw.tickets) ? raw.tickets : []).slice(0, 4)
      .map((x) => {
        const file = parseInt(x && x.file, 10);
        // file: its copy on the server for the trip's people (routes/trip-files.js)
        return { name: str(x && x.name, 120), size: Math.max(parseInt(x && x.size, 10) || 0, 0), ...(file > 0 ? { file } : {}) };
      })
      .filter((x) => x.name),
  };
  if (!t.tickets.length) delete t.tickets;
  const filled = Object.entries(t).some(([k, v]) => k !== 'mode' && k !== 'arr_days' && (Array.isArray(v) ? v.length : v));
  return filled ? t : null;
}

// the same leg leaving at another hour: the landing moves with it, so the flight stays as
// long as it was. null when there is nothing to change (no leg, no hour, the same hour)
function retimed(raw, dep) {
  const at = hhmm(dep);
  if (!raw || !raw.dep || !at || at === hhmm(raw.dep)) return null;
  const min = (v) => +v.slice(0, 2) * 60 + +v.slice(3, 5);
  const t = cleanTransit(raw);
  if (t.arr) {
    const end = min(at) + Math.max(min(t.arr) + t.arr_days * 1440 - min(t.dep), 0);
    t.arr = `${String(Math.floor((end % 1440) / 60)).padStart(2, '0')}:${String(end % 60).padStart(2, '0')}`;
    t.arr_days = Math.min(Math.floor(end / 1440), 3);
  }
  t.dep = at;
  return t;
}

// what a viewer of a shared trip may see of a leg: the route and the clock, never the
// booking code or the seat (with a surname, a booking code opens the booking)
function viewerSafeTransit(t) {
  if (!t) return t;
  const { booking, seat, baggage, notes, tickets, ...rest } = t;
  return rest;
}

module.exports = { MODES, cleanTransit, retimed, viewerSafeTransit };
