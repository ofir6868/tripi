// Moments — the things on a trip that happen at a clock time and must not be missed: the
// bus whose e-ticket is a photo in the app, the flight, the hotel check-in, the QR code
// Japan wants at the border. Each one is a row in trip_moments, and the whole point of
// the row is the push that arrives BEFORE it (lib/reminders.js): "the bus leaves in 45
// minutes" with the ticket one tap away — and the tap works with no signal, because the
// documents it opens never left the phone (public/js/trip-docs.js; the moment only
// carries their names and the page matches them in IndexedDB).
//
// Where moments come from, and the rule that holds for all of them — nothing becomes a
// moment without the traveller: the planning and recommendations chats write one when a
// ticket or a confirmation is handed to them (lib/plan-actions.js, `moment_add` — the same
// card, the same undo as a hotel); the מסמכים page offers one for a document it read; a
// Gmail scan (routes/moments.js) finds bookings in the traveller's own mail and PROPOSES
// them, status 'proposed', until they are ticked; and a form adds one by hand. A moment
// about a hotel also puts the hotel on the trip's hotel list, and one about a flight or a
// bus writes the travel stop, so what the mail knows shows up where the plan is read.
//
// Time is the hard part. A bus at 08:30 is 08:30 where the bus is, not in Jerusalem and
// not on the server, so every moment keeps the local clock it was written in (local_time
// + tz, IANA) beside the instant the push is computed from (starts_at). The zone comes
// from whoever knew it — the model names the city's zone, the form derives it from the
// destination's coordinates (Open-Meteo answers `timezone` for free, cached a year) — and
// an unknown zone is never guessed as the server's: the moment is refused, with a reason.
const { pool } = require('./db');
const { cacheGet, cacheSet } = require('./api-budget');
const COUNTRIES = require('../public/js/countries.js');
const AIRPORTS = require('../public/js/airports.js');
// the kinds, their default lead times and the words — shared with the browser
const { KINDS, KIND_KEYS, DETAIL_KEYS, leadText } = require('../public/js/moment-kinds.js');
const clock = require('./clock');
const { keepAlive } = require('./background');

const HOME_TZ = 'Asia/Jerusalem'; // where the travellers leave from, and come back to

const STATUSES = ['active', 'proposed', 'done'];
const MAX_LEAD = 7 * 24 * 60;
const MAX_DOCS = 6;

// ---------- time zones ----------

function validTz(tz) {
  if (typeof tz !== 'string' || !/^[A-Za-z_]+(?:\/[A-Za-z0-9_+-]+){1,2}$|^UTC$/.test(tz)) return false;
  try { new Intl.DateTimeFormat('en-US', { timeZone: tz }); return true; } catch { return false; }
}

const LOCAL = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::\d{2})?$/;

// the wall clock a zone shows for an instant, as the parts of a UTC date
function wallParts(date, tz) {
  const f = new Intl.DateTimeFormat('en-US', {
    timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
  });
  const p = {};
  for (const { type, value } of f.formatToParts(date)) p[type] = value;
  return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second);
}

// 'YYYY-MM-DDTHH:MM' as read on a clock in `tz` → the instant. Two rounds of
// correction cover a DST edge: the first guess takes the zone's offset at that instant,
// the second re-reads it where the first landed.
function zonedToUtc(local, tz) {
  const m = LOCAL.exec(String(local || '').trim());
  if (!m || !validTz(tz)) return null;
  const want = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
  if (!Number.isFinite(want)) return null;
  let guess = want;
  for (let i = 0; i < 2; i++) guess = want - (wallParts(new Date(guess), tz) - guess);
  const d = new Date(guess);
  return Number.isNaN(d.getTime()) ? null : d;
}

// the instant, as 'YYYY-MM-DDTHH:MM' on a clock in `tz`
function utcToZoned(date, tz) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime()) || !validTz(tz)) return null;
  const w = new Date(wallParts(date, tz));
  return w.toISOString().slice(0, 16);
}

// countries with one clock, for a destination that came with no coordinates. A country
// that spans zones (US, Canada, Australia, Russia, Brazil…) is deliberately absent — a
// wrong zone is a missed bus, and the form then asks for the coordinates' zone instead
// (Indonesia left the list on 2026-12-22: Bali is an hour ahead of Jakarta).
const COUNTRY_TZ = {
  IL: 'Asia/Jerusalem', JP: 'Asia/Tokyo', KR: 'Asia/Seoul', TH: 'Asia/Bangkok', VN: 'Asia/Ho_Chi_Minh', KH: 'Asia/Phnom_Penh',
  LA: 'Asia/Vientiane', SG: 'Asia/Singapore', MY: 'Asia/Kuala_Lumpur', PH: 'Asia/Manila', TW: 'Asia/Taipei', HK: 'Asia/Hong_Kong',
  IN: 'Asia/Kolkata', LK: 'Asia/Colombo', NP: 'Asia/Kathmandu', MV: 'Indian/Maldives', AE: 'Asia/Dubai', QA: 'Asia/Qatar', OM: 'Asia/Muscat',
  JO: 'Asia/Amman', EG: 'Africa/Cairo', TR: 'Europe/Istanbul', GE: 'Asia/Tbilisi', AM: 'Asia/Yerevan', AZ: 'Asia/Baku', CY: 'Asia/Nicosia',
  GR: 'Europe/Athens', IT: 'Europe/Rome', FR: 'Europe/Paris', ES: 'Europe/Madrid', PT: 'Europe/Lisbon', GB: 'Europe/London', IE: 'Europe/Dublin',
  DE: 'Europe/Berlin', NL: 'Europe/Amsterdam', BE: 'Europe/Brussels', CH: 'Europe/Zurich', AT: 'Europe/Vienna', CZ: 'Europe/Prague',
  HU: 'Europe/Budapest', PL: 'Europe/Warsaw', SK: 'Europe/Bratislava', SI: 'Europe/Ljubljana', HR: 'Europe/Zagreb', ME: 'Europe/Podgorica',
  RS: 'Europe/Belgrade', BA: 'Europe/Sarajevo', MK: 'Europe/Skopje', AL: 'Europe/Tirane', BG: 'Europe/Sofia', RO: 'Europe/Bucharest',
  DK: 'Europe/Copenhagen', SE: 'Europe/Stockholm', NO: 'Europe/Oslo', FI: 'Europe/Helsinki', IS: 'Atlantic/Reykjavik', EE: 'Europe/Tallinn',
  LV: 'Europe/Riga', LT: 'Europe/Vilnius', MT: 'Europe/Malta', LU: 'Europe/Luxembourg', MA: 'Africa/Casablanca', TZ: 'Africa/Dar_es_Salaam',
  KE: 'Africa/Nairobi', ZA: 'Africa/Johannesburg', ET: 'Africa/Addis_Ababa', SC: 'Indian/Mahe', MU: 'Indian/Mauritius', AR: 'America/Argentina/Buenos_Aires',
  PE: 'America/Lima', CO: 'America/Bogota', CR: 'America/Costa_Rica', PA: 'America/Panama', CU: 'America/Havana', UY: 'America/Montevideo',
  NZ: 'Pacific/Auckland', GT: 'America/Guatemala', CL: 'America/Santiago', BO: 'America/La_Paz', EC: 'America/Guayaquil',
};

// the zone of a point on the map — Open-Meteo answers it beside a one-day forecast, no
// key, and a zone does not change, so a year in the cache is still conservative
const TZ_SCOPE = 'tz';
async function tzFor(lat, lon) {
  if (!Number.isFinite(+lat) || !Number.isFinite(+lon)) return null;
  const key = `${(+lat).toFixed(1)},${(+lon).toFixed(1)}`;
  const hit = await cacheGet(TZ_SCOPE, key, { ttlDays: 365 });
  if (hit.hit) return hit.value;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 5000);
  try {
    const res = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${+lat}&longitude=${+lon}&daily=weather_code&forecast_days=1&timezone=auto`, { signal: ctrl.signal });
    if (!res.ok) return null;
    const tz = (await res.json()).timezone;
    if (!validTz(tz)) return null;
    await cacheSet(TZ_SCOPE, key, tz);
    return tz;
  } catch { return null; } finally { clearTimeout(timer); }
}

// a country's one clock, by its Hebrew (or English) name. The country table answers in lower
// case and this one is keyed in upper: until 2026-12-22 the lookup never matched, so a trip
// saved without coordinates had no clock at all, and its reminders were refused.
const ISLANDS_APART = new Set(['ES', 'PT', 'CL', 'EC']); // the Canaries, the Azores, Easter Island, the Galápagos
function countryTz(name, { sure = false } = {}) {
  const cc = String(COUNTRIES.ccByName(String(name || '').trim()) || '').toUpperCase();
  return (!(sure && ISLANDS_APART.has(cc)) && COUNTRY_TZ[cc]) || null;
}

// the zone a trip's clocks most likely run on: its first destination's — by the country when
// that country keeps one clock (nothing to ask anyone), else by the point on the map. null
// when honesty demands it.
async function tzForTrip(trip) {
  const dests = (Array.isArray(trip.destinations) ? trip.destinations : []).filter((d) => d && d.name);
  for (const d of dests) {
    const known = countryTz(d.country || d.name, { sure: true });
    if (known) return known;
    if (Number.isFinite(+d.lat) && Number.isFinite(+d.lon) && d.lat !== null) {
      const tz = await tzFor(d.lat, d.lon);
      if (tz) return tz;
    }
  }
  for (const name of [...dests.map((d) => d.country || d.name), trip.country, trip.destination]) {
    const tz = countryTz(name);
    if (tz) return tz;
  }
  return null;
}

// The clock of every trip day. One zone for the whole trip put a flight home from Osaka and
// a flight out of Tel Aviv on the same clock, and a Bangkok–Bali trip on Bangkok's. A trip
// whose countries keep one clock between them costs nothing to answer; otherwise each day
// asks for the zone of its own first pinned stop (cached for a year), and a day with no
// stop keeps the clock of the day before it. → { base, days: { 1: 'Asia/Tokyo', … } }
const ZONE_LOOKUPS = 12;
async function zonesForTrip(trip, items = []) {
  const base = await tzForTrip(trip);
  const n = Math.max(+trip.days || 1, 1);
  const dests = (Array.isArray(trip.destinations) ? trip.destinations : []).filter((d) => d && d.name);
  const clocks = new Set(dests.map((d) => countryTz(d.country || d.name, { sure: true })));
  const one = clocks.size === 1 && !clocks.has(null);
  const days = {};
  if (!one) {
    const points = new Map(); // rounded point → the days it speaks for
    for (let day = 1; day <= n; day++) {
      const it = items.find((x) => x.day_number === day && x.category !== 'נסיעה' && x.lat != null && x.lon != null);
      if (!it) continue;
      const key = `${(+it.lat).toFixed(0)},${(+it.lon).toFixed(0)}`;
      if (!points.has(key)) points.set(key, { it, days: [] });
      points.get(key).days.push(day);
    }
    await Promise.all([...points.values()].slice(0, ZONE_LOOKUPS).map(async (p) => {
      const tz = await tzFor(p.it.lat, p.it.lon);
      if (tz) for (const d of p.days) days[d] = tz;
    }));
  }
  let last = base;
  for (let day = 1; day <= n; day++) { last = days[day] || last; days[day] = last; }
  // the hour the first flight leaves on day 1, when the itinerary knows it
  const leaves = items.filter((it) => it.day_number === 1 && legKind(it) === 'flight')
    .map((it) => HHMM.exec(String((it.transit && it.transit.dep) || it.time_label || '').trim())).filter(Boolean)
    .map((t) => `${t[1].padStart(2, '0')}:${t[2]}`).sort()[0] || null;
  // a flight leaves on its own airport's clock: the connection in Dubai on day 1 is no longer
  // Israel's (it rang two hours after the gate closed, 2026-12-23), whatever the day says
  const legs = {};
  await Promise.all(items.filter((it) => legKind(it) === 'flight' && it.transit && it.transit.from).slice(0, ZONE_LOOKUPS).map(async (it) => {
    const tz = await airportTz(it.transit.from.code);
    if (tz) legs[it.id] = tz;
  }));
  return { base, days, leaves, legs };
}
async function airportTz(code) {
  const a = code && AIRPORTS.byCode(code);
  if (!a) return null;
  const cc = String(a.cc || '').toUpperCase();
  return (!ISLANDS_APART.has(cc) && COUNTRY_TZ[cc]) || tzFor(a.lat, a.lon);
}

const beforeLeaving = (zones, localIso) => !!zones.leaves && String(localIso).length > 10 && String(localIso).slice(11, 16) < zones.leaves;

// Whose clock a given hour is written on. The day the trip starts on, a flight leaves from
// home; before the trip and after it the traveller is at home too.
function zoneAt(zones, trip, localIso, kind) {
  const start = isoDate(trip.start_date);
  if (!start || !localIso) return zones.base;
  const day = dayDiff(start, String(localIso).slice(0, 10)) + 1;
  if (day < 1 || day > Math.max(+trip.days || 1, 1)) return HOME_TZ;
  // the train to the airport is caught at home too: before the flight out, day 1 is Israel
  if (day === 1 && (kind === 'flight' || (kind === 'transport' && beforeLeaving(zones, localIso)))) return HOME_TZ;
  // a leg leaves from where the traveller woke up, not from where the day ends
  if (day > 1 && (kind === 'flight' || kind === 'transport')) return zones.days[day - 1] || zones.base;
  return zones.days[day] || zones.base;
}

// ---------- from the itinerary ----------

const HHMM = /^([01]?\d|2[0-3]):([0-5]\d)/;
const LEG = /טיס[הת]|המרא|רכבת|שינקנסן|אוטובוס|מעבורת|\b(flight|fly|train|bus|ferry|shinkansen)\b/i;
const NOT_A_LEG = /נחיתה|נוחתים|הגעה|תחתית|מטרו|חשמלית|\b(landing|arrival|metro|subway|tram)\b/i;
const MODE_KIND = { flight: 'flight', train: 'transport', bus: 'transport', ferry: 'transport' };

const addDays = (iso, n) => { const [y, m, d] = ymd(iso); return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10); };

// the leg a stop is, for a reminder: a flight, a train, a bus, a ferry — not a metro ride,
// not the landing row that follows a flight. null for everything else.
function legKind(it) {
  if (!it || it.category !== 'נסיעה') return null;
  if (it.transit && MODE_KIND[it.transit.mode]) return MODE_KIND[it.transit.mode];
  if (NOT_A_LEG.test(it.title || '') || !LEG.test(it.title || '')) return null;
  return /טיס[הת]|המרא|\b(flight|fly)\b/i.test(it.title) ? 'flight' : 'transport';
}

function itemLocal(trip, it) {
  const start = isoDate(trip.start_date);
  const t = HHMM.exec(String((it.transit && it.transit.dep) || it.time_label || '').trim());
  return start && t ? `${addDays(start, it.day_number - 1)}T${t[1].padStart(2, '0')}:${t[2]}` : null;
}

function itemDetails(it) {
  const t = it.transit || {};
  const end = (e) => (e && (e.name || e.code)) || null;
  const where = t.from && t.from.where;
  return cleanDetails({
    from: end(t.from), to: end(t.to), number: t.number, code: t.booking, seat: t.seat, provider: t.carrier,
    [t.mode === 'flight' ? 'terminal' : 'platform']: where,
  });
}

// What the trip already knows and the traveller may want to be reminded of: its flights,
// trains, buses and ferries, and the hotels' first evening. Offered, never written — the
// hour on an itinerary row is often the planner's estimate, not the ticket's, so the form
// opens with it for the traveller to confirm. Nothing in the past, nothing already on the
// list, and nothing at all for a trip with no dates.
function suggestions(trip, { items = [], hotels = [], rows = [], zones }) {
  const start = isoDate(trip.start_date);
  if (!start) return [];
  const taken = new Set(rows.map((m) => m.item_id).filter(Boolean));
  const takenHotels = new Set(rows.map((m) => m.hotel_id || (m.source && m.source.hotel)).filter(Boolean));
  const near = (kind, local) => rows.some((m) => m.local_time && (m.kind === kind || m.kind === 'other') && m.local_time.slice(0, 10) === local.slice(0, 10)
    && (local.length === 10 || Math.abs(Date.parse(m.local_time.slice(0, 16) + 'Z') - Date.parse(local + 'Z')) <= 2 * 3600000));
  const out = [];
  for (const it of items) {
    const kind = legKind(it);
    if (!kind || taken.has(it.id)) continue;
    const local = itemLocal(trip, it);
    const date = local ? local.slice(0, 10) : addDays(start, it.day_number - 1);
    const tz = (zones.legs && zones.legs[it.id]) || zoneAt(zones, trip, local || date, kind);
    if (!tz) continue;
    const at = zonedToUtc(local || `${date}T23:59`, tz);
    if (!at || at.getTime() < Date.now() || (local && near(kind, local))) continue;
    out.push({ kind, title: it.title, date, time: local ? local.slice(11) : null, tz, details: itemDetails(it), source: { type: 'item', item: it.id } });
  }
  for (const h of hotels) {
    if (takenHotels.has(h.id) || h.status !== 'booked') continue; // an idea is not a check-in
    const date = addDays(start, h.night_start - 1);
    const tz = zoneAt(zones, trip, date, 'hotel_checkin');
    if (!tz || zonedToUtc(`${date}T23:59`, tz).getTime() < Date.now() || near('hotel_checkin', date)) continue;
    out.push({ kind: 'hotel_checkin', title: h.name, date, time: null, tz, details: {}, source: { type: 'item', hotel: h.id } });
  }
  return out.sort((a, b) => `${a.date}${a.time || '24'}`.localeCompare(`${b.date}${b.time || '24'}`)).slice(0, 12);
}

// ---------- cleaning ----------

const str = (v, n) => (v == null ? null : String(v).replace(/\s+/g, ' ').trim().slice(0, n) || null);
const isoDate = (d) => (d == null ? null : (d instanceof Date ? d.toISOString().slice(0, 10) : String(d).slice(0, 10)));
const ymd = (iso) => iso.split('-').map(Number);
const dayDiff = (fromIso, toIso) => {
  const [y1, m1, d1] = ymd(fromIso); const [y2, m2, d2] = ymd(toIso);
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000);
};

// which trip day a local date falls on (1-based), or null outside the trip / undated
function dayOf(trip, localIso) {
  const start = isoDate(trip.start_date);
  if (!start || !/^\d{4}-\d{2}-\d{2}/.test(String(localIso || ''))) return null;
  const n = dayDiff(start, String(localIso).slice(0, 10)) + 1;
  return n >= 1 && n <= Math.max(+trip.days || 1, 1) ? n : null;
}

function cleanDetails(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const k of DETAIL_KEYS) {
    const v = str(raw[k], k === 'note' || k === 'address' ? 300 : 120);
    if (!v) continue;
    if (k === 'link' && !/^https?:\/\//i.test(v)) continue;
    out[k] = v;
  }
  return out;
}

const SOURCE_TYPES = ['chat', 'gmail', 'doc', 'manual', 'scan', 'item'];
function cleanSource(raw) {
  if (!raw || typeof raw !== 'object') return {};
  const out = { type: SOURCE_TYPES.includes(raw.type) ? raw.type : 'manual' };
  if (raw.id) out.id = String(raw.id).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40) || undefined;
  if (raw.subject) out.subject = str(raw.subject, 140);
  if (raw.from) out.from = str(raw.from, 100);
  if (raw.name) out.name = str(raw.name, 120);
  // a reminder made from the itinerary knows its row, and follows it (follow, below)
  if (out.type === 'item') for (const k of ['item', 'hotel']) { const n = parseInt(raw[k], 10); if (n > 0) out[k] = n; }
  if (out.type === 'gmail' && out.id) out.link = `https://mail.google.com/mail/u/0/#all/${out.id}`;
  return out;
}

// a document by name (matched on the device, in IndexedDB), and — when it came out of a
// mail — where in Gmail it lives, so a second phone can fetch it again through the proxy
function cleanDocs(raw) {
  return (Array.isArray(raw) ? raw : []).slice(0, MAX_DOCS).map((d) => {
    const name = str(d && (d.name || d), 160);
    if (!name) return null;
    const out = { name };
    if (d && Number.isFinite(+d.size) && d.size !== null && typeof d !== 'string') out.size = Math.max(0, Math.round(+d.size));
    if (d && d.message && d.attachment) {
      out.message = String(d.message).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40);
      out.attachment = String(d.attachment).replace(/[^a-zA-Z0-9_=-]/g, '').slice(0, 400);
      if (d.mime && /^(image\/|application\/pdf)/.test(String(d.mime))) out.mime = String(d.mime).slice(0, 60);
    }
    return out;
  }).filter(Boolean);
}

// the hotel a moment asks to put on the trip (hotel_checkin, when the row is new)
function cleanHotelRef(raw, trip) {
  if (!raw || typeof raw !== 'object') return null;
  const name = str(raw.name, 160);
  if (!name) return null;
  const maxNight = Math.max((+trip.days || 1) - 1, 1);
  const night = (v, dflt) => Math.min(Math.max(parseInt(v, 10) || dflt, 1), maxNight);
  const night_start = night(raw.night_start, 1);
  const price = raw.price_total === null || raw.price_total === undefined || !Number.isFinite(+raw.price_total) ? null : Math.min(Math.max(+raw.price_total, 0), 999999999);
  return {
    name, night_start,
    night_end: Math.max(night(raw.night_end, night_start), night_start),
    price_total: price,
    link: raw.link && /^https?:\/\//i.test(String(raw.link).trim()) ? str(raw.link, 400) : null,
    note: str(raw.note, 300),
  };
}

// one raw moment (model-written, mail-derived or typed) → a row that can be written, or
// { error } in Hebrew. `tz` is the trip's zone, used only when the moment names none.
function cleanMoment(raw, trip, { tz: fallbackTz = null } = {}) {
  if (!raw || typeof raw !== 'object') return { error: 'תזכורת לא תקינה' };
  const kind = KIND_KEYS.includes(raw.kind) ? raw.kind : 'other';
  const title = str(raw.title, 120);
  if (!title) return { error: 'לתזכורת חסר שם' };
  const tz = validTz(raw.tz) ? raw.tz : (validTz(fallbackTz) ? fallbackTz : null);
  let starts = null;
  let local = null;
  if (raw.local_time && LOCAL.test(String(raw.local_time).trim())) {
    if (!tz) return { error: `לא ידוע לפי איזה שעון השעה של "${title}". בחרו עיר ליד השעה` };
    starts = zonedToUtc(String(raw.local_time).trim(), tz);
    local = String(raw.local_time).trim().slice(0, 16);
  } else if (raw.starts_at) {
    const d = new Date(raw.starts_at);
    if (!Number.isNaN(d.getTime())) {
      starts = d;
      local = tz ? utcToZoned(d, tz) : null;
    }
  }
  if (!starts) return { error: `ל"${title}" חסרים תאריך ושעה` };
  // a moment years away or long gone is a typo, not a plan
  const span = starts.getTime() - Date.now();
  if (span > 3 * 365 * 86400000 || span < -400 * 86400000) return { error: `התאריך של "${title}" לא נראה נכון` };
  const leadRaw = parseInt(raw.lead_minutes, 10);
  const lead = Number.isInteger(leadRaw) ? Math.min(Math.max(leadRaw, 0), MAX_LEAD) : KINDS[kind].lead;
  const status = STATUSES.includes(raw.status) ? raw.status : 'active';
  return {
    kind, title, starts_at: starts, local_time: local, tz,
    lead_minutes: lead,
    details: cleanDetails(raw.details),
    docs: cleanDocs(raw.docs),
    source: cleanSource(raw.source),
    status,
    hotel: kind === 'hotel_checkin' ? cleanHotelRef(raw.hotel, trip) : null,
    // a travel stop for the itinerary, when the trip is dated and the moment lands in it
    stop: (kind === 'flight' || kind === 'transport') && raw.stop !== false && local ? dayOf(trip, local) : null,
  };
}

// ---------- writing (inside the caller's transaction) ----------

const WRITE_COLS = ['trip_id', 'kind', 'title', 'starts_at', 'local_time', 'tz', 'lead_minutes', 'details', 'docs', 'source', 'status', 'hotel_id', 'item_id', 'created_by'];

// → { row, undo } — undo is the exact inverse: the moment, and whatever it put on the
// trip beside itself, removed by id; nothing a co-planner did meanwhile is touched
async function createMoment(client, trip, m, userId = null) {
  let hotelId = null;
  let itemId = null;
  const undo = [];
  if (m.hotel) {
    const { rows } = await client.query(
      `INSERT INTO trip_hotels (trip_id, name, night_start, night_end, status, price_total, link, note)
       VALUES ($1,$2,$3,$4,'booked',$5,$6,$7) RETURNING id`,
      [trip.id, m.hotel.name, m.hotel.night_start, m.hotel.night_end, m.hotel.price_total, m.hotel.link, m.hotel.note]
    );
    hotelId = rows[0].id;
    undo.unshift({ kind: 'hotel_delete', id: hotelId });
  }
  const src = m.source || {};
  if (src.type === 'item') {
    // from the itinerary: tied to the row it came from — when that row is this trip's own
    if (src.item) itemId = await linkItem(client, trip, src.item, m);
    if (src.hotel) hotelId = (await client.query('SELECT id FROM trip_hotels WHERE id = $1 AND trip_id = $2', [src.hotel, trip.id])).rows[0]?.id || null;
  } else if (m.stop && (itemId = await sameLeg(client, trip, m))) {
    // the plan already has this leg: a second row for the same flight helps nobody
  } else if (m.stop) {
    const d = m.details || {};
    const note = [d.code && `מספר ${d.code}`, d.number && d.number, d.seat && `מושב ${d.seat}`, d.gate && `שער ${d.gate}`, d.platform && `רציף ${d.platform}`, d.terminal && `טרמינל ${d.terminal}`]
      .filter(Boolean).join(' · ').slice(0, 500) || null;
    const { rows } = await client.query(
      `INSERT INTO trip_items (trip_id, day_number, time_label, title, note, category, sort_order)
       VALUES ($1,$2,$3,$4,$5,'נסיעה', 0) RETURNING id`,
      [trip.id, m.stop, m.local_time ? m.local_time.slice(11, 16) : null, m.title.slice(0, 200), note]
    );
    itemId = rows[0].id;
    undo.unshift({ kind: 'item_delete', id: itemId });
  }
  const vals = [trip.id, m.kind, m.title, m.starts_at, m.local_time, m.tz, m.lead_minutes, JSON.stringify(m.details), JSON.stringify(m.docs), JSON.stringify(m.source), m.status, hotelId, itemId, userId];
  const { rows } = await client.query(
    `INSERT INTO trip_moments (${WRITE_COLS.join(', ')}) VALUES (${WRITE_COLS.map((_, i) => `$${i + 1}`).join(', ')}) RETURNING *`,
    vals
  );
  undo.unshift({ kind: 'moment_delete', id: rows[0].id });
  return { row: rows[0], undo };
}

// the leg the itinerary already holds at this day and (within an hour and a half) this
// hour, or null — so a ticket handed over for a planned flight joins it instead of doubling it
async function sameLeg(client, trip, m) {
  const { rows } = await client.query(
    `SELECT id, title, time_label, transit, category FROM trip_items WHERE trip_id = $1 AND day_number = $2 AND category = 'נסיעה'`, [trip.id, m.stop]);
  const mins = (t) => { const x = HHMM.exec(String(t || '').trim()); return x ? +x[1] * 60 + +x[2] : null; };
  const want = mins(m.local_time && m.local_time.slice(11));
  const hit = rows.filter((it) => legKind(it) === m.kind)
    .map((it) => ({ it, at: mins((it.transit && it.transit.dep) || it.time_label) }))
    .filter((x) => want !== null && x.at !== null && Math.abs(x.at - want) <= 90)
    .sort((a, b) => Math.abs(a.at - want) - Math.abs(b.at - want))[0];
  return hit ? hit.it.id : null;
}

// Ties a moment to its itinerary row, and corrects the row when the traveller confirmed a
// different hour on the same day: the plan said 08:00, the ticket says 06:10, and one trip
// must not say both. Another day breaks the tie instead — the two are no longer one thing.
// → the row's id, or null when it is not (or no longer) this moment's row.
async function linkItem(client, trip, itemId, m) {
  const { rows } = await client.query('SELECT * FROM trip_items WHERE id = $1 AND trip_id = $2', [itemId, trip.id]);
  const it = rows[0];
  const start = isoDate(trip.start_date);
  if (!it || !m.local_time) return null;
  if (!start || addDays(start, it.day_number - 1) !== m.local_time.slice(0, 10)) return null;
  if (itemLocal(trip, it) !== m.local_time.slice(0, 16)) {
    const t = m.local_time.slice(11, 16);
    const transit = it.transit && it.transit.dep ? JSON.stringify({ ...it.transit, dep: t }) : null;
    await client.query('UPDATE trip_items SET time_label = $1, transit = COALESCE($2::jsonb, transit) WHERE id = $3', [t, transit, it.id]);
    m.movedItem = it.id;
  }
  return it.id;
}

// The other direction: the itinerary changed, and the reminders made from it move along —
// the train went to tomorrow, the flight to 05:40, the whole trip by a week. Only those
// (source 'item'); a moment read off a ticket keeps the ticket's own hour. Called after
// every itinerary change (lib/push.js notifyTripAsync), when the trip is opened, and once
// more before a send. One indexed read when there is nothing to follow.
async function follow(tripId, { q = pool } = {}) {
  const { rows } = await q.query(
    `SELECT m.id, m.kind, m.local_time, m.tz, m.lead_minutes, m.starts_at, i.day_number, i.time_label, i.transit,
            t.id AS trip_id, t.start_date, t.days, t.destinations, t.country, t.destination
     FROM trip_moments m JOIN trip_items i ON i.id = m.item_id JOIN trips t ON t.id = m.trip_id
     WHERE m.trip_id = $1 AND m.status = 'active' AND m.source->>'type' = 'item'`, [tripId]);
  // a stay's reminder follows its nights the same way: the date moves, the hour stays theirs
  const { rows: stays } = await q.query(
    `SELECT m.id, m.kind, m.local_time, m.tz, m.lead_minutes, h.night_start, h.night_end, t.start_date
     FROM trip_moments m JOIN trip_hotels h ON h.id = m.hotel_id JOIN trips t ON t.id = m.trip_id
     WHERE m.trip_id = $1 AND m.status = 'active' AND m.source->>'type' = 'item' AND m.kind IN ('hotel_checkin', 'hotel_checkout')`, [tripId]);
  const stayLocal = (r) => {
    const start = isoDate(r.start_date);
    const t = String(r.local_time || '').slice(11, 16);
    return start && t ? `${addDays(start, r.kind === 'hotel_checkout' ? r.night_end : r.night_start - 1)}T${t}` : null;
  };
  let moved = 0;
  for (const r of [...rows, ...stays]) {
    const local = 'night_start' in r ? stayLocal(r) : itemLocal(r, r);
    if (!local || local === String(r.local_time || '').slice(0, 16) || !validTz(r.tz)) continue;
    const at = zonedToUtc(local, r.tz);
    if (!at) continue;
    const future = at.getTime() > Date.now();
    await q.query(
      `UPDATE trip_moments SET local_time = $1, starts_at = $2, notified_at = CASE WHEN $3 THEN NULL ELSE notified_at END,
         reached = CASE WHEN $3 THEN NULL ELSE reached END, updated_at = now() WHERE id = $4`, [local, at, future, r.id]);
    if (future) armAsync({ id: r.id, starts_at: at, lead_minutes: r.lead_minutes, status: 'active' });
    moved++;
  }
  return moved;
}

// A reminder made from a flight or a hotel goes when that goes. It used to stay on the list
// with nothing behind it (the row's id is set to null by the database) and ring for a flight
// the traveller had deleted. Called just before the delete, in its transaction; the rows it
// returns are what an undo hands to `revive`.
async function retire(q, tripId, { items = [], hotels = [] }) {
  if (!items.length && !hotels.length) return [];
  const { rows } = await q.query(
    `UPDATE trip_moments SET status = 'gone', updated_at = now()
      WHERE trip_id = $1 AND status IN ('active', 'proposed') AND source->>'type' = 'item' AND (item_id = ANY($2::int[]) OR hotel_id = ANY($3::int[]))
      RETURNING id, item_id, hotel_id`, [tripId, items, hotels]);
  return rows;
}
async function revive(q, tripId, rows) {
  for (const r of Array.isArray(rows) ? rows : []) {
    await q.query(
      `UPDATE trip_moments SET status = 'active', updated_at = now(),
          item_id = COALESCE((SELECT id FROM trip_items WHERE id = $3 AND trip_id = $2), item_id),
          hotel_id = COALESCE((SELECT id FROM trip_hotels WHERE id = $4 AND trip_id = $2), hotel_id)
        WHERE id = $1 AND trip_id = $2 AND status = 'gone'`, [r.id, tripId, r.item_id || null, r.hotel_id || null]);
  }
}

// the inverse of createMoment, replayed — also understood by lib/plan-actions.js undo
async function undoCreate(client, trip, undo) {
  for (const u of Array.isArray(undo) ? undo : []) {
    if (u.kind === 'moment_delete') await client.query('DELETE FROM trip_moments WHERE id = $1 AND trip_id = $2', [u.id, trip.id]);
    else if (u.kind === 'hotel_delete') await client.query('DELETE FROM trip_hotels WHERE id = $1 AND trip_id = $2', [u.id, trip.id]);
    else if (u.kind === 'item_delete') await client.query('DELETE FROM trip_items WHERE id = $1 AND trip_id = $2', [u.id, trip.id]);
  }
}

// a moment the client edits by hand: the fields the form can change, cleaned the same way
async function updateMoment(client, trip, id, patch) {
  const { rows: cur } = await client.query('SELECT * FROM trip_moments WHERE id = $1 AND trip_id = $2', [id, trip.id]);
  const row = cur[0];
  if (!row) return null;
  const merged = cleanMoment({
    kind: patch.kind ?? row.kind, title: patch.title ?? row.title,
    local_time: patch.local_time ?? (patch.starts_at ? null : row.local_time), tz: patch.tz ?? row.tz,
    starts_at: patch.starts_at ?? row.starts_at,
    lead_minutes: patch.lead_minutes ?? row.lead_minutes,
    details: patch.details ?? row.details, docs: patch.docs ?? row.docs, source: row.source,
    status: patch.status ?? row.status, stop: false,
  }, trip, { tz: row.tz });
  if (merged.error) return { error: merged.error };
  // a new ring time that is still ahead counts down again, whether the hour moved or the
  // lead did; one already sent, and whose new ring time has passed, stays sent
  const ring = ringTime(merged);
  const resend = ring !== ringTime(row) && ring > Date.now();
  let itemId = row.item_id;
  if (itemId && row.source && row.source.type === 'item' && merged.local_time !== row.local_time) itemId = await linkItem(client, trip, itemId, merged);
  const { rows } = await client.query(
    `UPDATE trip_moments SET kind=$1, title=$2, starts_at=$3, local_time=$4, tz=$5, lead_minutes=$6, details=$7, docs=$8, status=$9,
       notified_at = CASE WHEN $10 THEN NULL ELSE notified_at END, reached = CASE WHEN $10 THEN NULL ELSE reached END,
       item_id = $13, updated_at = now()
     WHERE id = $11 AND trip_id = $12 RETURNING *`,
    [merged.kind, merged.title, merged.starts_at, merged.local_time, merged.tz, merged.lead_minutes, JSON.stringify(merged.details), JSON.stringify(merged.docs), merged.status, resend, id, trip.id, itemId]
  );
  return { row: rows[0], movedItem: merged.movedItem || null };
}

// ---------- the ring ----------

const ringTime = (m) => new Date(m.starts_at).getTime() - m.lead_minutes * 60000;

// Hand one moment to the clock (lib/clock.js), when its ring falls inside the horizon; a
// later one is picked up by the tick of its own day. Safe to call on anything, any time.
async function arm(m) {
  if (!m || m.status !== 'active' || m.notified_at) return false;
  const at = ringTime(m);
  if (new Date(m.starts_at).getTime() < Date.now() || at - Date.now() > clock.HORIZON_MS) return false;
  return clock.ringAt(at, { type: 'moment', id: m.id }, `moment-${m.id}-${at}`);
}
const armAsync = (m) => { keepAlive(arm(m).catch(() => false)); };

async function armSoon() {
  const { rows } = await pool.query(
    `SELECT id, starts_at, lead_minutes, status, notified_at FROM trip_moments
     WHERE status = 'active' AND notified_at IS NULL AND starts_at > now()
       AND starts_at - make_interval(mins => lead_minutes) <= now() + make_interval(secs => $1) LIMIT 500`, [clock.HORIZON_MS / 1000]);
  for (const m of rows) await arm(m);
  return rows.length;
}

const listForTrip = (q, tripId) => q.query(
  "SELECT * FROM trip_moments WHERE trip_id = $1 AND status <> 'gone' ORDER BY starts_at, id", [tripId]
).then((r) => r.rows);

// ---------- the push ----------

const clockOf = (m) => (m.local_time ? m.local_time.slice(11, 16) : (m.tz ? (utcToZoned(new Date(m.starts_at), m.tz) || '').slice(11, 16) : ''));

// the words of the push: what is about to happen and when, and the one line that matters
// at the door. `minutesLeft` is measured at send time, not the lead — a pinger that ran
// late says "in 20 minutes", not "in 45".
function pushCopy(m, minutesLeft) {
  const k = KINDS[m.kind] || KINDS.other;
  const d = m.details || {};
  const when = leadText(minutesLeft);
  const clock = clockOf(m);
  const at = clock ? ` ב-${clock}` : '';
  const docs = (m.docs || []).length ? (m.docs.length === 1 ? 'המסמך נפתח בלחיצה' : 'המסמכים נפתחים בלחיצה') : '';
  let title;
  let body;
  switch (m.kind) {
    case 'flight':
      title = d.from && d.to ? `${k.emoji} ${when} הטיסה ${d.from} ← ${d.to}` : `${k.emoji} ${when}: ${m.title}`;
      body = [clock && `המראה ${clock}`, d.number, d.terminal && `טרמינל ${d.terminal}`, d.gate && `שער ${d.gate}`, d.seat && `מושב ${d.seat}`, d.code && `אישור ${d.code}`].filter(Boolean).join(' · ');
      break;
    case 'transport':
      title = `${k.emoji} ${when}: ${m.title}`;
      body = [clock && `יציאה${at}`, d.platform && `רציף ${d.platform}`, d.seat && `מושב ${d.seat}`, d.code && `כרטיס ${d.code}`].filter(Boolean).join(' · ');
      break;
    case 'hotel_checkin':
      title = `${k.emoji} צ׳ק-אין ב${m.title}${clock ? ` מ-${clock}` : ''}`;
      body = [d.code && `הזמנה ${d.code}`, d.address, d.phone].filter(Boolean).join(' · ');
      break;
    case 'hotel_checkout':
      title = `${k.emoji} צ׳ק-אאוט מ${m.title}${clock ? ` עד ${clock}` : ''}`;
      body = [d.code && `הזמנה ${d.code}`, d.note].filter(Boolean).join(' · ');
      break;
    case 'entry':
      title = `${k.emoji} ${m.title}`;
      body = [d.code && `קוד ${d.code}`, d.note].filter(Boolean).join(' · ') || 'ה-QR והמסמכים לביקורת הגבולות';
      break;
    default:
      title = `${k.emoji} ${when}: ${m.title}`;
      body = [clock && `ב-${clock}`, d.code && `קוד ${d.code}`, d.address, d.note].filter(Boolean).join(' · ');
  }
  body = [body, docs].filter(Boolean).join(' · ') || k.label;
  return { title: title.slice(0, 90), body: body.slice(0, 180) };
}

// How long after its hour a moment is still worth a push, in minutes. The bus has left; a
// check-in is as open at four as it was at three.
const LATE_OK = { hotel_checkin: 180, entry: 60 };
const lateOk = (kind) => LATE_OK[kind] || 5;

const WITH_TRIP = `SELECT m.*, t.share_code, t.owner_id, t.title AS trip_title, t.country, t.destination, t.destinations, t.cover_image
     FROM trip_moments m JOIN trips t ON t.id = m.trip_id`;

async function withTrip(id) {
  const { rows } = await pool.query(`${WITH_TRIP} WHERE m.id = $1`, [id]);
  return rows[0] || null;
}

// the moments whose window opened and nobody has sent yet, with the trip around them. Also
// closes the ones whose hour is gone: closed with nobody reached, which is what the list
// then says about them.
async function dueMoments() {
  await pool.query(
    `UPDATE trip_moments SET notified_at = now(), reached = 0
     WHERE status = 'active' AND notified_at IS NULL AND starts_at < now() - interval '3 hours'`
  );
  const { rows } = await pool.query(
    `${WITH_TRIP}
     WHERE m.status = 'active' AND m.notified_at IS NULL
       AND m.starts_at - make_interval(mins => m.lead_minutes) <= now()
     ORDER BY m.starts_at LIMIT 200`
  );
  return rows;
}

// the claim — only the caller that flips notified_at sends
async function claim(id) {
  const { rowCount } = await pool.query(
    'UPDATE trip_moments SET notified_at = now() WHERE id = $1 AND notified_at IS NULL', [id]
  );
  return rowCount === 1;
}
// what became of it: how many devices the push reached — 0 is said out loud in the app
const settle = (id, reached) => pool.query('UPDATE trip_moments SET reached = $2 WHERE id = $1', [id, reached]);
// nothing got through and it may yet: the claim goes back, for the clock's next try
const release = (id) => pool.query('UPDATE trip_moments SET notified_at = NULL, reached = NULL WHERE id = $1', [id]);

// ---------- the phone's own calendar ----------
//
// The road for a phone no push can reach — an iPhone that opens the site in Safari, a
// browser where notifications were refused. A calendar event with an alarm rings by itself,
// on time and with no signal, which abroad is more than a push can promise. The UID is the
// moment's, so adding it again after a change updates the event instead of doubling it.
const icsText = (v) => String(v || '').replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1');
const icsStamp = (d) => new Date(d).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
function icsFold(line) {
  const out = [];
  let cur = '';
  let bytes = 0;
  for (const ch of line) {
    const n = Buffer.byteLength(ch);
    if (bytes + n > 73) { out.push(cur); cur = ' '; bytes = 1; }
    cur += ch; bytes += n;
  }
  return [...out, cur].join('\r\n');
}
function icsFor(trip, rows, origin) {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//TRIP MAKER//reminders//HE', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  for (const m of rows) {
    const k = KINDS[m.kind] || KINDS.other;
    const d = m.details || {};
    const url = `${origin}/trip/${trip.share_code}#moment-${m.id}`;
    const about = [d.code && `הזמנה ${d.code}`, d.number, d.terminal && `טרמינל ${d.terminal}`, d.platform && `רציף ${d.platform}`, d.gate && `שער ${d.gate}`, d.seat && `מושב ${d.seat}`, d.phone, d.note].filter(Boolean).join(' · ');
    const summary = icsText(`${k.emoji} ${m.kind === 'hotel_checkin' ? `צ׳ק-אין · ${m.title}` : m.kind === 'hotel_checkout' ? `צ׳ק-אאוט · ${m.title}` : m.title}`);
    lines.push(
      'BEGIN:VEVENT', `UID:moment-${m.id}@tripmaker.co.il`, `DTSTAMP:${icsStamp(m.updated_at || Date.now())}`,
      `SEQUENCE:${Math.floor(new Date(m.updated_at || Date.now()).getTime() / 1000) - 1790000000}`,
      `DTSTART:${icsStamp(m.starts_at)}`, `DTEND:${icsStamp(new Date(m.starts_at).getTime() + 30 * 60000)}`,
      `SUMMARY:${summary}`, `DESCRIPTION:${icsText([about, url].filter(Boolean).join('\n'))}`, `URL:${url}`,
    );
    if (d.address) lines.push(`LOCATION:${icsText(d.address)}`);
    lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${summary}`, `TRIGGER:-PT${m.lead_minutes}M`, 'END:VALARM', 'END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.map(icsFold).join('\r\n') + '\r\n';
}

module.exports = {
  KINDS, KIND_KEYS, STATUSES, DETAIL_KEYS, COUNTRY_TZ, MAX_DOCS,
  validTz, zonedToUtc, utcToZoned, tzFor, tzForTrip, dayOf,
  cleanMoment, cleanDetails, cleanSource, cleanDocs,
  createMoment, undoCreate, updateMoment, listForTrip,
  zonesForTrip, zoneAt, legKind, suggestions, follow, retire, revive,
  ringTime, arm, armAsync, armSoon, lateOk,
  leadText, pushCopy, dueMoments, withTrip, claim, settle, release,
  icsFor,
};
