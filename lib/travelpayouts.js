// Flight prices from Travelpayouts (Aviasales Data API) — the free source behind the
// transport tab's fares when TRAVELPAYOUTS_TOKEN is set.
//
// ---- why this source (2026-12-20) ----
// The fares LiteAPI's sandbox returned were real flights at made-up prices (checked against
// Google Flights: off by up to 10x), and its production flights need a card on file and a
// separate approval. The free, self-serve alternatives that remain are scrapers of Google
// Flights (against Google's terms) or invitation-only APIs (Kiwi, Skyscanner, Duffel live).
// Travelpayouts' Data API is licensed for exactly this — partners showing Aviasales fares
// on their own pages — costs nothing, and TripMaker already has a partner account
// (lib/affiliate.js), so a click through to the live search also credits us.
//   https://support.travelpayouts.com/hc/en-us/articles/203956163
//
// ---- what the numbers are ----
// Not a live search: the cheapest ticket Aviasales users found for that day in the last
// 48 hours (the provider's own words), one per day. So the sheet says "found recently"
// and the button opens the same route and day on Aviasales, where the price is live. One
// request answers a whole month, which is the chosen day AND the "a day earlier?" strip.
//
// ---- limits ----
// The API is free; the meter is still here (lib/api-budget.js) so a crawler or a loop
// can never turn us into a client the provider throttles or cuts off. A month of
// answers is cached for three hours in api_cache, shared by every instance.

const token = () => process.env.TRAVELPAYOUTS_TOKEN || null;
// Which Aviasales sites' searches to read; a comma list merges several (one call each per
// month, each cached on its own). Tested 2026-12-20 on TLV-ATH/FCO: ru, us and il returned
// the very same rows, so production reads one. A day is empty because nobody searched it
// in the last 48 hours, not because of the market — the sheet then points to live search.
const markets = () => [...new Set(String(process.env.TRAVELPAYOUTS_MARKET || 'ru').toLowerCase()
  .split(',').map((m) => m.trim()).filter((m) => /^[a-z]{2}$/.test(m)))].slice(0, 4);
const market = () => markets().join(',') || 'ru';
const MARKER = '766283'; // the partner id in lib/affiliate.js — credits a click to Aviasales
const BASE = 'https://api.travelpayouts.com/aviasales/v3/prices_for_dates';
const MONTH_TTL_DAYS = 3 / 24;

const METERS = [
  {
    meter: 'tp_flight_prices', scopes: ['tp_month'], limit: 3000, env: 'TRAVELPAYOUTS_MONTHLY_LIMIT',
    endpoint: 'GET /aviasales/v3/prices_for_dates',
    what: 'מחירי טיסות (הזול שנמצא לכל יום בחודש) בגיליון הטיסות ובצ׳אט',
    fallback: 'קישורים לאותו מסלול ותאריך בגוגל טיסות, סקייסקאנר וקיאק',
    tz: 'UTC', free: null, provider: 'travelpayouts',
  },
];

const budget = () => require('./api-budget');

// the cheapest ticket per day for one month of one route, direct-only or any, across the
// markets: the same flight seen in two markets keeps its lower price
async function month({ from, to, ym, direct }) {
  const list = markets().length ? markets() : ['ru'];
  const got = await Promise.allSettled(list.map((m) => monthIn(m, { from, to, ym, direct })));
  const ok = got.filter((g) => g.status === 'fulfilled');
  if (!ok.length) throw got[0].reason;
  if (ok.every((g) => g.value == null)) return null; // every market's call was refused by the meter
  const best = new Map();
  for (const g of ok) {
    for (const r of g.value || []) {
      const k = `${r.departure_at}|${r.airline}|${r.flight_number}|${r.transfers}|${r.origin_airport}|${r.destination_airport}`;
      const had = best.get(k);
      if (!had || +r.price < +had.price) best.set(k, r);
    }
  }
  return [...best.values()].sort((a, b) => a.price - b.price);
}

async function monthIn(mkt, { from, to, ym, direct }) {
  const key = `${mkt}:${from}:${to}:${ym}:${direct ? 'd' : 'a'}`;
  const b = budget();
  const hit = await b.cacheGet('tp_month', key, { ttlDays: MONTH_TTL_DAYS });
  if (hit.hit) return hit.value;
  return b.once(`tp:${key}`, async () => {
    const params = new URLSearchParams({
      origin: from, destination: to, departure_at: ym, one_way: 'true', direct: String(!!direct),
      currency: 'ils', market: mkt, sorting: 'price', limit: '200', token: token(),
    });
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 12000);
    let res;
    try {
      res = await b.meter('tp_flight_prices').fetch(`${BASE}?${params}`, { headers: { Accept: 'application/json' }, signal: ctrl.signal });
    } finally {
      clearTimeout(timer);
    }
    if (!res) return null; // the month's meter said no
    if (!res.ok) throw Object.assign(new Error(`travelpayouts ${res.status}`), { status: res.status });
    const json = await res.json();
    if (json && json.success === false) throw new Error(`travelpayouts: ${String(json.error || 'error').slice(0, 120)}`);
    const rows = ((json && json.data) || []).filter((r) => r && +r.price > 0 && /^\d{4}-\d{2}-\d{2}T/.test(r.departure_at || ''));
    await b.cacheSet('tp_month', key, rows);
    return rows;
  });
}

// Names for the codes the Data API returns, for the airlines on routes from Israel; any
// other code is shown as the code itself, which is what a boarding pass shows anyway.
const AIRLINES = {
  LY: 'El Al', IZ: 'Arkia', '6H': 'Israir', W6: 'Wizz Air', W4: 'Wizz Air Malta', W9: 'Wizz Air UK',
  FR: 'Ryanair', RK: 'Ryanair UK', U2: 'easyJet', EC: 'easyJet Europe', BZ: 'Blue Bird', H1: 'Blue Bird',
  A3: 'Aegean', OA: 'Olympic Air', GQ: 'Sky Express', TK: 'Turkish Airlines', PC: 'Pegasus',
  LH: 'Lufthansa', LX: 'Swiss', OS: 'Austrian', SN: 'Brussels Airlines', EW: 'Eurowings', '4Y': 'Discover',
  AF: 'Air France', KL: 'KLM', BA: 'British Airways', IB: 'Iberia', VY: 'Vueling', AZ: 'ITA Airways',
  LO: 'LOT', RO: 'TAROM', OK: 'Czech Airlines', QS: 'Smartwings', FB: 'Bulgaria Air', JU: 'Air Serbia',
  CY: 'Cyprus Airways', TP: 'TAP', SK: 'SAS', AY: 'Finnair', DY: 'Norwegian', D8: 'Norwegian',
  HV: 'Transavia', TO: 'Transavia France', EI: 'Aer Lingus', LG: 'Luxair', A9: 'Georgian Airways',
  FZ: 'flydubai', EK: 'Emirates', EY: 'Etihad', QR: 'Qatar Airways', G9: 'Air Arabia', RJ: 'Royal Jordanian',
  MS: 'EgyptAir', ET: 'Ethiopian', UA: 'United', DL: 'Delta', AA: 'American', AC: 'Air Canada',
  TG: 'Thai Airways', AI: 'Air India', '6E': 'IndiGo', VN: 'Vietnam Airlines', KE: 'Korean Air',
  OZ: 'Asiana', NH: 'ANA', JL: 'Japan Airlines', CX: 'Cathay Pacific', HU: 'Hainan', MU: 'China Eastern',
  SQ: 'Singapore Airlines', UX: 'Air Europa', V7: 'Volotea', '3F': 'FlyOne Armenia', HY: 'Uzbekistan Airways',
  KC: 'Air Astana', J2: 'AZAL', PS: 'Ukraine Intl', BT: 'airBaltic', '5F': 'FlyOne', XQ: 'SunExpress',
};
const airlineName = (code) => AIRLINES[code] || null;

const ymOf = (date) => date.slice(0, 7);
const dayOf = (iso) => String(iso || '').slice(0, 10);
const hhmm = (iso) => (/T(\d{2}:\d{2})/.exec(String(iso || '')) || [])[1] || '';

// The row has no arrival and its duration_to counts flying time only, so a "1 stop, 5 h"
// ticket can really be a two-day self-transfer (seen 2026-12-20: TLV-LCA-PRG, out on the
// 10th, in on the 12th). The search link's ticket id carries the truth: carrier, then the
// local departure and arrival clocks as epoch seconds, then the door-to-door minutes.
function ticketTimes(r) {
  const m = /[?&]t=[A-Z0-9]{2}(\d{10})(\d{10})(\d{6})/.exec(String(r.link || ''));
  if (!m) return null;
  const dep = new Date(+m[1] * 1000);
  const arr = new Date(+m[2] * 1000);
  const minutes = +m[3];
  // the ticket must be this row's: same departure day and clock, arrival after it
  const depIso = dep.toISOString();
  if (depIso.slice(0, 10) !== dayOf(r.departure_at) || depIso.slice(11, 16) !== hhmm(r.departure_at)) return null;
  if (!(arr > dep) || !(minutes > 0)) return null;
  const arrIso = arr.toISOString();
  return { arrive: arrIso.slice(11, 16), arriveDate: arrIso.slice(0, 10), minutes };
}

// More than a day door to door is not a flight anyone means by "the cheapest to Prague".
const MAX_MINUTES = 24 * 60;
const usable = (r) => {
  const t = ticketTimes(r);
  return !t || t.minutes <= MAX_MINUTES;
};

// A Data API row as the flight sheet's journey. What the source does not know (arrival
// clock, bags, refunds, the exact fare) stays null/empty and the card simply omits it.
function toJourney(r, q, airlineName) {
  const code = String(r.airline || '').toUpperCase();
  const stops = +r.transfers || 0;
  const per = Math.round(+r.price);
  const link = /^\/search\//.test(String(r.link || '')) ? r.link : null;
  const sep = link && link.includes('?') ? '&' : '?';
  const t = ticketTimes(r);
  return {
    key: `tp:${r.origin_airport || r.origin}:${r.destination_airport || r.destination}:${r.departure_at}:${code}${r.flight_number || ''}:${stops}`.slice(0, 200),
    price: per * (q.adults + q.children),
    perAdult: per,
    currency: 'ILS',
    carriers: code ? [{ code, name: airlineName(code) || code, logo: null }] : [],
    flightNumbers: code && r.flight_number ? [`${code} ${r.flight_number}`] : [],
    from: String(r.origin_airport || r.origin || q.from),
    to: String(r.destination_airport || r.destination || q.to),
    depart: hhmm(r.departure_at),
    departDate: dayOf(r.departure_at),
    arrive: t ? t.arrive : '',
    arriveDate: t ? t.arriveDate : '',
    minutes: t ? t.minutes : (+r.duration_to || +r.duration || null),
    stops,
    via: [],
    // a connection that crosses midnight before landing
    overnight: !!(t && stops > 0 && t.arriveDate !== dayOf(r.departure_at)),
    cabinBag: null, checkedBag: null, checkedKg: null,
    refundable: false, changeable: false, seatsLeft: null, fare: null,
    segments: [],
    converted: false,
    recent: true, // the cheapest found lately, not a live quote — the sheet says so
    book: link ? `https://www.aviasales.com${link}${sep}marker=${MARKER}&currency=ils&language=en` : null,
  };
}

module.exports = { token, market, month, toJourney, ticketTimes, usable, MAX_MINUTES, ymOf, dayOf, airlineName, METERS, MARKER };
