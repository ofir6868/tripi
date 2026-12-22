// "מוכנים לטיול": how much of the trip is closed, and the one thing to close next.
//
// Why (Dec 19 2026): a competitor's trip home leads with one number — "מוכנים לטיול 0%" —
// and the single booking to make next, its dates already in. Ours had the pieces (the
// hotels page knows every open night, the flights sheet searches any leg in shekels, the
// checklist knows what is due) but nothing that said which of them is next. This card
// says it, and its one button goes straight to the place in the app where that thing
// gets closed — with the trip's city and dates already in it.
//
// The number is read off the trip as it is, never asked for:
//   תאריכים     the trip has a start date (nothing can be booked before it does)
//   המסלול      days with a stop on them, out of the trip's days
//   לינה        nights with a booked stay, out of the trip's nights (an idea is not a booking)
//   טיסות       abroad: the flight out (day 1) and home (last day) — closed once a flight
//               with its number is on the leg (the flights sheet writes it there)
//   בין הערים   each move from one city to the next has a ride on that day in the itinerary
//   לפני הטיול  ticked items of the checklist, out of the live ones
// Each part counts by its share, the parts by fixed weights; a part that doesn't apply
// (no nights, a trip at home, one city, the checklist not loaded yet) drops out and the
// rest fill the hundred.
//
// The order of "next": dates, the flight out, the first open night, the flight home, the
// first move with no ride, then the checklist's next item. Booking money is never pushed:
// every action opens the app's own screen for it (hotels page on that night, flights sheet
// on that route), where the outside links already are.
import { useState, useEffect } from 'preact/hooks';
import { mount } from '../shared/mount';
import { TripTransit } from './transit';

const WD = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'];
const HOME = 'תל אביב';
// a trip opens with what it already has counted — its dates and its day-by-day route are
// real work done, so a fresh one starts near a third, not at zero (goal-gradient: the
// closer the goal looks, the more the next step gets taken), and every booking moves it
const W = { dates: 10, route: 30, stay: 40, flights: 20, moves: 10, list: 15 };
const FAR_KM = 600; // past this a move between cities is a flight, not a train or a bus

const track = (ev, props) => { try { TRIPMAKER.track(ev, props); } catch { /* never breaks the card */ } };

// the trip's day N as a date (local, noon — no DST edge), or null without dates
function dateOf(trip, day) {
  const iso = String(trip.start_date || '').slice(0, 10);
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return null;
  return new Date(+m[1], +m[2] - 1, +m[3] + day - 1, 12);
}
const dm = (d) => `${d.getDate()}.${d.getMonth() + 1}`;
const dayWord = (trip, day) => { const d = dateOf(trip, day); return d ? `${WD[d.getDay()]} ${dm(d)}` : `יום ${day}`; };
const nightsWord = (k) => (k === 1 ? 'לילה אחד' : `${k} לילות`);

const isFlightRow = (it) => it.category === 'נסיעה' && TripModals.travelIcon(it) === '✈️';
// a flight is closed when its number is on it: the transit sheet's field, or the line the
// flights sheet writes into the note ("אל על LY 81 · TLV 06:10 → …")
const FLIGHT_NO = /\b(?:[A-Z]{2}|[A-Z]\d|\d[A-Z])\s?\d{1,4}\b/;
const flightClosed = (it) => !!(it.transit && (it.transit.number || it.transit.booking))
  || FLIGHT_NO.test(String(it.note || '')) || FLIGHT_NO.test(String(it.title || ''));

const abroad = (trip) => !/ישראל|israel/i.test(`${trip.country || ''} ${(trip.destinations || []).map((d) => d && d.country).join(' ')}`);

function km(a, b) {
  if (!a || !b) return null;
  const r = Math.PI / 180;
  const s = Math.sin((b.lat - a.lat) * r / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lon - a.lon) * r / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(s));
}
// where a city of the trip is: its destination's own point, or the middle of its stops
function whereIs(state, name) {
  const d = (state.trip.destinations || []).find((x) => x && x.name === name && x.lat != null && x.lon != null);
  if (d) return { lat: +d.lat, lon: +d.lon };
  const pts = state.items.filter((it) => it.area === name && it.lat != null && it.lon != null);
  if (!pts.length) return null;
  return { lat: pts.reduce((s, it) => s + +it.lat, 0) / pts.length, lon: pts.reduce((s, it) => s + +it.lon, 0) / pts.length };
}
// the name a maps search understands: the destination's English query ("Kyoto, Japan") when it has one
const queryOf = (state, name) => {
  const d = (state.trip.destinations || []).find((x) => x && x.name === name);
  return (d && d.query) || [name, d && d.country].filter(Boolean).join(', ');
};

// the cities of the trip in order, each with its days: the itinerary's areas, else the
// destinations split evenly (TripModals.destBlocks)
function cities(state) {
  const b = TripModals.destBlocks(state);
  if (b.length) return b;
  const name = state.trip.destination || '';
  return name ? [{ name, from: 1, to: state.trip.days }] : [];
}

// every move from one city to the next: the day it happens and whether a ride is there
// Read off where the trip sleeps when the route moves between towns (trip-bases.js): a week
// in Sicily is one area, and Palermo → Syracuse is still a ride somebody has to plan.
function legs(state) {
  const cs = cities(state);
  const beds = TripBases.of(state);
  if (beds.length < 2) return cs;
  const list = beds.map((b) => ({ name: TripBases.label(b), from: b.from, to: b.to, area: b.area, q: TripBases.query(b), at: b.lat != null ? { lat: b.lat, lon: b.lon } : null }));
  // the last day has no night: a trip that ends in another city still moves there
  const end = cs[cs.length - 1];
  if (end && end.from === state.trip.days && end.name !== list[list.length - 1].area) list.push(end);
  return list;
}
// a rented car is the ride between all of them
const RENTAL = /השכרת (ה)?רכב|רכב (ה)?שכור|(איסוף|לקיחת) (ה)?רכב|car rental|rental car/i;

export function moves(state) {
  const cs = legs(state);
  const car = state.items.find((it) => it.category === 'נסיעה' && RENTAL.test(`${it.title || ''} ${it.note || ''}`)) || null;
  const out = [];
  for (let i = 1; i < cs.length; i++) {
    const a = cs[i - 1]; const b = cs[i];
    if (!a.name || !b.name || a.name === b.name) continue;
    const day = Math.max(b.from, 1);
    const lo = Math.min(a.to, day);
    // a ride on the move's day (or the evening before), not the flight from or to home
    const ride = state.items.find((it) => it.category === 'נסיעה' && it.day_number >= lo && it.day_number <= day
      && !TripTransit.isArrival(it) && !/תל אביב|נתב"ג|TLV/.test(`${it.title || ''} ${it.note || ''}`)) || null;
    const dist = km(a.at || whereIs(state, a.name), b.at || whereIs(state, b.name));
    const far = dist != null && dist >= FAR_KM;
    out.push({ from: a.name, to: b.name, fromQ: a.q, toQ: b.q, day, ride: ride || (car && !far && car.day_number <= day ? car : null), far });
  }
  return out;
}

// the whole reading: { pct, parts: [...], next }
export function readiness(state) {
  const { trip } = state;
  const parts = [];
  const dated = !!trip.start_date;
  parts.push({ key: 'dates', label: 'תאריכים', done: dated ? 1 : 0, total: 1, w: W.dates });

  const days = Math.max(+trip.days || 1, 1);
  const planned = new Set(state.items.filter((it) => it.category !== 'נסיעה').map((it) => it.day_number));
  parts.push({ key: 'route', label: 'המסלול', done: [...planned].filter((d) => d >= 1 && d <= days).length, total: days, w: W.route });

  const nights = TripModals.nightCount(state);
  const cover = TripModals.nightCoverage(state);
  const covered = Object.keys(cover).filter((n) => +n >= 1 && +n <= nights).length;
  if (nights >= 1) parts.push({ key: 'stay', label: 'לינה', unit: 'לילות', done: covered, total: nights, w: W.stay });

  const cs = cities(state);
  let out = null; let back = null;
  if (abroad(trip) && cs.length) {
    const last = trip.days;
    const rowsOn = (day) => state.items.filter((it) => it.day_number === day && isFlightRow(it));
    out = { day: 1, to: cs[0].name, rows: rowsOn(1) };
    out.closed = out.rows.some(flightClosed);
    back = { day: last, from: cs[cs.length - 1].name, rows: last > 1 ? rowsOn(last) : [] };
    back.closed = back.rows.some(flightClosed);
    parts.push({ key: 'flights', label: 'טיסות', done: (out.closed ? 1 : 0) + (back.closed ? 1 : 0), total: 2, w: W.flights });
  }

  const mv = moves(state);
  if (mv.length) parts.push({ key: 'moves', label: 'בין הערים', done: mv.filter((m) => m.ride).length, total: mv.length, w: W.moves });

  const list = typeof TripChecklist !== 'undefined' && TripChecklist.summary ? TripChecklist.summary() : null;
  if (list && list.total) parts.push({ key: 'list', label: 'לפני הטיול', done: list.done, total: list.total, w: W.list });

  const wsum = parts.reduce((s, p) => s + p.w, 0);
  const pct = Math.round(parts.reduce((s, p) => s + p.w * (p.total ? p.done / p.total : 0), 0) / wsum * 100);

  // the next thing to close
  let next = null;
  const leg = (f) => f.rows.find((it) => !TripTransit.isArrival(it)) || null;
  const run = TripModals.uncoveredRuns(state).find((r) => r.from <= nights) || null;
  const firstMove = mv.find((m) => !m.ride) || null;
  if (!dated) {
    next = { kind: 'dates', title: 'קובעים תאריכים לטיול', sub: 'ואז הכול נפתח לפי הימים', cta: 'לקביעה' };
  } else if (out && !out.closed && out.to) {
    next = { kind: 'flight', title: `טיסה ל${out.to}`, sub: dayWord(trip, 1), cta: 'למחירים',
      leg: leg(out), route: { from: HOME, to: out.to, day: 1 } };
  } else if (run) {
    const b = TripModals.blockOfNight(state, run.from);
    const city = (b && b.name) || trip.destination || '';
    // the stretch in that one city: the open nights there, not the rest of the trip's
    let to = run.from;
    while (to < run.to) {
      const nb = TripModals.blockOfNight(state, to + 1);
      if (!nb || nb.name !== city) break;
      to++;
    }
    const n = to - run.from + 1;
    const d1 = dateOf(trip, run.from); const d2 = dateOf(trip, to + 1);
    next = { kind: 'stay', title: city ? `לינה ב${city}` : 'איפה ישנים', sub: `${d1 && d2 ? `\u2066${dm(d1)}–${dm(d2)}\u2069 · ` : ''}${nightsWord(n)}`, // isolated: in a Hebrew line "20.2–22.2" reads backwards
      cta: 'לחיפוש', night: run.from };
  } else if (back && !back.closed && back.from && trip.days > 1) {
    next = { kind: 'flight', title: 'טיסה הביתה', sub: `מ${back.from} · ${dayWord(trip, trip.days)}`, cta: 'למחירים',
      leg: leg(back), route: { from: back.from, to: HOME, day: trip.days } };
  } else if (firstMove) {
    next = { kind: 'move', title: `מ${firstMove.from} ל${firstMove.to}`, sub: dayWord(trip, firstMove.day),
      cta: firstMove.far ? 'למחירים' : 'איך מגיעים', move: firstMove };
  } else if (list && list.next) {
    next = { kind: 'list', title: list.next.title, sub: `לפני הטיול · ${list.done}/${list.total}`, cta: 'לרשימה' };
  }
  return { pct: next ? Math.min(pct, 99) : 100, parts, next, out, back, moves: mv };
}

// ---------- the card ----------

function Ring({ pct }) {
  const R = 25; const C = 2 * Math.PI * R;
  return (
    <span class="rd-ring" role="img" aria-label={`מוכנים לטיול ב־${pct}%`}>
      <svg viewBox="0 0 60 60" aria-hidden="true">
        <circle cx="30" cy="30" r={R} class="rd-track" />
        <circle cx="30" cy="30" r={R} class="rd-fill" style={{ strokeDasharray: `${(C * pct / 100).toFixed(1)} ${C.toFixed(1)}` }} />
      </svg>
      <span class="rd-num"><b>{pct}</b><small>%</small></span>
    </span>
  );
}

// stroke icons, like the rest of the page (no emoji in the interface, Dec 19)
const svg = (...d) => <svg class="ic" viewBox="0 0 24 24" aria-hidden="true">{d.map((x, i) => <path d={x} key={i} />)}</svg>;
const PART_IC = {
  route: () => svg('M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15', 'M6 22a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM18 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z'),
  dates: () => svg('M8 2v4M16 2v4', 'M3 10h18', 'M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z'),
  stay: () => svg('M2 4v16', 'M2 8h18a2 2 0 0 1 2 2v10', 'M2 17h20', 'M6 8v9'),
  flights: () => svg('M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z'),
  moves: () => svg('M8 3h8a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3z', 'M5 10h14', 'm8 21 2-4', 'm16 21-2-4'),
  list: () => svg('M9 11l3 3L22 4', 'M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11'),
};

function Ready({ state, go, daysLeft }) {
  const r = readiness(state);
  const [open, setOpen] = useState(false);
  useEffect(() => { track('ready_view', { pct: r.pct, next: r.next ? r.next.kind : 'done' }); }, []);
  const n = r.next;
  const onNext = () => { track('ready_next', { kind: n.kind, pct: r.pct }); go(n); };
  const onPart = (p) => {
    track('ready_part', { part: p.key, pct: r.pct });
    go({ kind: `part:${p.key}`, part: p.key, r });
  };
  const toggle = () => { const on = !open; setOpen(on); if (on) track('ready_parts', { pct: r.pct }); };
  return (
    <section class={`rd glass${n ? '' : ' is-done'}${open ? ' is-open' : ''}`}>
      <div class="rd-row">
        <button type="button" class="rd-sum" aria-expanded={String(open)} onClick={toggle}>
          <Ring pct={r.pct} />
          <span class="rd-text">
            <small>{n ? 'מוכנים לטיול · הצעד הבא' : 'מוכנים לטיול'}</small>
            <b>{n ? n.title : 'הכול סגור, נשאר רק לארוז'}</b>
            <span class="rd-sub">{n ? n.sub : daysLeft}</span>
          </span>
        </button>
        {n ? <button type="button" class="rd-go" onClick={onNext}>{n.cta}</button> : null}
      </div>
      <div class="rd-parts" aria-hidden={String(!open)}>
        <div class="rd-parts-in">
          {r.parts.map((p) => {
            const full = p.done >= p.total;
            return (
              <button type="button" class={`rd-part${full ? ' is-full' : ''}`} key={p.key} tabIndex={open ? 0 : -1} onClick={() => onPart(p)}>
                <span class="rd-part-ic">{PART_IC[p.key]()}</span>
                <span class="rd-part-t">{p.label}</span>
                <span class="rd-bar" aria-hidden="true"><i style={{ width: `${Math.round(100 * p.done / p.total)}%` }} /></span>
                <span class="rd-part-n">{p.key === 'dates' ? (full ? '✓' : 'חסר') : `${p.done}/${p.total}`}</span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export const ready = (el, props) => mount(el, <Ready {...props} />);
