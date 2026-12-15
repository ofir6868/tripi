// A leg of transit — a flight, a train, a bus, a ferry — opens its own sheet, not a
// stop's. A stop has a place; a leg has two ends, a clock at each, a number, a seat and
// a ticket. The details live in `item.transit` (lib/transit.js cleans them); the row in
// the itinerary stays the row it was (category 'נסיעה', its day and its hour), so
// everything that already reads the itinerary keeps working.
//
// The ticket itself never leaves the phone: it is one more document in the trip's
// מסמכים (trip-docs.js, IndexedDB on this device), and the leg keeps only its name and
// size to find it again. That is also why a shared trip shows no tickets at all.
import { useState, useRef, useEffect } from 'preact/hooks';
import { mount } from '../shared/mount';

export const MODES = [
  { key: 'flight', ic: '✈️', name: 'טיסה' },
  { key: 'train', ic: '🚆', name: 'רכבת' },
  { key: 'bus', ic: '🚌', name: 'אוטובוס' },
  { key: 'ferry', ic: '⛴️', name: 'מעבורת' },
];
const ICON_MODE = { '✈️': 'flight', '🚆': 'train', '🚌': 'bus', '⛴️': 'ferry' };
const WORDS = {
  flight: { carrier: 'חברת תעופה', number: 'מספר טיסה', where: 'טרמינל', seat: 'מושב', dep: 'המראה', arr: 'נחיתה', ph: 'LY 81' },
  train: { carrier: 'מפעיל', number: 'מספר רכבת', where: 'רציף', seat: 'קרון ומושב', dep: 'יציאה', arr: 'הגעה', ph: 'ICE 123' },
  bus: { carrier: 'חברה', number: 'קו', where: 'רציף', seat: 'מושב', dep: 'יציאה', arr: 'הגעה', ph: '405' },
  ferry: { carrier: 'חברה', number: 'הפלגה', where: 'מזח', seat: 'תא / מושב', dep: 'הפלגה', arr: 'הגעה', ph: '' },
};

const travelIcon = (it) => (typeof TripModals !== 'undefined' ? TripModals.travelIcon(it) : '');
// a leg: an item that carries transit details, or a travel row whose icon is a plane,
// a train, a bus or a ferry (a taxi or a drive stays a stop)
export const isLeg = (it) => !!it && (!!it.transit || (it.category === 'נסיעה' && !!ICON_MODE[travelIcon(it)]));
export const modeOf = (it) => it?.transit?.mode || ICON_MODE[travelIcon(it)] || 'flight';
const isArrival = (it) => it?.category === 'נסיעה' && /^\s*(נחיתה|הגעה|landing|arriv)/i.test(it.title || '');

// the day's arrival row that belongs to a departure ("טיסה ל…" then "נחיתה ב…")
export function arrivalOf(items, it) {
  const day = items.filter((x) => x.day_number === it.day_number);
  const i = day.indexOf(it);
  const next = day[i + 1];
  return next && isArrival(next) ? next : null;
}
// and the other way: an arrival row opens the leg it ends
export function legFor(items, it) {
  if (!isArrival(it) || it.transit) return it;
  const day = items.filter((x) => x.day_number === it.day_number);
  const i = day.indexOf(it);
  for (let j = i - 1; j >= 0; j--) {
    if (isLeg(day[j]) && !isArrival(day[j])) return day[j];
    if (day[j].category !== 'נסיעה') break;
  }
  return it;
}

const hhmm = (v) => (/^\d{1,2}:\d{2}$/.test(String(v || '').trim()) ? String(v).trim().padStart(5, '0') : '');
const blankEnd = () => ({ code: '', name: '', where: '', lat: null, lon: null });

// A leg that never had details is read from what the row already says: the mode from
// its icon, the airports from its title ("טיסה מבנגקוק לצ'יאנג מאי"), the hour from its
// time, the landing hour from the arrival row under it.
function draftFrom(items, it) {
  const t = it.transit || {};
  const d = {
    mode: modeOf(it),
    from: { ...blankEnd(), ...(t.from || {}) },
    to: { ...blankEnd(), ...(t.to || {}) },
    dep: t.dep || hhmm(it.time_label),
    arr: t.arr || '',
    arr_days: t.arr_days || 0,
    carrier: t.carrier || '', number: t.number || '', booking: t.booking || '',
    seat: t.seat || '', baggage: t.baggage || '', notes: t.notes || '',
    tickets: Array.isArray(t.tickets) ? t.tickets : [],
    cost: it.cost == null ? '' : String(+it.cost),
  };
  if (!it.transit) {
    const arr = arrivalOf(items, it);
    if (arr) d.arr = hhmm(arr.time_label);
    if (d.mode === 'flight' && typeof TripFlights !== 'undefined') {
      const leg = TripFlights.parseLeg(it.title, it.note) || {};
      let { from, to } = leg;
      if (!to) {
        const m = /(?:^|\s)ל([^\s].*)$/.exec(String(it.title || '').replace(/^\S*\s*/, ' '));
        if (m) to = TripFlights.airportFor(m[1], it.note);
      }
      if (!to && arr) {
        const m = /^\s*(?:נחיתה|הגעה)\s+ב?(.+)$/.exec(arr.title || '');
        if (m) to = TripFlights.airportFor(m[1], arr.note);
      }
      const asEnd = (a) => (a ? { ...blankEnd(), code: a.code, name: a.city, lat: a.lat, lon: a.lon } : null);
      if (from) d.from = asEnd(from);
      if (to) d.to = asEnd(to);
    }
  }
  return d;
}

// ---------- one end of the leg: a code (airport) or a name (station, port) ----------
function EndField({ label, value, mode, onChange, readOnly, whereLabel }) {
  const [q, setQ] = useState(null); // null: not typing
  const [open, setOpen] = useState(false);
  const flight = mode === 'flight' && typeof AIRPORTS !== 'undefined';
  const shownText = q !== null ? q : (flight ? (value.code ? `${value.name || ''} (${value.code})`.trim() : value.name) : value.name) || '';
  const hits = flight && open && q ? AIRPORTS.search(q, 5) : [];
  const pick = (a) => {
    onChange({ ...value, code: a.code, name: a.city, lat: a.lat, lon: a.lon });
    setQ(null); setOpen(false);
  };
  if (readOnly) {
    return (
      <div class="tr-end">
        <span class="tr-end-l">{label}</span>
        <b class="tr-code" dir="ltr">{value.code || '—'}</b>
        <span class="tr-end-n">{value.name || ''}{value.where ? ` · ${whereLabel} ${value.where}` : ''}</span>
      </div>
    );
  }
  return (
    <div class="tr-end">
      <span class="tr-end-l">{label}</span>
      <b class="tr-code" dir="ltr" aria-hidden="true">{value.code || (mode === 'flight' ? '···' : '')}</b>
      <div class="tr-pick">
        <input type="text" class="tr-in" value={shownText} maxLength={80} autocomplete="off"
          placeholder={flight ? 'עיר או קוד שדה' : mode === 'ferry' ? 'נמל' : 'תחנה'}
          onFocus={(e) => { setOpen(true); if (q === null) { setQ(''); e.currentTarget.value = ''; } }}
          onInput={(e) => {
            const v = e.currentTarget.value;
            setQ(v);
            if (!flight) onChange({ ...value, name: v, code: '' });
          }}
          onBlur={() => setTimeout(() => {
            setOpen(false);
            if (flight && q) {
              const exact = AIRPORTS.exact ? AIRPORTS.exact(q) : null;
              if (exact) pick(exact); else setQ(null);
            } else setQ(null);
          }, 160)} />
        {hits.length ? (
          <ul class="tr-hits" role="listbox">
            {hits.map((a) => (
              <li key={a.code}><button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => pick(a)}>
                <b dir="ltr">{a.code}</b><span>{AIRPORTS.label(a)}</span><small>{a.country}</small>
              </button></li>
            ))}
          </ul>
        ) : null}
      </div>
      <input type="text" class="tr-in tr-where" value={value.where || ''} maxLength={40} placeholder={whereLabel}
        aria-label={`${whereLabel} — ${label}`} onInput={(e) => onChange({ ...value, where: e.currentTarget.value })} />
    </div>
  );
}

function Field({ label, value, onInput, ph = '', dir, type = 'text', mode, max = 40, wide }) {
  return (
    <label class={`tr-f${wide ? ' wide' : ''}`}>
      <span>{label}</span>
      <input type={type} class="tr-in" value={value} placeholder={ph} dir={dir} maxLength={max}
        inputMode={mode} autocomplete="off" onInput={(e) => onInput(e.currentTarget.value)} />
    </label>
  );
}

// ---------- the ticket: a file on this phone, found again by name and size ----------
function Tickets({ list, canEdit, ctx, onAdd, onRemove }) {
  const [docs, setDocs] = useState([]);
  const [busy, setBusy] = useState(false);
  const input = useRef(null);
  const key = list.map((t) => `${t.name}|${t.size}`).join(',');
  useEffect(() => {
    let off = false;
    if (!list.length) { setDocs([]); return undefined; }
    (async () => {
      if (window.TripLate && !TripLate.done) await TripLate.start();
      if (typeof TripDocs === 'undefined') return;
      const found = await TripDocs.find(ctx, list.map((t) => t.name)).catch(() => []);
      if (!off) setDocs(found.filter((d) => list.some((t) => t.name === d.name && (!t.size || t.size === d.size))));
    })();
    return () => { off = true; };
  }, [key]);
  const open = (d) => {
    const url = URL.createObjectURL(d.blob);
    if (/^image\//.test(d.type)) TRIPMAKER.openLightbox(url);
    else window.open(url, '_blank', 'noopener');
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  };
  const choose = async (e) => {
    const f = e.currentTarget.files && e.currentTarget.files[0];
    e.currentTarget.value = '';
    if (!f) return;
    setBusy(true);
    try {
      if (window.TripLate && !TripLate.done) await TripLate.start();
      if (typeof TripDocs === 'undefined') throw new Error('docs');
      await TripDocs.stash(ctx, f);
      onAdd({ name: f.name.slice(0, 120), size: f.size });
    } catch { TripPages?.toast?.('לא הצלחנו לשמור את הכרטיס במכשיר'); }
    setBusy(false);
  };
  if (!canEdit && !list.length) return null;
  const missing = list.length - docs.length;
  return (
    <div class="tr-tix">
      <div class="tr-sec">כרטיס</div>
      <div class="tr-tix-row">
        {docs.map((d) => (
          <div class="tr-tik" key={d.id}>
            <button type="button" class="tr-tik-open" onClick={() => open(d)} aria-label={`פתיחת ${d.name}`}>
              {d.thumb ? <img src={d.thumb} alt="" /> : <span class="tr-tik-pdf">PDF</span>}
            </button>
            {canEdit ? <button type="button" class="tr-tik-x" aria-label="הסרה מהנסיעה" onClick={() => onRemove(d.name)}>✕</button> : null}
          </div>
        ))}
        {canEdit ? (
          <button type="button" class="tr-tik-add" disabled={busy} onClick={() => input.current?.click()}>
            <span aria-hidden="true">＋</span>{busy ? 'שומר…' : 'צירוף כרטיס'}
          </button>
        ) : null}
        <input ref={input} type="file" accept="image/*,application/pdf" hidden onChange={choose} />
      </div>
      <p class="tr-note">{missing > 0 ? 'הכרטיס שמור במכשיר אחר. ' : ''}הכרטיס נשמר רק בטלפון הזה, ונפתח גם בלי אינטרנט.</p>
    </div>
  );
}

function TransitSheet({ ctx, item, close }) {
  const items = ctx.state.items;
  const [d, setD] = useState(() => draftFrom(items, item));
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');
  const set = (k) => (v) => setD((x) => ({ ...x, [k]: v }));
  const w = WORDS[d.mode];
  const canEdit = !!ctx.canEdit;
  const flightsOn = d.mode === 'flight' && typeof TripFlights !== 'undefined' && canEdit;

  const payload = () => ({
    mode: d.mode,
    from: d.from, to: d.to, dep: d.dep, arr: d.arr, arr_days: d.arr_days,
    carrier: d.carrier, number: d.number, booking: d.booking, seat: d.seat,
    baggage: d.baggage, notes: d.notes, tickets: d.tickets,
  });
  const save = async (extra = {}, { quiet = false } = {}) => {
    setSaving(true); setErr('');
    try {
      const patch = { transit: payload(), ...extra };
      if (d.dep && d.dep !== hhmm(item.time_label)) patch.time_label = d.dep;
      const cost = d.cost === '' ? null : +d.cost;
      if (Number.isFinite(cost) || cost === null) { if ((item.cost == null ? null : +item.cost) !== cost) patch.cost = cost; }
      await ctx.saveItem(item, patch);
      if (!quiet) close();
    } catch (e) { setErr(e?.message || 'השמירה נכשלה'); }
    setSaving(false);
  };
  // a ticket added or removed is saved straight away: it is on the phone already, and a
  // sheet closed without "שמירה" must not leave a file the leg doesn't know about
  const tickets = (next) => { setD((x) => ({ ...x, tickets: next })); };
  useEffect(() => {
    const same = JSON.stringify(d.tickets) === JSON.stringify((item.transit && item.transit.tickets) || []);
    if (!same && canEdit) save({}, { quiet: true });
  }, [JSON.stringify(d.tickets)]);

  const day = ctx.dayDate ? ctx.dayDate(item.day_number) : null;
  const dayTxt = day ? day.toLocaleDateString('he-IL', { weekday: 'long', day: 'numeric', month: 'long' }) : '';
  const mode = MODES.find((m) => m.key === d.mode);

  return (
    <div class="tr-sheet">
      <div class="sm-day">{mode.name} · יום {item.day_number}{dayTxt ? ` · ${dayTxt}` : ''}</div>
      {canEdit ? (
        <div class="seg seg-sm seg-quiet tr-modes" role="radiogroup" aria-label="סוג הנסיעה">
          {MODES.map((m) => (
            <button type="button" role="radio" aria-checked={m.key === d.mode} class={m.key === d.mode ? 'active' : ''} key={m.key}
              onClick={() => setD((x) => ({ ...x, mode: m.key }))}>{m.ic} {m.name}</button>
          ))}
        </div>
      ) : <h2 class="sm-title">{mode.ic} {item.title}</h2>}

      <div class="tr-route">
        <EndField label="מ" value={d.from} mode={d.mode} readOnly={!canEdit} whereLabel={w.where} onChange={set('from')} />
        <div class="tr-mid" aria-hidden="true"><span class="tr-line" /><span class="tr-ic">{mode.ic}</span></div>
        <EndField label="אל" value={d.to} mode={d.mode} readOnly={!canEdit} whereLabel={w.where} onChange={set('to')} />
      </div>

      <div class="tr-times">
        <label class="tr-f"><span>{w.dep}</span>
          <input type="time" class="tr-in tr-t" value={d.dep} disabled={!canEdit} onInput={(e) => set('dep')(e.currentTarget.value)} /></label>
        <label class="tr-f"><span>{w.arr}</span>
          <input type="time" class="tr-in tr-t" value={d.arr} disabled={!canEdit} onInput={(e) => set('arr')(e.currentTarget.value)} /></label>
        <button type="button" class={`tr-plus${d.arr_days ? ' on' : ''}`} disabled={!canEdit} aria-pressed={!!d.arr_days}
          title="מגיעים למחרת" onClick={() => set('arr_days')(d.arr_days ? 0 : 1)}>+1</button>
      </div>
      <p class="tr-note">שעות מקומיות, כמו בכרטיס.</p>

      <div class="tr-grid">
        <Field label={w.carrier} value={d.carrier} onInput={set('carrier')} max={60} />
        <Field label={w.number} value={d.number} onInput={set('number')} ph={w.ph} dir="ltr" max={20} />
        <Field label="קוד הזמנה" value={d.booking} onInput={set('booking')} dir="ltr" max={20} />
        <Field label={w.seat} value={d.seat} onInput={set('seat')} dir="ltr" max={20} />
        {d.mode === 'flight' ? <Field label="כבודה" value={d.baggage} onInput={set('baggage')} ph="מזוודה 23 ק״ג" max={60} /> : null}
        <Field label="מחיר" value={d.cost} onInput={set('cost')} type="number" mode="decimal" max={10} />
        <Field label="הערות" value={d.notes} onInput={set('notes')} max={300} wide />
      </div>

      <Tickets list={d.tickets} canEdit={canEdit} ctx={ctx}
        onAdd={(t) => tickets([...d.tickets.filter((x) => x.name !== t.name), t].slice(-4))}
        onRemove={(name) => tickets(d.tickets.filter((x) => x.name !== name))} />

      {flightsOn ? (
        <button type="button" class="tr-link" onClick={() => { close(); TripFlights.open({ ctx: { state: ctx.state, canEdit: ctx.canEdit, saveItem: ctx.saveItem }, item }); }}>
          מחירי טיסות לקטע הזה ←
        </button>
      ) : null}

      {err ? <div class="form-error">{err}</div> : null}
      {canEdit ? (
        <div class="sm-foot">
          <button type="button" class="btn btn-amber se-save" disabled={saving} onClick={() => save()}>{saving ? 'שומר…' : 'שמירה'}</button>
          <button type="button" class="btn btn-ghost" onClick={() => { close(); ctx.openAsStop && ctx.openAsStop(item); }}>עריכה כתחנה</button>
        </div>
      ) : null}
    </div>
  );
}

// ---------- the bridge: the page's scripts open a leg through here ----------
let wrap = null;
function sheetEl() {
  if (wrap) return wrap;
  wrap = document.createElement('div');
  wrap.id = 'transit-modal';
  wrap.className = 'modal-backdrop sheet';
  wrap.innerHTML = '<div class="modal glass modal-stop modal-transit" role="dialog" aria-modal="true" aria-label="פרטי הנסיעה"><div class="sheet-grab" aria-hidden="true"></div><button class="modal-close" aria-label="סגירה">✕</button><div class="tr-body"></div></div>';
  document.body.appendChild(wrap);
  wrap.querySelector('.modal-close').onclick = () => closeSheet();
  wrap.addEventListener('click', (e) => { if (e.target === wrap) closeSheet(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && wrap.classList.contains('open')) closeSheet(); });
  return wrap;
}
function closeSheet() {
  if (!wrap) return;
  wrap.classList.remove('open');
  setTimeout(() => { if (!wrap.classList.contains('open')) mount(wrap.querySelector('.tr-body'), null); }, 350);
}
function open(ctx, it) {
  const leg = legFor(ctx.state.items, it);
  const el = sheetEl();
  mount(el.querySelector('.tr-body'), null); // a fresh draft for every open
  mount(el.querySelector('.tr-body'), <TransitSheet ctx={ctx} item={leg} close={closeSheet} key={leg.id} />);
  el.classList.add('open');
  TRIPMAKER.track?.('transit_open', { mode: modeOf(leg), filled: !!leg.transit });
}

// one line for the itinerary row: "08:00 TLV → 14:30 BKK" (+1 when it lands tomorrow)
function routeLine(it) {
  const t = it && it.transit;
  if (!t) return '';
  const a = (e) => (e ? e.code || e.name || '' : '');
  const left = [t.dep, a(t.from)].filter(Boolean).join(' ');
  const right = [t.arr ? `${t.arr}${t.arr_days ? ` +${t.arr_days}` : ''}` : '', a(t.to)].filter(Boolean).join(' ');
  return left || right ? `${left || '…'} → ${right || '…'}` : '';
}

export const TripTransit = { isLeg, modeOf, open, close: closeSheet, arrivalOf, legFor, routeLine, isArrival };
