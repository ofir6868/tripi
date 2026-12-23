// תזכורות — the trip's moments (lib/moments.js): the bus, the flight, the check-in, the QR
// at the border. Each one gets a push BEFORE it, and the tap on that push lands here — on
// the moment's own sheet, with its documents open — which has to work in the one place the
// traveller actually is: a bus stop with no signal. So the sheet is built from what the
// phone already holds: the trip (the service worker keeps the last answer of
// /api/trips/code/:code, moments included) and the documents (IndexedDB, trip-docs.js —
// the moment carries only their names). Nothing on this screen waits for the network
// except the things that are about the network: the Gmail scan and the AI reading.
//
// Where a moment comes from, always past a person: the trip's own itinerary, whose flights,
// trains and check-ins are offered at the top of an empty page and on every stop's sheet;
// the chats, when a ticket is handed to them; a document the מסמכים sheet read; the
// traveller's Gmail, which PROPOSES what it found; and the form.
//
// What the page never does is promise a ring it cannot deliver (Ofir, Dec 22 2026:
// "התזכורות לא עובדות טוב"). An iPhone in Safari receives no push at all, and the page used
// to say "נזכיר לכם בזמן ✓" there like anywhere else. So saving a reminder on a phone that
// is not reachable leaves the card saying "עוד לא מצלצלת" with one press beside it — a
// notification, or the phone's own calendar, which rings by itself and with no signal. Set
// from outside the page (a stop's sheet, the documents) the same thing is asked in a sheet.
const TripMoments = (() => {
  const esc = (s) => TRIPMAKER.esc(s);
  const { KINDS, KIND_KEYS, DETAIL_KEYS, DETAIL_LABELS, leadText, awayText, guessKind } = MOMENT_KINDS;
  const HASH = /^#moment-(\d+)$/;

  const HOME_TZ = 'Asia/Jerusalem';
  const svg = (d) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  // a kind as a line icon, in the page's own stroke — the emoji stay in the push, where the
  // system draws them
  const KIND_ICON = {
    flight: svg('<path d="M17.8 19.2 16 11l3.5-3.5c1.5-1.5 2-3.5 1.5-4.5-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>'),
    transport: svg('<path d="M8 3h8a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3z"/><path d="M5 10h14"/><path d="m8 21 2-4M16 21l-2-4"/>'),
    hotel_checkin: svg('<path d="M3 5v14M3 15h18v4M21 15v-3a3 3 0 0 0-3-3h-7v6"/><circle cx="7" cy="11" r="2"/>'),
    hotel_checkout: svg('<rect x="5" y="7" width="14" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M9 11v5M15 11v5"/>'),
    entry: svg('<rect x="5" y="3" width="14" height="18" rx="2"/><circle cx="12" cy="10" r="3"/><path d="M9 17h6"/>'),
    activity: svg('<path d="M3 9a3 3 0 0 0 0 6v3a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1v-3a3 3 0 0 0 0-6V6a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1z"/><path d="M14 5v2M14 11v2M14 17v2"/>'),
    car: svg('<path d="M5 17H3v-5l2-5h14l2 5v5h-2M9 17h6"/><path d="M3 12h18"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/>'),
    other: svg('<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>'),
  };
  const ICON = {
    plus: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/><path d="M12 5v14"/></svg>',
    mail: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>',
    bellOff: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M8.7 3a6 6 0 0 1 9.3 5c0 2.6.5 4.5 1.2 5.9"/><path d="M17 17H3s3-2 3-9c0-.6.1-1.2.3-1.7"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/><path d="m3 3 18 18"/></svg>',
    bell: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>',
    open: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg>',
    trash: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>',
    edit: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
    check: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>',
    lock: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
    cal: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>',
    clock: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    file: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M12 12v6M9 15h6"/></svg>',
    camera: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.5"/></svg>',
  };

  // A date or time as people read it, for the picker tiles: "יום ה׳, 24 בדצמ׳" / "07:30".
  function pickLabel(type, v) {
    if (!v) return '';
    if (type === 'time') return v.slice(0, 5);
    const d = new Date(`${v}T12:00:00`);
    return isNaN(d) ? v : d.toLocaleDateString('he-IL', { weekday: 'short', day: 'numeric', month: 'short' });
  }
  // The native picker stays the real control, laid invisibly over a designed tile —
  // iOS draws an empty date/time input as a sliver, so we never show it bare.
  function pickTile(name, type, value, icon, empty) {
    return `<span class="mo-pick${value ? ' has-value' : ''}">${icon}<b class="mo-pick-val" data-empty="${empty}">${esc(pickLabel(type, value)) || empty}</b><input name="${name}" type="${type}" required value="${esc(value)}" aria-label="${empty}"></span>`;
  }

  let ctx = null;      // { trip, state, canEdit } from trip.js; state.moments is the list
  let tz = null;       // the trip's own clock, from the server
  let leaves = null;   // the hour the flight out takes off: before it, day 1 is still home
  let zones = {};      // and each trip day's, for a trip that crosses clocks
  let offers = [];     // what the itinerary holds that is worth a reminder
  let devices = null;  // on how many of this person's devices a push arrives; null = not known yet
  let push = null;     // this browser: on | off | blocked | install | none; null = not known yet
  let loading = null;  // the one request behind all of the above
  let slots = null;    // the page's slots while it is open
  const urls = [];     // object URLs handed to sheets — revoked when the page closes

  const list = () => (ctx && Array.isArray(ctx.state.moments) ? ctx.state.moments : []);
  const api = (path, opts) => TRIPMAKER.api(`/api/trips/code/${ctx.trip.share_code}/moments${path}`, opts);
  const byId = (id) => list().find((m) => m.id === +id);

  // ---- time, as the traveller reads it ----

  // local_time is 'YYYY-MM-DDTHH:MM' on the clock where the moment happens; a Date built
  // from it as UTC is formatted with timeZone UTC, so the browser's own zone never leaks in
  const localDate = (m) => (m.local_time ? new Date(m.local_time.slice(0, 16) + ':00Z') : null);
  const clock = (m) => (m.local_time ? m.local_time.slice(11, 16) : '');
  const dayLabel = (m) => {
    const d = localDate(m);
    return d ? d.toLocaleDateString('he-IL', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' }) : '';
  };
  const tripDay = (m) => {
    if (!ctx.trip.start_date || !m.local_time) return null;
    const start = new Date(TRIPMAKER.isoDate(new Date(ctx.trip.start_date)) + 'T00:00:00Z');
    const n = Math.round((new Date(m.local_time.slice(0, 10) + 'T00:00:00Z') - start) / 86400000) + 1;
    return n >= 1 && n <= (ctx.trip.days || 1) ? n : null;
  };
  const minutesLeft = (m) => (new Date(m.starts_at).getTime() - Date.now()) / 60000;
  const isPast = (m) => minutesLeft(m) < -180;
  // "עוד 3 שעות", "עכשיו", "עבר" — and, well ahead, the day
  function relative(m) {
    const left = minutesLeft(m);
    if (left < -180) return 'עבר';
    if (left < 0) return 'עכשיו';
    return m.local_time ? awayText(m.local_time, new Date(m.starts_at).getTime(), m.tz || tz).text : leadText(left);
  }
  // when the phone rings, on the same clock the hour is written on
  const ringLocal = (local, lead) => new Date(new Date(`${local.slice(0, 16)}:00Z`).getTime() - lead * 60000).toISOString();
  const shortDay = (iso) => new Date(`${iso.slice(0, 10)}T12:00:00Z`).toLocaleDateString('he-IL', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' });
  function ringLabel(local, lead) {
    const iso = ringLocal(local, lead);
    const time = `ב־${iso.slice(11, 16)}`;
    return iso.slice(0, 10) === local.slice(0, 10) ? time : `${shortDay(iso)} ${time}`;
  }
  const ringAt = (m) => new Date(m.starts_at).getTime() - m.lead_minutes * 60000;
  const isLive = (m) => m.status === 'active' && minutesLeft(m) > 0;
  // the clock's city in Hebrew; a zone we have no name for keeps its English city
  const TZ_HE = {
    'Asia/Jerusalem': 'ישראל', 'Europe/London': 'לונדון', 'Europe/Lisbon': 'ליסבון', 'Europe/Dublin': 'דבלין', 'Europe/Paris': 'פריז',
    'Europe/Madrid': 'מדריד', 'Europe/Rome': 'רומא', 'Europe/Berlin': 'ברלין', 'Europe/Amsterdam': 'אמסטרדם', 'Europe/Brussels': 'בריסל',
    'Europe/Vienna': 'וינה', 'Europe/Prague': 'פראג', 'Europe/Budapest': 'בודפשט', 'Europe/Warsaw': 'ורשה', 'Europe/Zurich': 'ציריך',
    'Europe/Copenhagen': 'קופנהגן', 'Europe/Stockholm': 'שטוקהולם', 'Europe/Oslo': 'אוסלו', 'Europe/Athens': 'אתונה', 'Europe/Istanbul': 'איסטנבול',
    'Europe/Bucharest': 'בוקרשט', 'Europe/Sofia': 'סופיה', 'Europe/Belgrade': 'בלגרד', 'Europe/Malta': 'מלטה', 'Asia/Nicosia': 'קפריסין',
    'Asia/Tbilisi': 'טביליסי', 'Asia/Dubai': 'דובאי', 'Asia/Bangkok': 'בנגקוק', 'Asia/Tokyo': 'טוקיו', 'Asia/Seoul': 'סיאול',
    'Asia/Kolkata': 'הודו', 'Asia/Kathmandu': 'נפאל', 'Asia/Ho_Chi_Minh': 'וייטנאם', 'Asia/Singapore': 'סינגפור', 'Asia/Manila': 'מנילה',
    'Asia/Shanghai': 'סין', 'Asia/Hong_Kong': 'הונג קונג', 'Africa/Cairo': 'קהיר', 'Africa/Johannesburg': 'יוהנסבורג', 'Africa/Nairobi': 'ניירובי',
    'America/New_York': 'ניו יורק', 'America/Chicago': 'שיקגו', 'America/Denver': 'דנוור', 'America/Los_Angeles': 'לוס אנג׳לס', 'America/Toronto': 'טורונטו',
    'America/Mexico_City': 'מקסיקו סיטי', 'America/Cancun': 'קנקון', 'America/Bogota': 'בוגוטה', 'America/Lima': 'לימה', 'America/Sao_Paulo': 'ברזיל',
    'America/Argentina/Buenos_Aires': 'בואנוס איירס', 'America/Santiago': 'סנטיאגו', 'Australia/Sydney': 'סידני', 'Pacific/Auckland': 'אוקלנד', 'Indian/Maldives': 'האיים המלדיביים',
  };
  const tzLabel = (z) => (!z ? '' : `שעון ${TZ_HE[z] || z.split('/').pop().replace(/_/g, ' ')}`);
  const kindOf = (m) => KINDS[m.kind] || KINDS.other;
  const whenLine = (m) => [dayLabel(m), clock(m), m.tz && tz && m.tz !== tz ? tzLabel(m.tz) : ''].filter(Boolean).join(' · ');

  // ---- the documents: matched on the device, never fetched for the sheet ----

  async function docsFor(m) {
    const names = (m.docs || []).map((d) => d.name);
    if (!names.length || typeof TripDocs === 'undefined') return [];
    const have = await TripDocs.find(ctx, names).catch(() => []);
    // a photo off an iPhone is called "image.jpg" every time: the size tells two apart
    const taken = new Set();
    return m.docs.map((ref) => {
      const same = have.filter((d) => d.name === ref.name && !taken.has(d));
      const doc = same.find((d) => ref.size && d.size === ref.size) || (same.length === 1 || !ref.size ? same[0] : null) || null;
      if (doc) taken.add(doc);
      return { ref, doc };
    });
  }

  // a document that lives in Gmail and not yet on this phone: fetched once through the
  // proxy (routes/moments.js), filed in IndexedDB, and from then on opened offline
  async function fetchFromGmail(ref) {
    if (!ref || !ref.message || !ref.attachment) return null;
    const p = new URLSearchParams({ message: ref.message, id: ref.attachment, type: ref.mime || '', name: ref.name });
    const res = await fetch(`/api/connectors/gmail/attachment?${p}`, { headers: { Authorization: 'Bearer ' + (TRIPMAKER.token || '') } });
    if (!res.ok) throw new Error('fetch');
    const blob = await res.blob();
    const file = new File([blob], ref.name, { type: ref.mime || blob.type || 'application/octet-stream' });
    await TripDocs.stash(ctx, file);
    return file;
  }

  // ---- can this phone be reached? ----

  async function readPush() {
    const P = typeof TRIPMAKER_PUSH !== 'undefined' ? TRIPMAKER_PUSH : null;
    if (TM_APP) return window.tmAppRings ? 'on' : 'off'; // the iPhone app rings by itself (ios/ Reminders.swift)
    if (!P) return 'none';
    if (P.needsInstall) return 'install';
    const st = await P.state().catch(() => 'unavailable');
    return st === 'unavailable' ? 'none' : st;
  }
  // some device of theirs gets the push: this one, or another (an iPhone that installed the
  // app answers "install" from Safari and still rings from the home screen)
  const reached = () => push === 'on' || devices > 0;

  // The reminders handed to the phone's own calendar, and the hour each was handed with —
  // kept on this phone, because that is where the calendar is. A reminder edited since is no
  // longer the one in the calendar, and the page says so.
  const calKey = () => `tm_mo_cal_${ctx.trip.share_code}`;
  const calMap = () => { try { return JSON.parse(localStorage.getItem(calKey()) || '{}') || {}; } catch { return {}; } };
  const inCalendar = (m) => calMap()[m.id] === ringAt(m);
  async function toCalendar(rows) {
    const { url } = await api('/calendar', { method: 'POST', body: JSON.stringify({ ids: rows.map((m) => m.id) }) });
    const map = calMap();
    rows.forEach((m) => { map[m.id] = ringAt(m); });
    try { localStorage.setItem(calKey(), JSON.stringify(map)); } catch { /* private mode */ }
    TRIPMAKER.track?.('moments_calendar', { code: ctx.trip.share_code, count: rows.length });
    // from the home-screen app the file opens beside it, so the app stays where it was
    const alone = window.navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
    if (alone) window.open(url, '_blank'); else location.href = url;
    paint();
  }
  async function turnOn() {
    if (TM_APP) {
      const ok = await new Promise((done) => { window.tmAppReminders = done; TM_APP.postMessage({ reminders: true }); });
      window.tmAppRings = ok;
      if (!ok) throw new Error('ההתראות כבויות. אפשר להפעיל אותן בהגדרות האייפון');
    } else await TRIPMAKER_PUSH.enable();
    push = 'on';
    devices = Math.max(devices || 0, 1);
    try { localStorage.setItem('tm_push_asked', '1'); } catch { /* private mode */ }
    TRIPMAKER.track?.('push_enabled', { from: 'moments' });
    paint();
  }
  const busy = async (btn, fn) => {
    btn.disabled = true;
    try { await fn(); } catch (err) { TripPages.toast(err.message || 'לא הצלחנו, נסו שוב'); }
    btn.disabled = false;
  };

  // What stands between a reminder and its ring, said on the reminder itself (Ofir, Dec 22 2026,
  // on the banner that used to open this page: "את המסך הזה החדש פחות אהבתי"). null while we
  // do not know; the rest is the mark at the end of the card.
  function ringState(m) {
    if (m.notified_at) return m.reached > 0 ? 'sent' : inCalendar(m) ? 'cal' : 'missed';
    if (push === null || devices === null) return null;
    return reached() ? 'bell' : inCalendar(m) ? 'cal' : 'off';
  }
  const STATE = {
    sent: [ICON.check, 'נשלחה'], cal: [ICON.cal, 'ביומן של הטלפון'], bell: [ICON.bell, 'תגיע כהתראה'],
    off: [ICON.bellOff, 'עוד לא מצלצלת'], missed: [ICON.bellOff, 'לא נשלחה'],
  };
  const stateHtml = (m) => { const k = ringState(m); return k ? `<span class="mo-state is-${k}" role="img" aria-label="${STATE[k][1]}">${STATE[k][0]}</span>` : '<span class="mo-state"></span>'; };
  const silent = (rows) => rows.filter((m) => isLive(m) && ringAt(m) > Date.now() && ringState(m) === 'off');

  // the foot of the card, only while something in it would not ring: that, and the one press
  // that changes it
  function footHtml(rows) {
    const off = silent(rows);
    if (!off.length) return '';
    const text = off.length === rows.length ? (off.length === 1 ? 'עוד לא מצלצלת' : 'עוד לא מצלצלות') : off.length === 1 ? 'אחת עוד לא מצלצלת' : `${off.length} עוד לא מצלצלות`;
    return `<div class="mo-fix"><span class="mo-fix-t">${text}</span>${push === 'off'
      ? '<button type="button" class="mo-link" data-act="cal">ליומן</button><button type="button" class="btn btn-amber" data-act="on">הפעלת התראות</button>'
      : '<button type="button" class="btn btn-amber" data-act="cal">הוספה ליומן</button>'}</div>`;
  }
  function wireFoot(root, rows) {
    root.querySelectorAll('.mo-fix [data-act]').forEach((b) => {
      b.onclick = () => busy(b, async () => {
        if (b.dataset.act === 'cal') { await toCalendar(silent(rows)); return; }
        try { await turnOn(); } catch (err) { push = await readPush(); paint(); throw err; }
      });
    });
  }
  async function testPush() {
    const r = await api('/test', { method: 'POST' });
    TripPages.toast(r.sent ? 'נשלחה. היא אמורה להופיע עכשיו' : 'ההתראה לא הגיעה לאף מכשיר', r.sent ? 'ok' : undefined);
    if (r.sent) return;
    devices = 0;
    push = await readPush();
    if (push === 'on' && await TRIPMAKER_PUSH.sync({ force: true })) devices = 1;
    paint();
  }

  // the way to a push on an iPhone, step by step, with the button each step is about
  function installSheet() {
    const share = svg('<path d="M12 3v12M8 7l4-4 4 4"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/>');
    const add = svg('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/>');
    TripPages.sheet('moment-install', {
      title: 'התראות באייפון', cls: 'moment-card',
      html: `<ol class="mo-steps">
          <li><span>${share}</span><b>שיתוף, בסרגל של ספארי</b></li>
          <li><span>${add}</span><b>הוספה למסך הבית</b></li>
          <li><span>${ICON.bell}</span><b>פותחים את TRIP MAKER משם, ומפעילים התראות בתזכורות</b></li>
        </ol>
        <div class="ds-actions"><button type="button" class="btn btn-ghost mo-ok">הבנתי</button></div>`,
      onOpen: (body) => { body.querySelector('.mo-ok').onclick = () => TripPages.closeSheet(); },
    });
  }

  // ---- the page ----

  // what only the server knows: the clocks, the offers, and whether a push would arrive
  function load() {
    if (loading) return loading;
    loading = Promise.all([api(''), readPush()]).then(([r, p]) => {
      tz = r.tz || null;
      zones = r.zones || {}; leaves = r.leaves || null;
      offers = r.suggestions || [];
      devices = r.devices || 0;
      push = p;
      if (Array.isArray(r.moments)) ctx.state.moments = r.moments;
      // on here, unknown there: hand the subscription over again before promising anything
      if (push === 'on' && !devices) return TRIPMAKER_PUSH.sync({ force: true }).then((ok) => { if (ok) devices = 1; else push = 'off'; });
      return null;
    }).then(() => paint()).catch(() => { loading = null; /* offline: what the trip brought along stands */ });
    return loading;
  }

  function render(s) {
    slots = s;
    s.page.classList.add('page-moments');
    const { tools } = s;
    tools.innerHTML = `
      <button type="button" class="btn btn-ghost mo-scan" id="mo-scan" aria-label="חיפוש הזמנות במייל" title="חיפוש הזמנות במייל">${ICON.mail}<span>מהמייל</span></button>
      <button type="button" class="btn btn-amber" id="mo-add" aria-label="תזכורת חדשה">${ICON.plus}<span>הוספה</span></button>`;
    tools.querySelector('#mo-add').onclick = () => openForm(null);
    tools.querySelector('#mo-scan').onclick = scan;
    loading = null; // the itinerary may have changed since the page was last open
    paint();
    load();
  }

  function onClose() {
    urls.forEach((u) => URL.revokeObjectURL(u));
    urls.length = 0;
    slots = null;
  }

  // A reminder, the way a phone shows an alarm: the hour it rings is the thing you read, and
  // under it what for. Once it rang (or its time passed) the hour that matters is the event's.
  function alarmHtml(m) {
    const rang = m.notified_at || ringAt(m) <= Date.now() || !m.local_time;
    const iso = m.local_time ? (rang ? m.local_time : ringLocal(m.local_time, m.lead_minutes)) : '';
    const zone = m.tz && tz && m.tz !== tz ? tzLabel(m.tz) : '';
    const other = !rang && iso.slice(0, 10) !== m.local_time.slice(0, 10) ? `${dayLabel(m)}, ` : '';
    const k = kindOf(m);
    const away = rang ? null : awayText(iso, ringAt(m), m.tz || tz);
    const day = !away ? '' : away.days === 0 ? 'היום' : away.days === 1 ? 'מחר' : shortDay(iso);
    const what = !rang ? day : /^שעת ה\S+$/.test(k.when) ? k.when : k === KINDS.other ? '' : k.short;
    const docs = (m.docs || []).length;
    const sub = [ringState(m) === 'missed' ? 'לא נשלחה, לא היה טלפון שמקבל התראות' : m.reached > 0 ? 'התזכורת נשלחה' : rang ? '' : `${other}${kindOf(m).says}${clock(m)}`, zone].filter(Boolean).join(' · ');
    return `<button type="button" class="mo-alarm${rang ? ' is-soon' : ''}" data-id="${m.id}">
        <span class="mo-alarm-main">
          <small>${esc([what, !away ? relative(m) : away.text === day ? '' : away.text].filter(Boolean).join(' · '))}</small>
          <strong>${esc(iso.slice(11, 16))}</strong>
          <b>${esc(m.title)}</b>
          <small>${esc(sub)}${docs ? `<i aria-label="${docs === 1 ? 'מסמך אחד מצורף' : `${docs} מסמכים מצורפים`}">${ICON.file}</i>` : ''}</small>
        </span>
        ${stateHtml(m)}
      </button>`;
  }

  function rowHtml(m) {
    const docs = (m.docs || []).length;
    return `
      <button type="button" class="mo-row${isPast(m) ? ' is-past' : ''}${m.status === 'proposed' ? ' is-proposed' : ''}" data-id="${m.id}">
        <span class="mo-em">${KIND_ICON[m.kind] || KIND_ICON.other}</span>
        <span class="mo-text">
          <b>${esc(m.title)}</b>
          <small>${esc(whenLine(m))}</small>
        </span>
        <span class="mo-side">
          <em>${esc(relative(m))}</em>
          ${docs ? `<i aria-label="${docs === 1 ? 'מסמך אחד מצורף' : `${docs} מסמכים מצורפים`}">${ICON.file}${docs > 1 ? docs : ''}</i>` : ''}
        </span>
      </button>`;
  }

  const offerWhen = (o) => [new Date(`${o.date}T12:00:00Z`).toLocaleDateString('he-IL', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' }), o.time, tz && o.tz !== tz && o.time ? tzLabel(o.tz) : ''].filter(Boolean).join(' · ');
  const offerHtml = (o, i) => `
      <button type="button" class="mo-offer" data-i="${i}">
        <span class="mo-offer-ic">${KIND_ICON[o.kind] || KIND_ICON.other}</span>
        <span class="mo-text"><b>${esc(o.kind === 'hotel_checkin' ? `צ׳ק-אין · ${o.title}` : o.title)}</b><small>${esc(offerWhen(o))}</small></span>
        <span class="mo-plus">${ICON.plus}</span>
      </button>`;

  function paint() {
    if (!slots) return;
    const all = list();
    const proposed = all.filter((m) => m.status === 'proposed');
    const active = all.filter((m) => m.status !== 'proposed');
    const upcoming = active.filter((m) => !isPast(m));
    const past = active.filter(isPast);
    const live = upcoming.filter(isLive);
    badge();
    const addBtn = slots.tools.querySelector('#mo-add');
    // an empty page asks once: the button in its middle, not that and a + above it
    // (while the answer is on its way the + stays: a slow night must not leave a blank page)
    const known = devices !== null || !navigator.onLine;
    if (addBtn) addBtn.hidden = known && !all.length && !offers.length;
    if (!all.length && !offers.length) {
      // nothing known yet is not "nothing": the page waits blank for the answer, a moment
      slots.body.innerHTML = known ? `
        <div class="tp-inner">
          <div class="mo-empty">
            <span class="mo-empty-ic">${ICON.bell}</span>
            <h3>אין עדיין תזכורות</h3>
            <p>${ctx.trip.start_date ? 'טיסה, רכבת, צ׳ק-אין או כרטיס עם שעה' : 'כשייקבעו תאריכים, הטיסות והנסיעות מהמסלול יופיעו כאן'}</p>
            <button type="button" class="btn btn-amber" id="mo-first">${ICON.plus}<span>תזכורת חדשה</span></button>
          </div>
        </div>` : '';
      const first = slots.body.querySelector('#mo-first');
      if (first) first.onclick = () => openForm(null);
      return;
    }
    slots.body.innerHTML = `
      <div class="tp-inner">
        ${proposed.length ? `
          <section class="mo-section mo-proposed glass">
            <div class="mo-head"><b>${proposed.length === 1 ? 'הזמנה אחת מהמייל' : `${proposed.length} הזמנות מהמייל`}</b></div>
            <div class="mo-list">${proposed.map(rowHtml).join('')}</div>
            <div class="mo-foot">
              <button type="button" class="btn btn-amber" id="mo-approve-all">${ICON.check} ${proposed.length === 1 ? 'להזכיר לי' : 'להזכיר על כולן'}</button>
              <button type="button" class="btn btn-ghost" id="mo-dismiss-all">לא רלוונטי</button>
            </div>
          </section>` : ''}
        ${upcoming.length ? `<section class="mo-section mo-alarms">${upcoming.length > 3 ? footHtml(live) : ''}${upcoming.map(alarmHtml).join('')}${upcoming.length > 3 ? '' : footHtml(live)}</section>` : ''}
        ${offers.length ? `
          <section class="mo-section mo-offers">
            <div class="mo-head${upcoming.length ? ' is-quiet' : ''}"><b>${upcoming.length ? 'עוד מהמסלול' : 'על מה להזכיר לכם?'}</b></div>
            <div>${offers.map(offerHtml).join('')}</div>
          </section>` : ''}
        ${past.length ? `<details class="mo-section mo-past"><summary>עברו · ${past.length}</summary><div class="mo-list">${past.map(rowHtml).join('')}</div></details>` : ''}
      </div>`;
    // one orange on the page: when a card asks for something, the + steps back
    addBtn?.classList.toggle('is-quiet', !!proposed.length || !!silent(live).length);
    wireFoot(slots.body, live);
    slots.body.querySelectorAll('[data-id]').forEach((r) => { r.onclick = () => { const m = byId(r.dataset.id); if (m) openSheet(m); }; });
    slots.body.querySelectorAll('.mo-offer').forEach((r) => { r.onclick = () => openForm(null, presetOf(offers[+r.dataset.i])); });
    slots.body.querySelector('#mo-approve-all')?.addEventListener('click', () => approveMany(proposed));
    slots.body.querySelector('#mo-dismiss-all')?.addEventListener('click', () => removeWithUndo(proposed, proposed.length === 1 ? 'ההצעה הוסרה' : 'ההצעות הוסרו'));
  }
  const presetOf = (o) => ({ kind: o.kind, title: o.title, date: o.date, time: o.time, tz: o.tz, details: o.details || {}, source: o.source });

  // the dock badge and the "עוד" line: what is pending, or what is next
  function badge() {
    const proposed = list().filter((m) => m.status === 'proposed').length;
    TripPages.badge('moments', proposed);
  }
  function moreDesc() {
    const all = list();
    const proposed = all.filter((m) => m.status === 'proposed').length;
    if (proposed) return `${proposed === 1 ? 'הזמנה אחת' : `${proposed} הזמנות`} מהמייל מחכות לאישור`;
    const next = all.filter(isLive).sort((a, b) => new Date(a.starts_at) - new Date(b.starts_at))[0];
    if (next) return `${next.title} · ${relative(next)}`;
    return 'לפני טיסה, רכבת וצ׳ק-אין';
  }

  // ---- the sheet: one moment, its details, its documents ----

  async function openSheet(m) {
    const d = m.details || {};
    const details = DETAIL_KEYS.filter((key) => d[key]).map((key) => {
      const v = d[key];
      const val = key === 'link' ? `<a href="${esc(v)}" target="_blank" rel="noopener">${esc(v.replace(/^https?:\/\//, '').slice(0, 40))}</a>`
        : key === 'phone' ? `<a href="tel:${esc(v.replace(/[^\d+]/g, ''))}">${esc(v)}</a>`
          : key === 'address' ? `<a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(v)}" target="_blank" rel="noopener">${esc(v)}</a>`
            : esc(v);
      return `<div class="mo-detail"><span>${esc(DETAIL_LABELS[key])}</span><b>${val}</b></div>`;
    }).join('');
    const src = m.source || {};
    const srcLine = src.type === 'gmail' ? `נקרא מהמייל${src.subject ? `: "${esc(src.subject)}"` : ''}` : src.type === 'chat' ? 'נוצר בצ׳אט מתוך קובץ שצורף' : src.type === 'doc' ? `נקרא מתוך ${esc(src.name || 'מסמך')}` : src.type === 'scan' ? 'נמצא בסריקת המייל' : '';
    const live = isLive(m);
    const waits = m.status === 'active' && live && !m.notified_at && ringAt(m) > Date.now() && m.local_time;
    const st = m.status === 'proposed' ? null : ringState(m);
    const status = waits ? `${leadText(m.lead_minutes, { prefix: '' })} לפני${st === 'cal' ? ' · ביומן של הטלפון' : st === 'bell' && push !== 'on' ? ' · במכשיר אחר שלכם' : ''}`
      : st === 'sent' ? 'התזכורת נשלחה' : st === 'missed' ? 'לא נשלחה, לא היה טלפון שמקבל התראות' : '';
    const hero = waits ? ringLocal(m.local_time, m.lead_minutes) : null;
    TripPages.sheet('moment-sheet', {
      title: esc(m.title),
      sub: esc(whenLine(m)),
      cls: 'moment-card',
      html: `
        <section class="mo-alarms mo-hero"><div class="mo-alarm">
          <span class="mo-alarm-main">
            ${hero ? `<small>${esc(hero.slice(0, 10) === m.local_time.slice(0, 10) ? 'התזכורת' : `התזכורת, ${shortDay(hero)}`)}</small>` : ''}
            <strong${hero ? '' : ' class="is-text"'}>${esc(hero ? hero.slice(11, 16) : relative(m))}</strong>
            ${status ? `<small>${esc(status)}</small>` : ''}
          </span>${st ? stateHtml(m) : ''}
        </div>${waits ? footHtml([m]) : ''}</section>
        <div class="mo-docs" id="mo-docs"></div>
        ${details ? `<div class="mo-details">${details}</div>` : ''}
        ${srcLine ? `<p class="mo-src">${srcLine}${src.link ? ` · <a href="${esc(src.link)}" target="_blank" rel="noopener">לפתיחה ב-Gmail</a>` : ''}</p>` : ''}
        <div class="ds-actions">
          ${m.status === 'proposed'
            ? `<button type="button" class="btn btn-amber mo-approve">${ICON.check} להזכיר לי</button><button type="button" class="btn btn-ghost mo-del">לא רלוונטי</button>`
            : `<button type="button" class="btn btn-ghost mo-edit">${ICON.edit} עריכה</button>
               ${waits && st === 'bell' ? `<button type="button" class="btn btn-ghost mo-test">${ICON.bell} בדיקה</button>` : ''}
               <button type="button" class="btn btn-ghost mo-del">${ICON.trash} מחיקה</button>`}
        </div>
        ${waits && !reached() ? `<div class="mo-under">${st === 'cal' ? '<button type="button" class="mo-link mo-again">הוספה שוב ליומן</button>' : ''}${push === 'install' ? '<button type="button" class="mo-link mo-inst">התראות באייפון</button>' : push === 'off' && st === 'cal' ? '<button type="button" class="mo-link mo-on">הפעלת התראות</button>' : ''}</div>` : ''}`,
      onOpen: (body) => {
        paintDocs(body.querySelector('#mo-docs'), m);
        body.querySelector('.mo-edit')?.addEventListener('click', () => TripPages.closeSheet(() => openForm(m)));
        const on = (sel, fn) => body.querySelector(sel)?.addEventListener('click', (e) => busy(e.currentTarget, fn));
        on('.mo-again', () => toCalendar([m]));
        on('.mo-test', testPush);
        on('.mo-on', async () => { await turnOn(); TripPages.closeSheet(); });
        on('.mo-inst', () => TripPages.closeSheet(installSheet));
        // the foot's press changes what this sheet says, so it hands back to the page
        body.querySelectorAll('.mo-fix [data-act]').forEach((b) => {
          b.onclick = () => busy(b, async () => {
            if (b.dataset.act === 'cal') await toCalendar([m]); else await turnOn();
            TripPages.closeSheet();
          });
        });
        body.querySelector('.mo-approve')?.addEventListener('click', async (e) => {
          e.currentTarget.disabled = true;
          TripPages.closeSheet(() => approveMany([m]));
        });
        body.querySelector('.mo-del')?.addEventListener('click', () => {
          TripPages.closeSheet(() => removeWithUndo([m], m.status === 'proposed' ? 'ההצעה הוסרה' : 'התזכורת נמחקה'));
        });
      },
    });
    TRIPMAKER.track?.('moment_open', { code: ctx.trip.share_code, kind: m.kind, source: (m.source || {}).type || 'manual' });
  }

  // the documents a moment opens: from the phone, big enough to scan; a document the
  // phone does not hold says so — and offers Gmail when it came from there
  async function paintDocs(el, m) {
    if (!el) return;
    const refs = m.docs || [];
    if (!refs.length) { el.remove(); return; }
    const matched = await docsFor(m);
    const html = matched.map(({ ref, doc }, i) => {
      if (!doc) {
        return `<div class="mo-doc mo-doc-missing" data-i="${i}">
          <span class="mo-doc-ic" aria-hidden="true">${ICON.file}</span>
          <span class="mo-doc-text"><b>${esc(ref.name)}</b><small>${ref.message ? 'עוד לא במכשיר הזה' : 'שמור במכשיר שממנו נוסף'}</small></span>
          ${ref.message ? '<button type="button" class="btn btn-ghost mo-doc-fetch">להוריד מהמייל</button>' : ''}
        </div>`;
      }
      const url = URL.createObjectURL(doc.blob);
      urls.push(url);
      const image = /^image\//.test(doc.type || '');
      return `<div class="mo-doc${image ? ' is-image' : ''}" data-i="${i}">
        ${image ? `<img class="mo-doc-img" src="${url}" alt="${esc(doc.name)}" title="לחיצה להגדלה">` : `<span class="mo-doc-ic" aria-hidden="true">${ICON.file}</span>`}
        <span class="mo-doc-text"><b>${esc(doc.name)}</b><small>שמור במכשיר, נפתח גם בלי קליטה</small></span>
        <a class="btn btn-amber" href="${url}" target="_blank" rel="noopener">${ICON.open} פתיחה</a>
      </div>`;
    }).join('');
    el.innerHTML = html;
    el.querySelectorAll('.mo-doc-img').forEach((img) => { img.onclick = () => TRIPMAKER.openLightbox(img.src); });
    el.querySelectorAll('.mo-doc-fetch').forEach((b) => {
      b.onclick = async () => {
        b.disabled = true;
        b.textContent = 'מורידים…';
        try {
          await fetchFromGmail(matched[+b.closest('.mo-doc').dataset.i].ref);
          await paintDocs(el, m);
          TripPages.toast('המסמך נשמר במכשיר ✓', 'ok');
        } catch { b.disabled = false; b.textContent = 'להוריד מהמייל'; TripPages.toast('לא הצלחנו להוריד מהמייל — האם Gmail מחובר לחשבון הזה?'); }
      };
    });
  }

  // ---- writing ----

  function replaceRows(rows) {
    const cur = list();
    for (const r of rows) {
      const i = cur.findIndex((m) => m.id === r.id);
      if (i >= 0) cur[i] = r; else cur.push(r);
    }
    cur.sort((a, b) => new Date(a.starts_at) - new Date(b.starts_at) || a.id - b.id);
    ctx.state.moments = cur;
    paint();
  }

  // gone at once, and back with one tap: the same words, the same hour, a row of its own
  async function removeWithUndo(rows, said) {
    const ids = rows.map((m) => m.id);
    ctx.state.moments = list().filter((x) => !ids.includes(x.id));
    paint();
    const done = Promise.all(rows.map((m) => api(`/${m.id}`, { method: 'DELETE' })));
    done.then(() => { loading = null; if (slots) load(); }).catch((err) => { replaceRows(rows); TripPages.toast(err.message || 'המחיקה נכשלה'); });
    if (typeof TMMotion === 'undefined' || !TMMotion.undoToast) { TripPages.toast(said, 'ok'); return; }
    TMMotion.undoToast(said, {
      onUndo: async () => {
        try {
          await done;
          const back = rows.map((m) => ({ kind: m.kind, title: m.title, local_time: m.local_time, tz: m.tz, starts_at: m.starts_at, lead_minutes: m.lead_minutes, details: m.details, docs: m.docs, source: m.source, status: m.status, rang: !!m.notified_at, stop: false }));
          const r = await api('', { method: 'POST', body: JSON.stringify({ moments: back }) });
          replaceRows(r.moments || []);
        } catch (err) { TripPages.toast(err.message || 'השחזור נכשל'); }
      },
    });
  }

  // a proposal becomes a live moment: its documents come down from Gmail to this phone
  // (when they can), then the row flips to active
  async function approveMany(rows) {
    let fetched = 0;
    for (const m of rows) {
      try {
        for (const ref of m.docs || []) {
          if (!ref.message) continue;
          const have = await TripDocs.find(ctx, [ref.name]).catch(() => []);
          if (!have.length) { await fetchFromGmail(ref).then(() => fetched++).catch(() => {}); }
        }
        const updated = await api(`/${m.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'active' }) });
        replaceRows([updated]);
      } catch (err) { TripPages.toast(err.message || 'האישור נכשל'); return; }
    }
    settled(rows.map((m) => byId(m.id)).filter(Boolean));
    TRIPMAKER.track?.('moments_approved', { code: ctx.trip.share_code, count: rows.length, fetched });
  }

  // ---- saved: will it ring? ----

  // After anything that sets a reminder. Where a push arrives, one line says when. Where it
  // would not, this is the moment to ask — the traveller has just said what matters to them —
  // and the ask is one tap, never a promise.
  function settled(rows) {
    const live = rows.filter((m) => m && isLive(m) && ringAt(m) > Date.now());
    const one = live[0];
    if (!live.length || reached() || push === null) {
      TripPages.toast(!one ? 'נשמר ✓' : live.length > 1 ? `${live.length} תזכורות נשמרו ✓` : `נזכיר ${ringLabel(one.local_time, one.lead_minutes)} ✓`, 'ok');
      return;
    }
    // on the page itself the card says it, with the press that fixes it: no second question
    if (slots) {
      const card = slots.body.querySelector(`[data-id="${one.id}"]`);
      card?.classList.add('is-new');
      (slots.body.querySelector('.mo-fix') || card)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      return;
    }
    const wasThere = live.some((m) => calMap()[m.id]);
    const bell = push === 'off' ? `<button type="button" class="btn btn-amber mo-go-push">${ICON.bell}<span>התראה בטלפון</span></button>` : '';
    const cal = `<button type="button" class="btn ${bell ? 'btn-ghost' : 'btn-amber'} mo-go-cal">${ICON.cal}<span>${wasThere ? 'לעדכן ביומן של הטלפון' : 'ביומן של הטלפון'}</span></button>`;
    TripPages.sheet('moment-reach', {
      title: 'נשמר. איפה להזכיר לכם?',
      sub: live.length === 1 ? esc(`${one.title} · ${ringLabel(one.local_time, one.lead_minutes)}`) : `${live.length} תזכורות`,
      cls: 'moment-card',
      html: `<div class="mo-choices">${bell}${cal}${push === 'install' ? `<button type="button" class="btn btn-ghost mo-go-install">${ICON.bell}<span>התראה, דרך מסך הבית</span></button>` : ''}
          <button type="button" class="mo-link mo-go-no">לא עכשיו</button></div>`,
      onOpen: (body) => {
        const on = (sel, fn) => { const b = body.querySelector(sel); if (b) b.onclick = () => fn(b); };
        on('.mo-go-push', (b) => busy(b, async () => {
          try { await turnOn(); } catch (err) { push = await readPush(); paint(); if (push === 'blocked') b.remove(); throw err; }
          TripPages.closeSheet(() => TripPages.toast(live.length === 1 ? `נזכיר ${ringLabel(one.local_time, one.lead_minutes)} ✓` : 'ההתראות פועלות ✓', 'ok'));
        }));
        on('.mo-go-cal', (b) => busy(b, async () => { await toCalendar(live); TripPages.closeSheet(); }));
        on('.mo-go-install', () => TripPages.closeSheet(installSheet));
        on('.mo-go-no', () => TripPages.closeSheet());
      },
    });
  }

  // ---- the form ----

  // Whose clock an hour is written on, before anyone has to think about it: at home before
  // the trip and after it, at home for the flight out, and otherwise where that day is.
  function zoneFor(date, kind, time = null) {
    const start = ctx.trip.start_date ? TRIPMAKER.isoDate(new Date(ctx.trip.start_date)) : null;
    if (!start || !date) return tz || HOME_TZ;
    const day = Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`)) / 86400000) + 1;
    if (day < 1 || day > (ctx.trip.days || 1) || (day === 1 && (kind === 'flight' || (kind === 'transport' && leaves && time && time < leaves)))) return HOME_TZ;
    if (day > 1 && (kind === 'flight' || kind === 'transport')) return zones[day - 1] || tz || HOME_TZ;
    return zones[day] || tz || HOME_TZ;
  }
  // the instant a wall clock in `zone` shows `local` (the server's zonedToUtc, for the live line)
  function instantOf(local, zone) {
    const want = Date.parse(`${local}:00Z`);
    const wall = (t) => {
      const p = {};
      for (const { type, value } of new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(new Date(t))) p[type] = value;
      return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute);
    };
    let t = want;
    try { for (let i = 0; i < 2; i++) t = want - (wall(t) - t); } catch { return NaN; }
    return t;
  }
  const zoneChoices = (extra) => [...new Set([extra, tz, ...Object.values(zones), HOME_TZ, 'Europe/London', 'Europe/Paris', 'Europe/Athens', 'Asia/Dubai', 'Asia/Bangkok', 'Asia/Tokyo', 'America/New_York', 'America/Los_Angeles'].filter(Boolean))];

  // `preset`: { kind, title, date, time, tz, details, docs, source } — from the itinerary, a
  // stop's sheet, a document
  async function openForm(existing, preset = null) {
    const m = existing || preset || {};
    // the clocks come from the server: a form opened before them wrote a Tokyo train on
    // Israel's clock, seven hours off. A short wait, and never longer than that.
    if (!tz && navigator.onLine) await Promise.race([load(), new Promise((r) => setTimeout(r, 2500))]);
    let kind = KIND_KEYS.includes(m.kind) ? m.kind : 'other';
    let kindPicked = !!m.kind;
    let lead = Number.isInteger(m.lead_minutes) ? m.lead_minutes : KINDS[kind].lead;
    let leadPicked = Number.isInteger(m.lead_minutes);
    const local = m.local_time || '';
    const today = TRIPMAKER.isoDate(new Date());
    const start = ctx.trip.start_date ? TRIPMAKER.isoDate(new Date(ctx.trip.start_date)) : '';
    const last = start ? new Date(Date.parse(`${start}T00:00:00Z`) + ((ctx.trip.days || 1) - 1) * 86400000).toISOString().slice(0, 10) : '';
    const date = local.slice(0, 10) || m.date || (start && today >= start && today <= last ? today : start >= today ? start : '');
    const time = local.slice(11, 16) || m.time || (date && KINDS[kind].at) || '';
    let zone = m.tz || zoneFor(date, kind, time);
    let zonePicked = !!m.tz;
    const d = m.details || {};
    const deviceDocs = typeof TripDocs !== 'undefined' ? await TripDocs.all(ctx).catch(() => []) : [];
    const chosen = new Set((m.docs || []).map((x) => x.name));
    // two photos off an iPhone share the name "image.jpg": the size says which one was ticked
    const picked = (x) => (m.docs || []).some((r) => r.name === x.name && (!r.size || r.size === x.size || deviceDocs.filter((o) => o.name === x.name).length === 1));
    const extras = chosen.size + Object.keys(d).filter((k) => ['code', 'number', 'address', 'seat', 'gate', 'platform', 'note'].includes(k)).length;
    TripPages.sheet('moment-form', {
      title: existing ? 'עריכת תזכורת' : 'תזכורת חדשה',
      cls: 'moment-card',
      html: `
        <form class="mo-form" id="mo-form" novalidate>
          <label class="mo-field"><span>על מה?</span><input name="title" type="text" maxlength="120" required enterkeyhint="done" placeholder="טיסה לרומא" value="${esc(m.title || '')}"></label>
          <div class="mo-chips mo-kinds" role="radiogroup" aria-label="סוג">${KIND_KEYS.map((k) => `<button type="button" class="mo-chip" role="radio" data-kind="${k}">${KIND_ICON[k]}<span>${KINDS[k].short}</span></button>`).join('')}</div>
          <div class="mo-grid">
            <label class="mo-field"><span>תאריך</span>${pickTile('date', 'date', date, ICON.cal, 'בחרו תאריך')}</label>
            <label class="mo-field"><span id="mo-hint"></span>${pickTile('time', 'time', time, ICON.clock, 'בחרו שעה')}</label>
          </div>
          <div class="mo-field"><span>כמה זמן לפני?</span><div class="mo-chips mo-leads" role="radiogroup" aria-label="כמה זמן לפני"></div></div>
          <div class="mo-result" aria-live="polite"><span class="mo-result-t"></span>
            <label class="mo-zone"><span></span><select name="tz" aria-label="לפי איזה שעון"></select></label></div>
          <details class="mo-more"${extras ? ' open' : ''}><summary>כרטיס ופרטי הזמנה</summary>
            <div class="mo-doclist" id="mo-doclist">
              ${deviceDocs.map((x) => `<label class="mo-docpick"><input type="checkbox" name="doc" value="${esc(x.name)}" data-size="${x.size || ''}"${picked(x) ? ' checked' : ''}><span>${esc(x.name)}</span></label>`).join('')}
              ${[...chosen].filter((n) => !deviceDocs.some((x) => x.name === n)).map((n) => `<label class="mo-docpick is-missing"><input type="checkbox" name="doc" value="${esc(n)}" checked><span>${esc(n)} <small>לא במכשיר הזה</small></span></label>`).join('')}
              <div class="mo-docadds"><label class="mo-docadd"><input type="file" id="mo-docfile" accept="image/*,application/pdf,.pdf" hidden><span>${ICON.file} קובץ</span></label>${TripPages.canSnap ? `<button type="button" class="mo-docadd mo-docsnap"><span>${ICON.camera} צילום</span></button>` : ''}</div>
            </div>
            <div class="mo-grid">
              <label class="mo-field"><span>מספר הזמנה</span><input name="code" type="text" maxlength="120" value="${esc(d.code || '')}"></label>
              <label class="mo-field"><span>מספר טיסה או קו</span><input name="number" type="text" maxlength="120" value="${esc(d.number || '')}"></label>
              <label class="mo-field"><span>מושב</span><input name="seat" type="text" maxlength="120" value="${esc(d.seat || '')}"></label>
              <label class="mo-field"><span>שער או רציף</span><input name="gate" type="text" maxlength="120" value="${esc(d.gate || d.platform || '')}"></label>
            </div>
            <label class="mo-field"><span>כתובת</span><input name="address" type="text" maxlength="300" value="${esc(d.address || '')}"></label>
            <label class="mo-field"><span>הערה</span><input name="note" type="text" maxlength="300" value="${esc(d.note || '')}"></label>
          </details>
          <button type="submit" class="btn btn-amber mo-save">שמירה</button>
        </form>`,
      onOpen: (body) => {
        const form = body.querySelector('#mo-form');
        const f = form.elements;
        const saveBtn = form.querySelector('.mo-save');
        const localNow = () => (f.date.value && f.time.value ? `${f.date.value}T${f.time.value}` : null);

        // everything the hour decides, repainted together: which leads are still ahead, the
        // sentence that says when the phone rings, and whether there is anything to save
        const sync = () => {
          form.querySelectorAll('.mo-kinds .mo-chip').forEach((b) => { const on = b.dataset.kind === kind; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); });
          form.querySelector('#mo-hint').textContent = KINDS[kind].when;
          if (!zonePicked) zone = zoneFor(f.date.value, kind, f.time.value);
          const loc = localNow();
          const at = loc ? instantOf(loc, zone) : NaN;
          const left = (at - Date.now()) / 60000;
          const choices = [...new Set([...KINDS[kind].leads, lead])].sort((a, b) => a - b);
          const open = (v) => !Number.isFinite(left) || v < left;
          if (!leadPicked && Number.isFinite(left) && left > 0 && !open(lead)) lead = choices.filter(open).pop() ?? 0;
          form.querySelector('.mo-leads').innerHTML = choices.map((v) => `<button type="button" class="mo-chip${v === lead ? ' on' : ''}" role="radio" aria-checked="${v === lead}" data-lead="${v}"${open(v) ? '' : ' disabled'}><span>${v ? leadText(v, { prefix: '' }) : 'בזמן עצמו'}</span></button>`).join('');
          form.querySelectorAll('.mo-leads .mo-chip').forEach((b) => { b.onclick = () => { lead = +b.dataset.lead; leadPicked = true; sync(); }; });
          const res = form.querySelector('.mo-result');
          const txt = res.querySelector('.mo-result-t');
          const gone = Number.isFinite(left) && left <= 0;
          res.classList.toggle('is-bad', gone);
          res.hidden = !loc;
          if (loc) txt.innerHTML = gone ? 'השעה הזו כבר עברה' : left <= lead ? `${ICON.bell}<b>התזכורת תישלח מיד</b>` : (() => {
            const iso = ringLocal(loc, lead);
            return `<span>${iso.slice(0, 10) === loc.slice(0, 10) ? 'נזכיר ב־' : `נזכיר ${esc(shortDay(iso))} ב־`}</span><strong>${iso.slice(11, 16)}</strong>`;
          })();
          res.querySelector('.mo-zone span').textContent = tzLabel(zone);
          const sel = f.tz;
          if (sel.dataset.zone !== zone) {
            sel.innerHTML = zoneChoices(zone).map((z) => `<option value="${esc(z)}"${z === zone ? ' selected' : ''}>${esc(tzLabel(z))}</option>`).join('');
            sel.dataset.zone = zone;
          }
          // a trip in one's own country has one clock, and nothing to ask about it
          res.querySelector('.mo-zone').hidden = zone === HOME_TZ && (!tz || tz === HOME_TZ);
        };
        // a hotel's usual hour comes with its kind, and leaves with it unless it was touched
        const setKind = (k) => {
          const old = KINDS[kind].at || '';
          kind = k;
          if (!leadPicked) lead = KINDS[kind].lead;
          if (f.time.value === old || !f.time.value) { f.time.value = KINDS[kind].at || ''; f.time.dispatchEvent(new Event('input')); } else sync();
        };
        f.title.addEventListener('input', () => {
          const g = !kindPicked && guessKind(f.title.value);
          if (g && g !== kind) { setKind(g); revealKind(); }
        });
        const revealKind = () => form.querySelector('.mo-kinds .on')?.scrollIntoView({ block: 'nearest', inline: 'center' });
        f.tz.onchange = () => { zone = f.tz.value; zonePicked = true; sync(); };
        body.querySelectorAll('.mo-pick').forEach((tile) => {
          const inp = tile.querySelector('input');
          const val = tile.querySelector('.mo-pick-val');
          const paintTile = () => {
            val.textContent = pickLabel(inp.type, inp.value) || val.dataset.empty;
            tile.classList.toggle('has-value', !!inp.value);
            if (inp.value) tile.classList.remove('is-error');
            if (!leadPicked) lead = KINDS[kind].lead;
            sync();
          };
          inp.addEventListener('input', paintTile);
          inp.addEventListener('change', paintTile);
          // desktop browsers open the picker only from its own little icon; open it from the whole tile
          tile.addEventListener('click', (e) => { if (e.target === inp && inp.showPicker) { try { inp.showPicker(); } catch (_) {} } });
        });
        form.querySelectorAll('.mo-kinds .mo-chip').forEach((b) => { b.onclick = () => { kindPicked = true; setKind(b.dataset.kind); }; });
        sync();
        revealKind();
        // the label already opens its own file input; open it by hand only where that did not happen
        body.querySelector('.mo-docadd').onclick = (e) => { if (e.target.id !== 'mo-docfile') { e.preventDefault(); body.querySelector('#mo-docfile').click(); } };
        const addDoc = async (file) => {
          if (!file) return;
          const ok = await TripDocs.stash(ctx, file);
          const lab = document.createElement('label');
          lab.className = 'mo-docpick';
          lab.innerHTML = `<input type="checkbox" name="doc" value="${esc(file.name)}" data-size="${file.size || ''}" checked><span>${esc(file.name)}</span>`;
          body.querySelector('.mo-docadds').before(lab);
          TripPages.toast(ok ? 'הקובץ נשמר במכשיר ✓' : 'הקובץ כבר במסמכים', 'ok');
        };
        body.querySelector('#mo-docfile').onchange = (e) => addDoc(e.target.files[0]);
        const snapBtn = body.querySelector('.mo-docsnap');
        if (snapBtn) snapBtn.onclick = () => TripPages.snap(addDoc);
        form.onsubmit = async (e) => {
          e.preventDefault();
          // our own check: the native bubble would point at an invisible picker
          if (!f.title.value.trim()) { f.title.focus(); TripPages.toast('על מה להזכיר? למשל: טיסה לרומא'); return; }
          const empty = ['date', 'time'].filter((n) => !f[n].value);
          if (empty.length) {
            empty.forEach((n) => f[n].closest('.mo-pick').classList.add('is-error'));
            TripPages.toast(empty.length === 2 ? 'חסרים תאריך ושעה' : empty[0] === 'date' ? 'חסר תאריך' : 'חסרה שעה');
            return;
          }
          if (instantOf(localNow(), zone) <= Date.now()) { TripPages.toast('השעה הזו כבר עברה'); return; }
          const docs = [...form.querySelectorAll('input[name=doc]:checked')].map((cb) => {
            const size = +cb.dataset.size || null;
            const prevs = (m.docs || []).filter((x) => x.name === cb.value);
            const prev = prevs.find((x) => size && x.size === size) || prevs[0];
            return { ...(prev || {}), name: cb.value, size: size || (prev && prev.size) };
          });
          const payload = {
            kind, title: f.title.value.trim(), local_time: localNow(), tz: zone, lead_minutes: lead,
            // what the form has no field for (terminal, carrier, the two ends) stays as it was
            details: { ...d, platform: undefined, gate: undefined, [kind === 'transport' ? 'platform' : 'gate']: f.gate.value, code: f.code.value, number: f.number.value, address: f.address.value, seat: f.seat.value, note: f.note.value },
            docs,
          };
          saveBtn.disabled = true;
          try {
            let row;
            let plan;
            if (existing) {
              ({ plan, ...row } = await api(`/${existing.id}`, { method: 'PATCH', body: JSON.stringify(payload) }));
            } else {
              const r = await api('', { method: 'POST', body: JSON.stringify({ ...payload, source: preset && preset.source ? preset.source : { type: 'manual' } }) });
              [row] = r.moments || [];
              plan = r.plan;
            }
            const src = (preset && preset.source) || {};
            offers = offers.filter((o) => !(src.type === 'item' && o.source.item === src.item && o.source.hotel === src.hotel));
            replaceRows(row ? [row] : []);
            if (plan) ctx.reload?.(); // the itinerary took the hour from here
            TripPages.closeSheet(() => settled([row]));
            TRIPMAKER.track?.('moment_saved', { code: ctx.trip.share_code, kind, edit: !!existing, docs: docs.length, from: src.type || 'manual', reach: push });
          } catch (err) { saveBtn.disabled = false; TripPages.toast(err.message || 'השמירה נכשלה'); }
        };
      },
    });
  }

  // ---- proposals: what the AI read, waiting for a tick ----

  // `onImport(selected)` writes the ticked ones; the sheet only collects the decision
  function proposalsSheet(proposals, { title, sub, onImport }) {
    const ok = proposals.filter((p) => !p.error);
    TripPages.sheet('moment-proposals', {
      title, sub, cls: 'moment-card',
      html: ok.length ? `
        <div class="mo-props">${proposals.map((p, i) => p.error
          ? `<div class="mo-prop is-error"><span class="mo-prop-text"><b>${esc(p.title || 'הזמנה שלא הצלחנו לקרוא')}</b><small>${esc(p.error)}</small></span></div>`
          : `<label class="mo-prop"><input type="checkbox" data-i="${i}" checked>
              <span class="mo-prop-text"><b>${esc(p.title)}</b>
                <small>${esc(whenLine(p))}${p.day ? ` · יום ${p.day}` : ''}</small>
                ${[p.details && p.details.code && `הזמנה ${p.details.code}`, p.details && p.details.number, p.hotel && 'המלון יתווסף לרשימת המלונות', p.day && (p.kind === 'flight' || p.kind === 'transport') && 'תחנת נסיעה תתווסף למסלול'].filter(Boolean).map((t) => `<small>${esc(t)}</small>`).join('')}
                ${(p.attachments || []).length ? `<small>${p.attachments.map((a) => esc(a.name)).join(', ')} · יישמרו במכשיר</small>` : ''}
              </span></label>`).join('')}</div>
        <div class="ds-actions"><button type="button" class="btn btn-amber mo-import">${ICON.check} <span>להזכיר לי</span></button><button type="button" class="btn btn-ghost mo-cancel">לא עכשיו</button></div>`
        : `<p class="mo-nodocs">${proposals.length ? proposals.map((p) => esc(p.error)).join('<br>') : 'לא נמצאו כאן שעות של טיסה, נסיעה, כרטיס או צ׳ק-אין. אפשר להוסיף תזכורת ידנית.'}</p>
           <div class="ds-actions"><button type="button" class="btn btn-ghost mo-cancel">סגירה</button></div>`,
      onOpen: (body) => {
        body.querySelector('.mo-cancel').onclick = () => TripPages.closeSheet();
        const boxes = [...body.querySelectorAll('input[type=checkbox]')];
        const btn = body.querySelector('.mo-import');
        const sync = () => { const n = boxes.filter((b) => b.checked).length; btn.disabled = !n; btn.querySelector('span').textContent = n > 1 ? `להזכיר לי על ${n}` : 'להזכיר לי'; };
        boxes.forEach((b) => { b.onchange = sync; });
        if (btn) btn.onclick = async () => {
          btn.disabled = true;
          btn.querySelector('span').textContent = 'שומרים…';
          try {
            const done = await onImport(boxes.filter((b) => b.checked).map((b) => proposals[+b.dataset.i]));
            TripPages.closeSheet(() => settled(done || []));
          } catch (err) { btn.disabled = false; sync(); TripPages.toast(err.message || 'הייבוא נכשל'); }
        };
      },
    });
  }

  // the ticked proposals → moments: attachments down to the phone first (so the moment
  // knows which of them actually landed), then one POST, status active
  async function importProposals(selected, { fetchAttachments = true } = {}) {
    if (!selected.length) return [];
    const payload = [];
    let fetched = 0;
    for (const p of selected) {
      const docs = [];
      for (const a of (p.attachments || []).slice(0, 6)) {
        const ref = { name: a.name, size: a.size, message: (p.source || {}).id, attachment: a.id, mime: a.mime };
        if (fetchAttachments && ref.message) {
          try { await fetchFromGmail(ref); fetched++; } catch { /* the name stays; the sheet offers Gmail again */ }
        }
        docs.push(ref);
      }
      if (p.docs) docs.push(...p.docs.filter((d) => !docs.some((x) => x.name === d.name)));
      payload.push({ kind: p.kind, title: p.title, local_time: p.local_time, tz: p.tz, lead_minutes: p.lead_minutes, details: p.details, hotel: p.hotel, docs, source: p.source, status: 'active' });
    }
    const r = await api('', { method: 'POST', body: JSON.stringify({ moments: payload }) });
    replaceRows(r.moments || []);
    const n = (r.moments || []).length;
    // a hotel or a travel stop may have landed on the trip too — the page re-reads it
    if (r.plan) ctx.reload?.();
    TRIPMAKER.track?.('moments_imported', { code: ctx.trip.share_code, count: n, fetched, from: (payload[0] && payload[0].source && payload[0].source.type) || 'scan' });
    return r.moments || [];
  }

  // "מהמייל": the scan, and what to do when Gmail is not on yet
  async function scan() {
    const btn = slots && slots.tools.querySelector('#mo-scan');
    if (btn) { btn.disabled = true; btn.querySelector('span').textContent = 'קוראים…'; }
    try {
      const r = await api('/scan', { method: 'POST', body: '{}' });
      proposalsSheet(r.proposals || [], {
        title: `${ICON.mail} מה נמצא במייל`,
        sub: r.read ? `נקראו ${r.read} הודעות של הזמנות וכרטיסים מהחצי שנה האחרונה. סמנו מה שייך לטיול הזה.` : 'לא נמצאו הודעות של הזמנות או כרטיסים בחצי השנה האחרונה',
        onImport: (sel) => importProposals(sel),
      });
      TRIPMAKER.track?.('moments_scan', { code: ctx.trip.share_code, read: r.read, found: (r.proposals || []).filter((p) => !p.error).length });
    } catch (err) {
      if (err.status === 409) connectGmail(err.message);
      else if (err.quota) TripPages.toast(err.message);
      else TripPages.toast(err.message || 'הסריקה נכשלה');
    } finally {
      if (btn) { btn.disabled = false; btn.querySelector('span').textContent = 'מהמייל'; }
    }
  }

  function connectGmail(reason) {
    TripPages.sheet('moment-connect', {
      title: `${ICON.mail} לקרוא את המייל?`,
      sub: reason || 'Gmail לא מחובר',
      cls: 'moment-card',
      html: `
        <p class="mo-nodocs">צפי יחפש אישורים של טיסות, מלונות וכרטיסים ויציע תזכורת לכל אחד. קריאה בלבד, ואפשר לנתק בכל רגע.</p>
        <div class="ds-actions"><button type="button" class="btn btn-amber mo-connect">חיבור Gmail</button><button type="button" class="btn btn-ghost mo-cancel">לא עכשיו</button></div>`,
      onOpen: (body) => {
        body.querySelector('.mo-cancel').onclick = () => TripPages.closeSheet();
        body.querySelector('.mo-connect').onclick = () => {
          const next = location.pathname + '#moments';
          const p = new URLSearchParams({ t: TRIPMAKER.token || '', services: 'gmail', next });
          TRIPMAKER.track?.('connector_start', { service: 'gmail', from: 'moments' });
          location.href = `/api/connectors/google/start?${p}`;
        };
      },
    });
  }

  // a document on the מסמכים page → "תזכורת מהמסמך": the device reads its text (the same
  // ladder the folder tagging climbs), the server proposes the moments, the person ticks
  async function fromDoc(doc) {
    TripPages.toast('קוראים את המסמך…');
    let text = '';
    try { text = (await DocText.extract(doc.blob)).text; } catch { /* nothing read */ }
    if (!text || text.replace(/\s+/g, '').length < 20) { TripPages.toast('לא הצלחנו לקרוא את המסמך, אפשר למלא לבד'); return openForm(null, { docs: [{ name: doc.name, size: doc.size }] }); }
    try {
      const r = await api('/extract', { method: 'POST', body: JSON.stringify({ text, name: doc.name }) });
      const props = (r.proposals || []).map((p) => (p.error ? p : { ...p, docs: [{ name: doc.name, size: doc.size }] }));
      if (!TripPages.current() || TripPages.current() !== 'moments') { /* stays on the docs page; the sheet opens over it */ }
      proposalsSheet(props, {
        title: `תזכורות מתוך ${esc(doc.name)}`,
        onImport: (sel) => importProposals(sel, { fetchAttachments: false }),
      });
    } catch (err) {
      if (err.quota) TripPages.toast(err.message);
      else { TripPages.toast(err.message || 'הקריאה נכשלה — אפשר להוסיף ידנית'); openForm(null, { docs: [{ name: doc.name, size: doc.size }], source: { type: 'doc', name: doc.name } }); }
    }
  }

  // ---- wiring ----

  // `pageCtx`: { trip, state, canEdit, reload } from trip.js. state.moments is the list
  // the trip arrived with, and stays the one list every surface reads.
  function init(pageCtx) {
    ctx = pageCtx;
    tz = null; zones = {}; leaves = null; offers = []; devices = null; push = null; loading = null;
    if (!Array.isArray(ctx.state.moments)) ctx.state.moments = [];
    TripPages.register('moments', {
      title: 'תזכורות',
      render,
      onClose,
    });
    badge();
    openFromHash();
    window.addEventListener('popstate', openFromHash);
  }

  // /trip/CODE#moment-12 — the push's landing. The page opens first (it holds the list)
  // and the sheet over it; the hash becomes the page's, so back closes cleanly.
  function openFromHash() {
    const h = HASH.exec(location.hash);
    if (!h) return;
    const id = +h[1];
    history.replaceState(null, '', location.pathname + location.search);
    if (TripPages.current() !== 'moments') TripPages.open('moments', { still: true });
    const m = byId(id);
    if (m) setTimeout(() => openSheet(m), 60);
    else TripPages.toast('התזכורת הזו כבר לא בטיול');
  }

  // ---- on a stop's own sheet (trip-calendar.js) ----

  // the reminder this stop already has, or the way to set one — the shortest road there is:
  // the name, the day and the hour are the stop's own
  function stopRow(it) {
    if (!ctx || !it.id || !ctx.trip.start_date) return '';
    const day = new Date(Date.parse(`${TRIPMAKER.isoDate(new Date(ctx.trip.start_date))}T00:00:00Z`) + (it.day_number - 1) * 86400000).toISOString().slice(0, 10);
    if (day < TRIPMAKER.isoDate(new Date())) return '';
    const m = list().find((x) => x.item_id === it.id && x.status === 'active');
    return `<button type="button" class="pm-setting stop-remind">
      <span class="pm-setting-ic">${ICON.bell}</span>
      <span class="pm-setting-text"><span class="pm-setting-title">${m ? `תזכורת ${esc(ringLabel(m.local_time, m.lead_minutes))}` : 'להזכיר לי לפני'}</span></span>
      <span class="stop-remind-go">${m ? ICON.edit : ICON.plus}</span>
    </button>`;
  }
  function wireStop(it, body, close) {
    const b = body.querySelector('.stop-remind');
    if (!b) return;
    b.onclick = () => {
      const m = list().find((x) => x.item_id === it.id && x.status === 'active');
      const day = new Date(Date.parse(`${TRIPMAKER.isoDate(new Date(ctx.trip.start_date))}T00:00:00Z`) + (it.day_number - 1) * 86400000).toISOString().slice(0, 10);
      const t = /^([01]?\d|2[0-3]):([0-5]\d)/.exec(String((it.transit && it.transit.dep) || it.time_label || '').trim());
      const kind = guessKind(it.title) || (it.category === 'אטרקציה' ? 'activity' : it.category === 'נסיעה' ? 'transport' : 'other');
      close(() => openForm(m || null, m ? null : { kind, title: it.title, date: day, time: t ? `${t[1].padStart(2, '0')}:${t[2]}` : '', source: { type: 'item', item: it.id } }));
    };
  }

  // the same row on a leg's own sheet (web/src/trip/transit.jsx), as a neighbour of what
  // Preact draws there and not inside it
  function onLeg(it, modal, close) {
    if (!modal) return;
    modal.querySelector('.tr-remind')?.remove();
    const html = it && stopRow(it);
    if (!html) return;
    const row = document.createElement('div');
    row.className = 'tr-remind';
    row.innerHTML = html;
    modal.querySelector('.tr-body').after(row);
    wireStop(it, row, (then) => { close(); setTimeout(then, 260); });
  }

  // the chats changed the moments (lib/plan-actions.js sideState) or the trip reloaded
  function refresh(rows) {
    if (!ctx) return;
    if (Array.isArray(rows)) ctx.state.moments = rows;
    badge();
    paint();
  }

  return { init, refresh, moreDesc, fromDoc, openForm, scan, openSheet, stopRow, wireStop, onLeg };
})();
