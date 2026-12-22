// The trip page's components. trip-tabs.js still decides which tabs exist and when they
// open (TripPages owns the history, the back gesture and the dock); the two tab pages
// that are pure pictures of the trip's state — חברים and תחבורה — are drawn here.
//
// They read the page's shared modules the way every other trip script does (TripModals
// for the money math and the icons, TripMoments for the reminders line), and every
// action still clicks the button trip.js already wires, so permissions, sign-up walls
// and the modals behind them behave exactly as on the classic page.
import { useState } from 'preact/hooks';
import { mount } from '../shared/mount';
import { IC } from './icons';
import { buildScreen } from './build';
import { TripTransit } from './transit';
import { ready, moves } from './ready';

// a leg's mode as a line icon, in the page's own stroke, not an emoji (19.12)
const LEG_PATHS = {
  '🚆': ['M8 3h8a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3z', 'M5 10h14', 'm8 21 2-4', 'm16 21-2-4'],
  '🚌': ['M7 3h10a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3z', 'M4 11h16', 'M7 21v-3', 'M17 21v-3'],
  '⛴️': ['M2 20c2 1 4 1 6 0s4-1 6 0 4 1 6 0', 'M4 16 3 11h18l-1 5', 'M12 4v7', 'M8 7h8'],
};
const legIcon = (emoji) => (LEG_PATHS[emoji]
  ? <svg class="ic" viewBox="0 0 24 24" aria-hidden="true">{LEG_PATHS[emoji].map((d) => <path d={d} key={d} />)}</svg>
  : IC.transport());

const PANELS_KEY = 'tm_tt_panels'; // { panelId: true|false } — folded or open, shared with trip-tabs.js
function panelMem() { try { return JSON.parse(localStorage.getItem(PANELS_KEY) || '{}') || {}; } catch { return {}; } }
const isOpen = (id, dflt) => { const m = panelMem(); return id in m ? !!m[id] : dflt; };
function remember(id, on) {
  const m = panelMem(); m[id] = !!on;
  try { localStorage.setItem(PANELS_KEY, JSON.stringify(m)); } catch { /* this visit only */ }
}

// A panel: a glass card whose head is one button — icon, title, the line that says what
// is inside, and a chevron. Folded, the summary line is the whole panel; the fold is
// remembered per panel across visits.
function Panel({ id, ic, title, sum = '', tone = '', open: dflt = true, children }) {
  const [open, setOpen] = useState(() => isOpen(id, dflt));
  const toggle = () => { const on = !open; setOpen(on); remember(id, on); };
  return (
    <section class={`tt-panel glass${tone ? ' tt-' + tone : ''}${open ? ' is-open' : ''}`} data-panel={id}>
      <button type="button" class="tt-head" aria-expanded={String(open)} onClick={toggle}>
        <span class="tt-ic">{ic}</span>
        <span class="tt-titles"><b>{title}</b><small class="tt-sum">{sum}</small></span>
        {IC.chev()}
      </button>
      <div class="tt-body">{children}</div>
    </section>
  );
}

// a button that does what the classic page's button of that id does
const press = (id) => document.getElementById(id)?.click();
const shown = (id) => { const el = document.getElementById(id); return !!el && el.style.display !== 'none'; };
function Act({ id, amber, children }) {
  return <button type="button" class={`btn ${amber ? 'btn-amber' : 'btn-ghost'} tt-btn`} data-click={id} onClick={() => press(id)}>{children}</button>;
}
const initials = (name) => String(name || '?').trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join('');
const first = (name) => String(name).split(' ')[0];
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

// ---------- חברים ----------
// who is coming, then the money: who owes whom first (the point of it), the budget only
// if someone set one, then the invite
function Friends({ state }) {
  const people = state.participants || [];
  const money = (n) => TripModals.fmt(n, TripModals.curOf(state));
  const mx = TripModals.computeMoney(state);
  const cap = state.budget ? +state.budget.total || 0 : 0;
  const spent = mx.spent;
  const pct = cap ? Math.min(100, Math.round((spent / cap) * 100)) : 0;
  const tone = cap && spent > cap ? 'over' : cap && spent >= cap * 0.8 ? 'warn' : '';
  const xfers = mx.transfers.slice(0, 3);
  const ofBudget = cap ? ` · ${pct}% מהתקציב` : '';
  const code = state.trip.share_code;
  // one orange button on the screen (docs/ux-rules.md R2): alone in the trip, the next
  // thing to do is to bring people in; once there are people, it is the shared money
  const solo = people.length <= 1;

  return (
    <div class="tp-inner tt-page">
      <Panel id="crew" ic={IC.friends()} title="מי בטיול"
        sum={people.length ? `${plural(people.length, 'מטייל', 'מטיילים')} · ${people.map((p) => first(p.name)).join(', ')}` : 'עוד אין משתתפים'}>
        <div class="tt-crew">
          {people.map((p) => (
            <span class="tt-person" key={p.id}>
              <span class="tt-ava">{initials(p.name)}</span>
              <span>{p.is_owner ? `${p.name} ` : p.name}{p.is_owner ? <em>מארגן/ת</em> : null}</span>
            </span>
          ))}
        </div>
        <div class="tt-actions">
          <Act id="participants-btn" amber={solo}>הזמנת חברים וניהול</Act>
        </div>
      </Panel>

      <Panel id="money" ic={IC.wallet()} title="מי חייב למי" tone={tone}
        sum={mx.transfers.length ? `${plural(mx.transfers.length, 'העברה', 'העברות')} לסגירה${ofBudget}`
          : mx.count ? `${money(spent)} · כולם מאוזנים${ofBudget}` : 'עוד אין הוצאות'}>
        {!mx.count
          ? <p class="tt-note">{people.length > 1 ? 'מי ששילם על משהו לכולם מוסיף אותו כאן — ואנחנו מחשבים מי מעביר כמה למי.' : 'כשיהיו עוד אנשים בטיול, מוסיפים כאן הוצאות ומקבלים מי חייב למי.'}</p>
          : xfers.length
            ? (
              <div class="tt-xfers">
                {xfers.map((t, i) => (
                  <div class="tt-xfer" key={i}><span><b>{first(t.from)}</b>{' ← '}<b>{first(t.to)}</b></span><b class="tt-xfer-amt">{money(t.amount)}</b></div>
                ))}
                {mx.transfers.length > xfers.length ? <p class="tt-note">ועוד {mx.transfers.length - xfers.length}…</p> : null}
              </div>
            )
            : <p class="tt-note">כולם מאוזנים 🎉 אף אחד לא חייב לאף אחד</p>}
        {cap ? (
          <>
            <div class={`tt-meter ${tone}`}><i style={{ width: `${pct}%` }} /></div>
            <div class="tt-meter-row"><span>הוצאתם <b>{money(spent)}</b></span><span>מתוך <b>{money(cap)}</b></span></div>
          </>
        ) : null}
        <div class="tt-actions">
          <Act id="expense-add-btn" amber={!solo}>+ הוספת הוצאה</Act>
          <Act id="budget-btn">{IC.wallet()}{` ${mx.count ? `כל ההוצאות (${mx.count})` : 'מי חייב למי'}`}</Act>
        </div>
      </Panel>

      {state.trip.is_draft ? null : (
        <Panel id="share" ic={IC.share()} title="שיתוף הטיול" sum={`קוד ${code} · וואטסאפ או קישור`} open={false}>
          <div class="tt-code" dir="ltr">#{code}</div>
          <div class="tt-actions">
            <Act id="wa-share" amber>שליחה בוואטסאפ</Act>
            <Act id="copy-link">העתקת קישור</Act>
          </div>
        </Panel>
      )}
    </div>
  );
}

// ---------- תחבורה ----------
// every flight, train and drive in the trip in one list, with the tickets (documents)
// and the reminders that ring before them
function Transport({ state, dayLabel, flightsOn, openFlights, openRoute, addItem, openStop }) {
  const money = (n) => TripModals.fmt(n, TripModals.curOf(state));
  const isFlight = (it) => TripModals.travelIcon(it) === '✈️';
  const legs = state.items.filter((it) => it.category === 'נסיעה')
    .sort((a, b) => a.day_number - b.day_number || String(a.time_label || '').localeCompare(String(b.time_label || '')));
  const byDay = new Map();
  for (const it of legs) { if (!byDay.has(it.day_number)) byDay.set(it.day_number, []); byDay.get(it.day_number).push(it); }
  const flights = legs.filter(isFlight).length;
  const sum = legs.length
    ? [flights ? plural(flights, 'טיסה', 'טיסות') : '', legs.length - flights ? plural(legs.length - flights, 'נסיעה', 'נסיעות') : ''].filter(Boolean).join(' · ')
    : 'עוד ריק';
  const docsN = +(document.querySelector('#docs-btn .ab-badge')?.textContent || 0) || 0;
  const momentsSum = typeof TripMoments !== 'undefined' ? TripMoments.moreDesc() : '';
  // a flight opens its prices; any other leg opens its stop, on the itinerary under this page
  const onLeg = (it) => { if (isFlight(it) && flightsOn()) openFlights(it); else openStop(it); };

  return (
    <div class="tp-inner tt-page">
      <Panel id="legs" ic={IC.transport()} title="טיסות ונסיעות" sum={sum}>
        {legs.length ? [...byDay].map(([day, its]) => (
          <div class="tt-legday" key={day}>
            <span class="tt-legdate">{dayLabel(day)}</span>
            {its.map((it) => (
              <button type="button" class={`tt-leg${isFlight(it) ? ' tt-flight' : ''}`} data-item={it.id} key={it.id} onClick={() => onLeg(it)}>
                <span class="tt-leg-ic">{legIcon(TripModals.travelIcon(it))}</span>
                <span class="tt-leg-t"><b>{it.title}</b>{it.note ? <small>{it.note}</small> : null}{isFlight(it) ? <em class="tt-leg-cta">מחירי טיסות ←</em> : null}</span>
                <span class="tt-leg-m">{it.time_label ? <b dir="ltr">{it.time_label}</b> : null}{+it.cost > 0 ? <small>{money(+it.cost)}</small> : null}</span>
              </button>
            ))}
          </div>
        )) : (
          <>
            <p class="tt-note">אין עדיין טיסות, רכבות או נסיעות במסלול. אפשר לבקש מצפי להוסיף אותן, או להוסיף תחנה מסוג נסיעה.</p>
            <FlightsLink trip={state.trip} flightsOn={flightsOn} openFlights={openFlights} />
          </>
        )}
      </Panel>
      <Moves state={state} dayLabel={dayLabel} flightsOn={flightsOn} openRoute={openRoute} addItem={addItem} openStop={openStop} />
      {shown('docs-btn') ? (
        <Panel id="tickets" ic={IC.doc()} title="כרטיסים ומסמכים" sum={docsN ? `${docsN} מסמכים שמורים במכשיר` : 'כרטיסי טיסה, דרכון, ביטוח'} open={false}>
          <p class="tt-note">כרטיסי עלייה למטוס, דרכונים, הזמנות וביטוח — נשמרים במכשיר הזה בלבד.</p>
          <div class="tt-actions"><Act id="docs-btn">{IC.doc()}{' פתיחת המסמכים'}</Act></div>
        </Panel>
      ) : null}
      {shown('moments-btn') ? (
        <Panel id="moments" ic={IC.bell()} title="תזכורות" sum={momentsSum} open={false}>
          <div class="tt-actions"><Act id="moments-btn">{IC.bell()}{' כל התזכורות'}</Act></div>
        </Panel>
      ) : null}
    </div>
  );
}

// ---------- בין הערים ----------
// The moves from one city of the trip to the next, each on its day. A move the itinerary
// already rides (a train, a flight, a drive on that day) shows that ride; one it doesn't
// offers the way to find it — far apart, the flights sheet on that route and day (and
// "שמירה בטיול" writes the flight onto the trip); close by, the public-transport route in
// Google Maps — and one tap to put the ride on that day of the itinerary.
function Moves({ state, dayLabel, flightsOn, openRoute, addItem, openStop }) {
  const list = moves(state);
  const [busy, setBusy] = useState(null);
  if (!list.length) return null;
  const done = list.filter((m) => m.ride).length;
  const dir = (m) => `https://www.google.com/maps/dir/?api=1&travelmode=transit&origin=${encodeURIComponent(m.fromQ || queryFor(state, m.from))}&destination=${encodeURIComponent(m.toQ || queryFor(state, m.to))}`;
  const add = async (m) => {
    if (!addItem || busy) return;
    setBusy(m.day + m.to);
    try {
      await addItem({ day_number: m.day, title: `${m.far ? 'טיסה' : 'נסיעה'} מ${m.from} ל${m.to}`, category: 'נסיעה' });
      TRIPMAKER.track?.('intercity_add', { far: m.far });
    } catch (e) { TripPages.toast(e.message || 'לא נשמר'); }
    setBusy(null);
  };
  return (
    <Panel id="moves" ic={IC.route()} title="בין הערים" sum={done === list.length ? `${plural(list.length, 'מעבר', 'מעברים')} · הכול במסלול` : `${done} מתוך ${list.length} במסלול`}>
      <div class="tt-moves">
        {list.map((m) => (
          <div class={`tt-move${m.ride ? ' is-set' : ''}`} key={`${m.day}-${m.to}`}>
            <div class="tt-move-t">
              <b>{`מ${m.from} ל${m.to}`}</b>
              <small>{shortDay(state, m.day)}</small>
            </div>
            {m.ride ? (
              <button type="button" class="tt-move-ride" onClick={() => openStop(m.ride)}>
                {IC.check()}{rideName(m)}
              </button>
            ) : (
              <div class="tt-move-acts">
                {m.far && flightsOn() && openRoute
                  ? <button type="button" class="tt-mini" onClick={() => { TRIPMAKER.track?.('intercity_flights', {}); openRoute({ from: m.from, to: m.to, day: m.day }); }}>{IC.transport()} טיסות</button>
                  : <a class="tt-mini" href={dir(m)} target="_blank" rel="noopener" onClick={() => TRIPMAKER.track?.('intercity_directions', { far: m.far })}>{IC.route()} איך מגיעים</a>}
                {addItem ? <button type="button" class="tt-mini" disabled={busy === m.day + m.to} onClick={() => add(m)}>+ למסלול</button> : null}
              </div>
            )}
          </div>
        ))}
      </div>
    </Panel>
  );
}
// "יום 6 · ב׳ 22.2" — the row's title already says where, so the day stays short
const WD = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'];
function shortDay(state, day) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(state.trip.start_date || ''));
  if (!m) return `יום ${day}`;
  const d = new Date(+m[1], +m[2] - 1, +m[3] + day - 1, 12);
  return `יום ${day} · ${WD[d.getDay()]} ${d.getDate()}.${d.getMonth() + 1}`;
}
// the ride, without the "מטוקיו לקיוטו" the row's title already says
const rideName = (m) => String(m.ride.title || '').replace(new RegExp(`\\s*מ${m.from}\\s*ל${m.to}\\s*$`), '').trim() || m.ride.title;
const queryFor = (state, name) => {
  const d = (state.trip.destinations || []).find((x) => x && x.name === name);
  return (d && d.query) || [name, d && d.country].filter(Boolean).join(', ');
};

// An empty transport list still gives one way forward: the flights from Israel to the
// first destination on the trip's dates — searched right here (trip-flights.js), with
// Google Flights as the way out when that sheet isn't on the page.
function FlightsLink({ trip, flightsOn, openFlights }) {
  const dests = Array.isArray(trip.destinations) ? trip.destinations.filter((d) => d && d.name) : [];
  const to = dests[0]?.name || trip.destination;
  if (!to) return null;
  if (flightsOn()) {
    return <div class="tt-actions"><button type="button" class="btn btn-amber tt-btn" data-flights onClick={() => openFlights(null)}>{IC.transport()}{` חיפוש טיסות ל${to}`}</button></div>;
  }
  const from = trip.start_date ? ` on ${String(trip.start_date).slice(0, 10)}` : '';
  const q = encodeURIComponent(`flights from TLV to ${to}${from}`);
  return <div class="tt-actions"><a class="btn btn-amber tt-btn" href={`https://www.google.com/travel/flights?q=${q}&hl=iw&curr=ILS`} target="_blank" rel="noopener">{IC.transport()}{` חיפוש טיסות ל${to}`}</a></div>;
}

window.TripTransit = TripTransit;

window.TripUI = {
  // the screen while צפי builds the trip, and the deck of places in it (build.jsx)
  buildScreen,
  friends: (el, props) => mount(el, <Friends {...props} />),
  transport: (el, props) => mount(el, <Transport {...props} />),
  // "מוכנים לטיול" and the next thing to close, on the itinerary's first screen (ready.jsx)
  ready,
};
