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
  flight: { carrier: 'חברת תעופה', number: 'מספר טיסה', where: 'טרמינל', seat: 'מושב', dep: 'המראה', arr: 'נחיתה' },
  train: { carrier: 'מפעיל', number: 'מספר רכבת', where: 'רציף', seat: 'קרון ומושב', dep: 'יציאה', arr: 'הגעה' },
  bus: { carrier: 'חברה', number: 'קו', where: 'רציף', seat: 'מושב', dep: 'יציאה', arr: 'הגעה' },
  ferry: { carrier: 'חברה', number: 'הפלגה', where: 'מזח', seat: 'תא / מושב', dep: 'הפלגה', arr: 'הגעה' },
};

const travelIcon = (it) => (typeof TripModals !== 'undefined' ? TripModals.travelIcon(it) : '');
// a leg: an item that carries transit details, or a travel row whose icon is a plane,
// a train, a bus or a ferry (a taxi or a drive stays a stop)
export const isLeg = (it) => !!it && (!!it.transit || (it.category === 'נסיעה' && !!ICON_MODE[travelIcon(it)]));
export const modeOf = (it) => it?.transit?.mode || ICON_MODE[travelIcon(it)] || 'flight';
const isArrival = (it) => it?.category === 'נסיעה' && /^\s*(נחיתה|הגעה|landing|arriv)/i.test(it.title || '');

// the day's arrival row that belongs to a departure ("טיסה ל…" then "נחיתה ב…")
// the "נחיתה ב…" row a leg ends in: the first arrival after it that day, before any other
// leg (a stop can sit between them when its hour was written earlier than the landing)
export function arrivalOf(items, it) {
  const day = items.filter((x) => x.day_number === it.day_number);
  for (let j = day.indexOf(it) + 1; j < day.length; j++) {
    if (isArrival(day[j])) return day[j];
    if (isLeg(day[j])) return null;
  }
  return null;
}
// and the other way: an arrival row opens the leg it ends
export function legFor(items, it) {
  if (!isArrival(it) || it.transit) return it;
  const day = items.filter((x) => x.day_number === it.day_number);
  const i = day.indexOf(it);
  for (let j = i - 1; j >= 0; j--) {
    if (isLeg(day[j]) && !isArrival(day[j])) return day[j];
    if (isArrival(day[j])) break;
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

// an hour as the ticket prints it (24h, "06:10", whatever the phone's locale), with the
// phone's own wheel picker under it: the native input is see-through and takes the tap
function Clock({ value, disabled, onChange }) {
  const v = /^\d{2}:\d{2}/.test(value || '') ? value.slice(0, 5) : '';
  return (
    <div class={'tr-t tr-clockv' + (v ? '' : ' empty')} dir="ltr">
      {v || '--:--'}
      <input type="time" step="60" value={v} disabled={disabled} aria-label="שעה"
        onInput={(e) => onChange((e.currentTarget.value || '').slice(0, 5))} />
    </div>
  );
}

// the airline a flight number names — enough of the ones Israelis fly to say it in words
const AIRLINES = {
  LY: 'אל על', IZ: 'ארקיע', '6H': 'ישראייר', W6: 'וויז אייר', W4: 'וויז אייר', FR: 'ריינאייר', U2: 'איזיג׳ט',
  TK: 'טורקיש', PC: 'פגסוס', LH: 'לופטהנזה', OS: 'אוסטריאן', LX: 'סוויס', BA: 'בריטיש איירווייז', AF: 'אייר פראנס',
  KL: 'KLM', AZ: 'ITA', IB: 'איבריה', VY: 'וואלינג', UX: 'אייר אירופה', A3: 'אגיאן', SN: 'בריסל', LO: 'לוט',
  DY: 'נורוויג׳ן', SK: 'SAS', AY: 'פינאייר', EK: 'אמירייטס', FZ: 'פליידובאי', EY: 'אתיחאד', QR: 'קטאר', GF: 'גלף אייר',
  ET: 'אתיופיאן', MS: 'אג׳יפטאייר', RJ: 'רויאל ג׳ורדניאן', AI: 'אייר אינדיה', TG: 'תאי', FD: 'תאי אייר אסיה', AK: 'אייר אסיה',
  VN: 'וייטנאם איירליינס', CX: 'קת׳יי פסיפיק', SQ: 'סינגפור', CA: 'אייר צ׳יינה', MU: 'צ׳יינה איסטרן', CZ: 'צ׳יינה סאות׳רן',
  HU: 'היינאן', NH: 'ANA', JL: 'JAL', KE: 'קוריאן אייר', OZ: 'אסיאנה', UA: 'יונייטד', DL: 'דלתא', AA: 'אמריקן',
  AC: 'אייר קנדה', B6: 'ג׳טבלו', LA: 'LATAM', AV: 'אוויאנקה', CM: 'קופה', QF: 'קוואנטס', NZ: 'אייר ניו זילנד', TP: 'TAP',
  EI: 'אר לינגוס', EW: 'יורווינגס', HV: 'טרנסאוויה', TO: 'טרנסאוויה', BT: 'airBaltic', RO: 'טרום', FB: 'בולגריה אייר',
  JU: 'אייר סרביה', OU: 'קרואטיה', H4: 'HiSky', '5F': 'פליי וואן', OA: 'אולימפיק', CY: 'סייפרוס', VS: 'וירג׳ין',
};
const airlineOf = (number) => {
  const m = /^\s*([A-Z0-9]{2})\s*\d/i.exec(number || '');
  return m ? AIRLINES[m[1].toUpperCase()] || '' : '';
};
const mins = (t) => (/^\d{2}:\d{2}$/.test(t || '') ? +t.slice(0, 2) * 60 + +t.slice(3) : null);
// lands "tomorrow" when the landing hour is earlier than the takeoff hour — a guess that
// only misses on a flight longer than a day or one that crosses back over the date line
const nextDay = (dep, arr) => (mins(dep) != null && mins(arr) != null && mins(arr) < mins(dep) ? 1 : 0);

// ---------- one end of the leg: its code big, its city small; a tap edits it in place ----------
function End({ value, mode, canEdit, onChange, side }) {
  const [edit, setEdit] = useState(false);
  const [q, setQ] = useState('');
  const flight = mode === 'flight' && typeof AIRPORTS !== 'undefined';
  const hits = flight && q ? AIRPORTS.search(q, 5) : [];
  const done = () => { setEdit(false); setQ(''); };
  if (edit) {
    return (
      <div class={`tr-end editing ${side}`}>
        <input type="text" class="tr-in" value={q} maxLength={80} autocomplete="off" autoFocus
          placeholder={flight ? 'עיר או קוד שדה' : mode === 'ferry' ? 'נמל' : 'תחנה'}
          onInput={(e) => setQ(e.currentTarget.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') done();
            if (e.key === 'Enter') { e.preventDefault(); if (hits[0]) { const a = hits[0]; onChange({ ...value, code: a.code, name: a.city, lat: a.lat, lon: a.lon }); } else if (!flight && q.trim()) onChange({ ...value, code: '', name: q.trim() }); done(); }
          }}
          onBlur={() => setTimeout(() => { if (!flight && q.trim()) onChange({ ...value, code: '', name: q.trim() }); done(); }, 180)} />
        {hits.length ? (
          <ul class="tr-hits" role="listbox">
            {hits.map((a) => (
              <li key={a.code}><button type="button" onMouseDown={(e) => e.preventDefault()}
                onClick={() => { onChange({ ...value, code: a.code, name: a.city, lat: a.lat, lon: a.lon }); done(); }}>
                <b dir="ltr">{a.code}</b><span>{AIRPORTS.label(a)}</span><small>{a.country}</small>
              </button></li>
            ))}
          </ul>
        ) : null}
      </div>
    );
  }
  const big = value.code || (mode === 'flight' ? '' : value.name);
  const small = value.code ? value.name : '';
  return (
    <button type="button" class={`tr-end ${side}${big ? '' : ' empty'}`} disabled={!canEdit} onClick={() => setEdit(true)}
      aria-label={side === 'from' ? 'מאיפה' : 'לאן'}>
      <b class="tr-code" dir={value.code ? 'ltr' : undefined}>{big || (side === 'from' ? 'מאיפה?' : 'לאן?')}</b>
      <span class="tr-city">{small || ' '}</span>
    </button>
  );
}

// ---------- the ticket: a file on this phone, found again by name and size ----------
// ---------- a ticket's copy for the trip's people (routes/trip-files.js) ----------
// The file stays on this phone (trip-docs.js, opens without signal) and a copy goes to
// the server for everyone who edits the trip. A photo is shrunk first: a ticket reads
// fine at 2000px, and the free database has room for a lot more of them that way.
const MAX_UP = 3.4 * 1024 * 1024;
async function shrink(file) {
  if (!/^image\//.test(file.type) || file.size < 900 * 1024) return file;
  try {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, 2000 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    bmp.close?.();
    const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.85));
    return blob && blob.size < file.size ? blob : file;
  } catch { return file; }
}
const filesUrl = (ctx, id) => `/api/trips/code/${ctx.trip.share_code}/files${id ? `/${id}` : ''}`;
const authHeaders = () => (TRIPMAKER.token ? { Authorization: 'Bearer ' + TRIPMAKER.token } : {});
async function upload(ctx, file, name) {
  const body = await shrink(file);
  if (body.size > MAX_UP) return null;
  const res = await fetch(`${filesUrl(ctx)}?name=${encodeURIComponent(name)}`, {
    method: 'POST', body, headers: { 'Content-Type': body.type || file.type || 'application/octet-stream', ...authHeaders() },
  });
  if (!res.ok) return null;
  const r = await res.json().catch(() => null);
  return r && r.id ? r.id : null;
}
// A ticket this page holds in memory as well, for a browser that won't keep files on the
// phone (Safari's private mode refuses them): the ticket still shows and opens there, and
// the next visit fetches it again.
const mem = new Map();
const memKey = (ctx, name) => `${ctx.trip.share_code}:${name}`;
function keep(ctx, f) {
  const d = { id: 'm:' + f.name, name: f.name, type: f.type, size: f.size, blob: f,
    thumb: /^image\//.test(f.type) ? URL.createObjectURL(f) : null };
  mem.set(memKey(ctx, f.name), d);
  return d;
}
// the server's copy, kept on this phone from then on
async function fetchDown(ctx, t) {
  const res = await fetch(filesUrl(ctx, t.file), { headers: authHeaders() });
  if (!res.ok) return null;
  const blob = await res.blob();
  const f = new File([blob], t.name, { type: blob.type || 'application/octet-stream' });
  keep(ctx, f);
  await TripDocs.stash(ctx, f).catch(() => false);
  return f;
}
const sameDoc = (t, d) => t.name === d.name && (!t.size || t.size === d.size || !!t.file);

// Tickets added before they had a server copy (or by צפי from a chat upload, which keeps
// the file on the phone that sent it) go up from the phone that has them, quietly, the
// next time the trip opens there — then every member sees them.
export async function syncTickets(ctx) {
  if (!ctx || !ctx.canEdit || !TRIPMAKER.user) return;
  const legs = (ctx.state.items || []).filter((it) => it.transit && Array.isArray(it.transit.tickets)
    && it.transit.tickets.some((t) => !t.file));
  if (!legs.length) return;
  if (window.TripLate && !TripLate.done) await TripLate.start();
  if (typeof TripDocs === 'undefined') return;
  for (const it of legs) {
    let changed = false;
    const tickets = [];
    for (const t of it.transit.tickets) {
      if (t.file) { tickets.push(t); continue; }
      const [d] = (await TripDocs.find(ctx, [t.name]).catch(() => [])).filter((x) => sameDoc(t, x));
      const id = d ? await upload(ctx, d.blob, t.name).catch(() => null) : null;
      if (id) changed = true;
      tickets.push(id ? { ...t, size: t.size || d.size, file: id } : t);
    }
    if (changed) await ctx.saveItem(it, { transit: { ...it.transit, tickets } }).catch(() => {});
  }
}

function Tickets({ list, canEdit, ctx, onAdd, onRemove }) {
  const [docs, setDocs] = useState([]);
  const [busy, setBusy] = useState(false);
  const [missing, setMissing] = useState(false);
  const input = useRef(null);
  const key = list.map((t) => `${t.name}|${t.size}|${t.file || ''}`).join(',');
  useEffect(() => {
    let off = false;
    if (!list.length) { setDocs([]); setMissing(false); return undefined; }
    (async () => {
      if (window.TripLate && !TripLate.done) await TripLate.start();
      if (typeof TripDocs === 'undefined') return;
      const local = async () => {
        const got = await TripDocs.find(ctx, list.map((t) => t.name)).catch(() => []);
        const held = list.map((t) => mem.get(memKey(ctx, t.name)))
          .filter((d) => d && !got.some((g) => g.name === d.name));
        return [...got, ...held];
      };
      let found = (await local()).filter((d) => list.some((t) => sameDoc(t, d)));
      if (!off) setDocs(found);
      // what this phone doesn't have yet comes down from the trip's copy
      const absent = list.filter((t) => t.file && !found.some((d) => sameDoc(t, d)));
      if (absent.length) {
        await Promise.all(absent.map((t) => fetchDown(ctx, t).catch(() => null)));
        found = (await local()).filter((d) => list.some((t) => sameDoc(t, d)));
        if (!off) setDocs(found);
      }
      if (!off) setMissing(list.some((t) => !found.some((d) => sameDoc(t, d))));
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
    const name = f.name.slice(0, 120);
    try {
      if (window.TripLate && !TripLate.done) await TripLate.start();
      if (typeof TripDocs === 'undefined') throw new Error('docs');
      await TripDocs.stash(ctx, f).catch(() => false);
      const id = await upload(ctx, f, name).catch(() => null);
      keep(ctx, f);
      onAdd({ name, size: f.size, ...(id ? { file: id } : {}) });
      if (!id) window.TripPages?.toast?.('הכרטיס נשמר בטלפון הזה. נעלה אותו לחברי הטיול כשתהיה רשת');
    } catch { window.TripPages?.toast?.('לא הצלחנו לשמור את הכרטיס'); }
    setBusy(false);
  };
  const remove = (d) => {
    const t = list.find((x) => sameDoc(x, d));
    if (t && t.file) fetch(filesUrl(ctx, t.file), { method: 'DELETE', headers: authHeaders() }).catch(() => {});
    mem.delete(memKey(ctx, d.name));
    onRemove(d.name);
  };
  if (!canEdit && !list.length) return null;
  return (
    <div class="tr-tix">
      {docs.map((d) => (
        <div class="tr-tik" key={d.id}>
          <button type="button" class="tr-tik-open" onClick={() => open(d)} aria-label={`פתיחת ${d.name}`}>
            {d.thumb ? <img src={d.thumb} alt="" /> : <span class="tr-tik-pdf">PDF</span>}
          </button>
          {canEdit ? <button type="button" class="tr-tik-x" aria-label="הסרה מהנסיעה" onClick={() => remove(d)}>✕</button> : null}
        </div>
      ))}
      {canEdit ? (
        <button type="button" class={`tr-tik-add${docs.length ? ' more' : ''}`} disabled={busy} onClick={() => input.current?.click()}>
          <svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z" /><path d="M13 5v2" /><path d="M13 17v2" /><path d="M13 11v2" /></svg>
          <span>{busy ? 'שומר…' : docs.length ? 'עוד כרטיס' : 'צירוף כרטיס'}</span>
          {!docs.length ? <small>כל חברי הטיול רואים, נפתח גם בלי אינטרנט</small> : null}
        </button>
      ) : null}
      {missing && !docs.length ? <p class="tr-note">הכרטיס עוד לא הגיע מהטלפון שצירף אותו.</p> : null}
      <input ref={input} type="file" accept="image/*,application/pdf" hidden onChange={choose} />
    </div>
  );
}

// the details a leg may have beyond its ends and its clock — each shows only once it is
// filled or asked for ("+ מושב"), so an empty leg is one card and one button;
// what is still empty waits behind one line (seven chips at once read as homework)
const EXTRAS = (mode) => [
  { k: 'seat', label: WORDS[mode].seat, dir: 'ltr', max: 20 },
  { k: 'booking', label: 'קוד הזמנה', dir: 'ltr', max: 20 },
  { k: 'where_from', label: `${WORDS[mode].where} ביציאה`, max: 40 },
  { k: 'where_to', label: `${WORDS[mode].where} בהגעה`, max: 40 },
  ...(mode === 'flight' ? [{ k: 'baggage', label: 'כבודה', max: 60, ph: 'מזוודה 23 ק״ג' }] : []),
  ...(mode !== 'flight' ? [{ k: 'carrier', label: WORDS[mode].carrier, max: 60 }] : []),
  { k: 'cost', label: 'מחיר', mode: 'decimal', max: 10 },
  { k: 'notes', label: 'הערות', max: 300 },
];
const extraVal = (d, k) => (k === 'where_from' ? d.from.where : k === 'where_to' ? d.to.where : d[k]) || '';

function TransitSheet({ ctx, item, close }) {
  const items = ctx.state.items;
  const [d, setD] = useState(() => draftFrom(items, item));
  const [shown, setShown] = useState(() => new Set());
  const [modes, setModes] = useState(false);
  const [more, setMore] = useState(false);
  const [state, setState] = useState(''); // '', 'saving', 'saved', or an error
  const touched = useRef(false);
  const timer = useRef(null);
  const canEdit = !!ctx.canEdit;
  const w = WORDS[d.mode];
  const mode = MODES.find((m) => m.key === d.mode);
  const change = (fn) => { touched.current = true; setD((x) => fn(x)); };
  const set = (k) => (v) => change((x) => (k === 'where_from' ? { ...x, from: { ...x.from, where: v } }
    : k === 'where_to' ? { ...x, to: { ...x.to, where: v } } : { ...x, [k]: v }));

  // every change saves itself (a beat after the last keystroke); closing the sheet saves
  // whatever is still waiting — there is no "שמירה" to forget
  const save = async (x) => {
    setState('saving');
    try {
      const carrier = x.mode === 'flight' ? (airlineOf(x.number) || x.carrier) : x.carrier;
      const patch = {
        transit: {
          mode: x.mode, from: x.from, to: x.to, dep: x.dep, arr: x.arr, arr_days: nextDay(x.dep, x.arr),
          carrier, number: x.number, booking: x.booking, seat: x.seat, baggage: x.baggage, notes: x.notes, tickets: x.tickets,
        },
      };
      if (x.dep && x.dep !== hhmm(item.time_label)) patch.time_label = x.dep;
      const cost = x.cost === '' ? null : +x.cost;
      if ((cost === null || Number.isFinite(cost)) && (item.cost == null ? null : +item.cost) !== cost) patch.cost = cost;
      await ctx.saveItem(item, patch);
      setState('saved');
    } catch (e) { setState(e?.message || 'השמירה נכשלה'); }
  };
  const latest = useRef(d);
  latest.current = d;
  useEffect(() => {
    if (!touched.current || !canEdit) return undefined;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => { timer.current = null; save(latest.current); }, 700);
    return undefined;
  }, [d]);
  useEffect(() => () => { if (timer.current) { clearTimeout(timer.current); save(latest.current); } }, []);

  const day = ctx.dayDate ? ctx.dayDate(item.day_number) : null;
  const dayTxt = day ? day.toLocaleDateString('he-IL', { weekday: 'long', day: 'numeric', month: 'long' }) : '';
  const plus = nextDay(d.dep, d.arr);
  const airline = d.mode === 'flight' ? (airlineOf(d.number) || d.carrier) : d.carrier;
  const extras = EXTRAS(d.mode);
  const open = extras.filter((e) => shown.has(e.k) || extraVal(d, e.k));
  const closed = extras.filter((e) => !open.includes(e));
  const flightsOn = d.mode === 'flight' && typeof TripFlights !== 'undefined' && canEdit;

  return (
    <div class="tr-sheet">
      <div class="tr-head">
        <span class="sm-day">{mode.name} · יום {item.day_number}{dayTxt ? ` · ${dayTxt}` : ''}</span>
        <span class={`tr-state${state && !/^(saving|saved)$/.test(state) ? ' err' : ''}`} aria-live="polite">
          {state === 'saving' ? 'שומר…' : state === 'saved' ? 'נשמר' : state}
        </span>
      </div>

      <div class="tr-pass">
        <div class="tr-route">
          <End side="from" value={d.from} mode={d.mode} canEdit={canEdit} onChange={set('from')} />
          <div class="tr-mid">
            <span class="tr-line" aria-hidden="true" />
            <button type="button" class="tr-ic" disabled={!canEdit} aria-label={`${mode.name} — החלפת סוג`} onClick={() => setModes((v) => !v)}>{mode.ic}</button>
            {modes ? (
              <div class="tr-modes" role="menu">
                {MODES.map((m) => (
                  <button type="button" role="menuitemradio" aria-checked={m.key === d.mode} class={m.key === d.mode ? 'on' : ''} key={m.key}
                    onClick={() => { setModes(false); if (m.key !== d.mode) change((x) => ({ ...x, mode: m.key })); }}>{m.ic} {m.name}</button>
                ))}
              </div>
            ) : null}
          </div>
          <End side="to" value={d.to} mode={d.mode} canEdit={canEdit} onChange={set('to')} />
        </div>
        <div class="tr-clock">
          <label class="tr-tf"><span>{w.dep}</span>
            <Clock value={d.dep} disabled={!canEdit} onChange={set('dep')} /></label>
          <label class="tr-tf"><span>{w.arr}{plus ? <sup> +1</sup> : null}</span>
            <Clock value={d.arr} disabled={!canEdit} onChange={set('arr')} /></label>
          <label class="tr-tf tr-num"><span>{airline || w.number}</span>
            <input type="text" class="tr-t" dir="ltr" value={d.number} maxLength={20} disabled={!canEdit} autocomplete="off"
              placeholder="—" onInput={(e) => set('number')(e.currentTarget.value.toUpperCase())} /></label>
        </div>
      </div>

      <Tickets list={d.tickets} canEdit={canEdit} ctx={ctx}
        onAdd={(t) => change((x) => ({ ...x, tickets: [...x.tickets.filter((y) => y.name !== t.name), t].slice(-4) }))}
        onRemove={(name) => change((x) => ({ ...x, tickets: x.tickets.filter((y) => y.name !== name) }))} />

      {open.length ? (
        <div class="tr-rows">
          {open.map((e) => (
            <label class="tr-row" key={e.k}>
              <span>{e.label}</span>
              <input type="text" class="tr-in" value={extraVal(d, e.k)} dir={e.dir} maxLength={e.max} inputMode={e.mode}
                placeholder={e.ph || ''} disabled={!canEdit} autocomplete="off" autoFocus={shown.has(e.k) && !extraVal(d, e.k)}
                onInput={(ev) => set(e.k)(ev.currentTarget.value)} />
            </label>
          ))}
        </div>
      ) : null}
      {canEdit && closed.length ? (
        <div class="tr-chips">
          {!more ? (
            <button type="button" class="tr-chip" onClick={() => setMore(true)}>+ מושב, קוד הזמנה ועוד</button>
          ) : closed.map((e) => (
            <button type="button" class="tr-chip" key={e.k} onClick={() => setShown((v) => new Set(v).add(e.k))}>+ {e.label}</button>
          ))}
        </div>
      ) : null}

      {canEdit ? (
        <div class="tr-foot">
          {flightsOn ? <button type="button" class="tr-link" onClick={() => { close(); TripFlights.open({ ctx: { state: ctx.state, canEdit: ctx.canEdit, saveItem: ctx.saveItem }, item }); }}>מחירי טיסות</button> : null}
          <button type="button" class="tr-link quiet" onClick={() => { close(); ctx.openAsStop && ctx.openAsStop(item); }}>יום, שם ומחיקה</button>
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
  // the same motion as a stop's sheet (public/js/motion.js): out of the card, a pull down
  // from the grab bar closes it, and it goes back into the card it came from
  if (typeof TMMotion !== 'undefined') {
    TMMotion.sheetDrag(wrap.querySelector('.modal-transit'), {
      handle: '.sheet-grab',
      onDismiss: ({ from }) => { if (!motion()) return false; closeSheet({ from }); return true; },
    });
  }
  wrap.querySelector('.modal-close').onclick = () => closeSheet();
  wrap.addEventListener('click', (e) => { if (e.target === wrap) closeSheet(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && wrap.classList.contains('open')) closeSheet(); });
  return wrap;
}
const phoneMq = typeof matchMedia === 'function' ? matchMedia('(max-width: 640px)') : null;
const motion = () => (typeof TMMotion !== 'undefined' && !TMMotion.reduced() && phoneMq?.matches ? TMMotion : null);
function cardOnPage() {
  const o = wrap.tmOrigin;
  if (o && o.isConnected) return o;
  return wrap.tmItem ? document.querySelector(`.cal-devt[data-item="${wrap.tmItem}"], .item-card[data-item-id="${wrap.tmItem}"]`) : null;
}
function closeSheet(how = {}) {
  if (!wrap || !wrap.classList.contains('open') || wrap.tmClosing) return;
  const modal = wrap.querySelector('.modal-transit');
  const token = {};
  wrap.tmClosing = token;
  const finish = () => {
    if (wrap.tmClosing !== token) return; // opened again on the way out
    wrap.tmClosing = null;
    wrap.classList.remove('open');
    modal.style.animation = '';
    setTimeout(() => { if (!wrap.classList.contains('open')) mount(wrap.querySelector('.tr-body'), null); }, 350);
  };
  const m = motion();
  if (!m) { finish(); return; }
  (how.from != null ? m.dropSheet(modal, how.from, wrap) : m.collapse(cardOnPage(), modal, wrap)).then(finish);
}
function open(ctx, it) {
  const leg = legFor(ctx.state.items, it);
  const origin = typeof TMMotion !== 'undefined' ? TMMotion.origin('.cal-devt, .cal-evt, .item-card, .map-stop') : null;
  const el = sheetEl();
  const modal = el.querySelector('.modal-transit');
  if (el.tmClosing) { // a close still on its way out is called off
    el.tmClosing = null;
    [modal, el].forEach((x) => x.getAnimations?.().forEach((a) => a.cancel()));
  }
  const wasOpen = el.classList.contains('open');
  el.tmOrigin = origin;
  el.tmItem = it.id;
  mount(el.querySelector('.tr-body'), null); // a fresh draft for every open
  mount(el.querySelector('.tr-body'), <TransitSheet ctx={ctx} item={leg} close={closeSheet} key={leg.id} />);
  modal.style.animation = '';
  el.classList.add('open');
  const m = !wasOpen && motion();
  if (m) m.expandFrom(origin, modal, el);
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

export const TripTransit = { syncTickets, isLeg, modeOf, open, close: closeSheet, arrivalOf, legFor, routeLine, isArrival };
