// Real flights for one leg of the trip, priced in shekels — the search behind the
// "תחבורה" tab's flight cards (public/js/trip-flights.js).
//
// Sources, in order (search() below): Travelpayouts' recent fares (free, but only the days
// somebody searched lately), then live Google Flights prices through SerpApi's free
// monthly allowance (lib/serpapi-flights.js), then LiteAPI when its key is production.
//
// The LiteAPI source is its flights rates (Nuitee), on the same key the hotels already use
// (LITEAPI_KEY). It answers one leg — origin, destination, date, passengers — with every
// itinerary its providers sell, each with its cheapest offer, the segments, the bags that
// come with it and whether it can be refunded. We never book through it: booking there is
// a passenger-data and payment flow we don't run. A traveller who likes a flight books it
// on a public search site we link to, for the same route and day (PLAYBOOK §2 — the
// feature degrades to the link, it never pretends).
//
// Rules this file keeps:
//   - shekels, always. We ask for ILS; a price that still comes back in another currency
//     is converted with the money page's daily rate (lib/fx.js) and marked as converted,
//     never printed with a ₪ in front of a number that isn't shekels.
//   - quiet is a bug: a key without flights enabled, a 4xx, a timeout — each comes back as
//     { ok:false, reason } and a log line, so the sheet says "no prices right now" and
//     offers the search sites, and the log says why.
//   - test inventory never reaches a traveller: sandbox providers sell a made-up airline
//     (Duffel's "ZZ"); any itinerary flown by one is dropped.
//   - a sandbox key shows no fares at all. The provider says its flight sandbox "does not
//     mirror production inventory or pricing" and "should not be used to validate
//     real-world pricing"; a number we know is not the price is worse than the search
//     links. LITEAPI_SANDBOX_FLIGHTS=show turns them back on, for testing only.
//   - every search is metered (lib/liteapi.js: a monthly ceiling, counted in the database
//     before the call) and cached for an hour in api_cache, shared by every instance. A
//     spent month answers like a missing key — the sheet offers the search sites.
const AIRPORTS = require('../public/js/airports.js');
// lib/fx is loaded only when a price comes back in another currency: it brings the
// database (its daily rate is cached there), and a search in shekels needs none of it
const fx = { rate: (...a) => require('./fx').rate(...a) };

const lite = require('./liteapi');
const tp = require('./travelpayouts');
const serp = require('./serpapi-flights');
// Travelpayouts answers economy one-ways from its cache (lib/travelpayouts.js); it is the
// source whenever its token is set, and LiteAPI stays behind it for what it cannot answer
const useTp = (q) => !!tp.token() && q.cabin === 'ECONOMY';
// the meter and the shared cache are loaded on the first real search, not with the module:
// they bring the database, and a query we refuse up front needs none of it
const budget = () => require('./api-budget');
const BASE = lite.base;
const key = lite.key;
const sandboxHidden = () => lite.isSandbox() && process.env.LITEAPI_SANDBOX_FLIGHTS !== 'show';

const TTL_MS = 20 * 60 * 1000; // the in-process layer in front of the shared one
const SHARED_TTL_DAYS = 1 / 24; // an hour: the booking site prices it live anyway
const MAX_JOURNEYS = 80;
const CABINS = ['ECONOMY', 'PREMIUM_ECONOMY', 'BUSINESS', 'FIRST'];
const FAKE_CARRIERS = new Set(['ZZ']);
const FAKE_NAMES = /nuit[eé]e|liteapi|test air/i;
const ISO = /^\d{4}-\d{2}-\d{2}$/;

const cache = new Map(); // key → { at, value }
function cached(k) {
  const hit = cache.get(k);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.value;
  if (hit) cache.delete(k);
  return null;
}
function store(k, value) {
  if (cache.size > 400) cache.delete(cache.keys().next().value);
  cache.set(k, { at: Date.now(), value });
}
const inflight = new Map();
function once(k, run) {
  if (inflight.has(k)) return inflight.get(k);
  const p = Promise.resolve().then(run).finally(() => inflight.delete(k));
  inflight.set(k, p);
  return p;
}

// a code we can stand behind: one from the airport index, or a metro code from the short
// list below (a city with several airports, where "any of them" is the cheaper question)
const METROS = {
  LON: 'לונדון', PAR: 'פריז', ROM: 'רומא', MIL: 'מילאנו', SEL: 'סיאול', TYO: 'טוקיו', NYC: 'ניו יורק',
  BKK: 'בנגקוק', IST: 'איסטנבול', OSA: 'אוסקה', STO: 'שטוקהולם', BUE: 'בואנוס איירס', SAO: 'סאו פאולו',
  WAS: 'וושינגטון', CHI: 'שיקגו', BJS: "בייג'ינג", SHA: 'שנגחאי', BER: 'ברלין', MOW: 'מוסקבה',
};
function cleanCode(raw) {
  const c = String(raw || '').trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(c)) return null;
  if (AIRPORTS.byCode(c) || METROS[c]) return c;
  return null;
}

// "IZ 417": the number alone ("417") is how the provider sends it, and nobody can find a
// flight by its number without the airline in front
function flightNo(s) {
  const n = String((s.flight || {}).marketingNumber || '').trim();
  if (!n) return '';
  const c = String((s.carrier || {}).marketingCode || '').toUpperCase();
  return (/[A-Za-z]/.test(n) || !c ? n : `${c} ${n}`).slice(0, 12);
}

// A flight that covers the ground faster than a jet can is not a flight. The sandbox
// mixes real fares with a test feed that sells, say, SAS from Tel Aviv to Tbilisi in
// 60 minutes (1,250km) under sequential flight numbers; a scheduled block time over
// 1,000km/h great-circle does not exist, so this is the test that tells them apart.
// Only airports in our index can be measured; anything else passes.
function tooFast(s) {
  const a = AIRPORTS.byCode(String(s.originCode || '').toUpperCase());
  const b = AIRPORTS.byCode(String(s.destinationCode || '').toUpperCase());
  const min = +(s.duration && s.duration.minutes);
  if (!a || !b || !(min > 0)) return false;
  return AIRPORTS.distanceKm(a.lat, a.lon, b.lat, b.lon) / (min / 60) > 1000;
}

// The test feed gives itself away twice: an impossible flight, and the same flight
// number at the same minute under different airlines (TG 900, TK 900, SK 900). A seller
// caught at either is a test seller, and everything it sold goes; without a seller id,
// only the caught itineraries go.
function dropTestInventory(list) {
  const twin = new Map();
  for (const j of list) {
    const sig = `${j.departDate} ${j.depart} ${j.arrive} ${j.flightNumbers.map((n) => n.replace(/^\D+\s?/, '')).join('/')}`;
    if (!twin.has(sig)) twin.set(sig, new Set());
    twin.get(sig).add(j.carriers.map((c) => c.code).join('+'));
  }
  const caught = (j) => j.impossible
    || twin.get(`${j.departDate} ${j.depart} ${j.arrive} ${j.flightNumbers.map((n) => n.replace(/^\D+\s?/, '')).join('/')}`).size > 1;
  const badSellers = new Set(list.filter((j) => caught(j) && j.seller).map((j) => j.seller));
  const out = list.filter((j) => !caught(j) && !(j.seller && badSellers.has(j.seller)));
  if (out.length < list.length) console.log(`flight-search: dropped ${list.length - out.length} test itineraries (sellers: ${[...badSellers].join(',') || 'n/a'})`);
  return out.map(({ impossible, seller, ...j }) => j);
}

// "2026-12-20T08:05:00" (the airport's own clock) → "08:05"; the date part rides along
const hhmm = (iso) => (/T(\d{2}:\d{2})/.exec(String(iso || '')) || [])[1] || '';
const ymd = (iso) => String(iso || '').slice(0, 10);

function normJourney(j) {
  const segs = Array.isArray(j.segments) ? j.segments : [];
  if (!segs.length) return null;
  // the provider's own demo airline ("Nuitée Air", the company behind LiteAPI) rides along
  // with real fares in the sandbox feed under a code a real airline could hold, so it goes
  // by its name
  if (segs.some((s) => {
    const c = s.carrier || {};
    return FAKE_CARRIERS.has(String(c.marketingCode || '').toUpperCase())
      || FAKE_NAMES.test(`${c.marketingName || ''} ${c.operatingName || ''}`);
  })) return null;
  const offer = j.cheapestOffer || (Array.isArray(j.offers) ? j.offers[0] : null);
  const price = offer && offer.pricing && offer.pricing.display;
  if (!price || !(+price.total > 0)) return null;
  const first = segs[0];
  const last = segs[segs.length - 1];
  const carriers = [];
  for (const s of segs) {
    const c = s.carrier || {};
    const code = String(c.marketingCode || '').toUpperCase();
    if (code && !carriers.some((x) => x.code === code)) {
      carriers.push({ code, name: String(c.marketingName || code).slice(0, 60), logo: /^https:\/\//.test(c.marketingLogo || '') ? c.marketingLogo : null });
    }
  }
  // a stop inside a segment (same plane, a touch-down) counts like a change of planes:
  // to the traveller both are "not direct"
  const stops = segs.length - 1 + segs.reduce((n, s) => n + (+s.stopCount || 0), 0);
  const via = [];
  for (let i = 0; i < segs.length - 1; i++) via.push(String(segs[i].destinationCode || ''));
  for (const s of segs) for (const st of (s.stops || [])) via.push(String(st.airportCode || ''));
  const bags = (offer.baggage && offer.baggage.included) || [];
  const adultBags = bags.filter((b) => !b.passengerType || b.passengerType === 'ADT');
  const per = offer.pricing.display.perPassenger && offer.pricing.display.perPassenger.adult;
  return {
    key: String(j.journeyKey || '').slice(0, 200),
    price: +price.total,
    perAdult: per && +per.total > 0 ? +per.total : null,
    currency: String(price.currency || '').toUpperCase(),
    carriers,
    flightNumbers: segs.map(flightNo).filter(Boolean),
    seller: String(((offer.provider || {}).code) || '').slice(0, 40) || null,
    impossible: segs.some(tooFast) || tooFast({ originCode: first.originCode, destinationCode: last.destinationCode, duration: j.totalDuration }),
    from: String(first.originCode || ''),
    to: String(last.destinationCode || ''),
    depart: hhmm(first.departureTime),
    departDate: ymd(first.departureTime),
    arrive: hhmm(last.arrivalTime),
    arriveDate: ymd(last.arrivalTime),
    minutes: +(j.totalDuration && j.totalDuration.minutes) || null,
    stops,
    via: [...new Set(via.filter(Boolean))].slice(0, 3),
    overnight: !!(Array.isArray(j.connections) && j.connections.some((c) => c && c.overnight)),
    cabinBag: offer.baggage ? !!offer.baggage.hasCarryOnBag : null,
    checkedBag: offer.baggage ? !!offer.baggage.hasCheckedBag : null,
    checkedKg: (adultBags.find((b) => b.bagType === 'checked') || {}).weightKg || null,
    refundable: !!(offer.terms && offer.terms.refundable),
    changeable: !!(offer.terms && offer.terms.changeable),
    seatsLeft: +(offer.fare && offer.fare.seatsRemaining) || null,
    fare: String((offer.fare && offer.fare.family) || '').slice(0, 40) || null,
    segments: segs.slice(0, 4).map((s) => ({
      from: String(s.originCode || ''), to: String(s.destinationCode || ''),
      depart: hhmm(s.departureTime), departDate: ymd(s.departureTime),
      arrive: hhmm(s.arrivalTime), arriveDate: ymd(s.arrivalTime),
      minutes: +(s.duration && s.duration.minutes) || null,
      flight: flightNo(s),
      carrier: String((s.carrier || {}).marketingName || '').slice(0, 60),
      operatedBy: (s.carrier || {}).operatingName && s.carrier.operatingName !== s.carrier.marketingName
        ? String(s.carrier.operatingName).slice(0, 60) : null,
    })),
  };
}

// every price into shekels — the ones that came back in another currency converted once
async function toShekels(list) {
  const foreign = [...new Set(list.map((j) => j.currency).filter((c) => c && c !== 'ILS'))];
  const rates = {};
  for (const c of foreign) {
    try { rates[c] = (await fx.rate(c, 'ILS')).rate; } catch { rates[c] = null; }
  }
  const out = [];
  for (const j of list) {
    if (j.currency === 'ILS') { out.push({ ...j, converted: false }); continue; }
    const r = rates[j.currency];
    if (!r) continue; // a price we can't put in shekels is a price we don't show
    out.push({
      ...j,
      price: Math.round(j.price * r),
      perAdult: j.perAdult ? Math.round(j.perAdult * r) : null,
      converted: true,
      currency: 'ILS',
    });
  }
  return out;
}

// null = the month's meter said no (no request was sent)
async function post(body, ms, meterName) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    const r = await budget().meter(meterName).fetch(`${BASE()}/flights/rates`, {
      method: 'POST',
      headers: lite.headers(true),
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
    if (!r) return null;
    const text = await r.text();
    let json = null;
    try { json = JSON.parse(text); } catch { /* reported below */ }
    if (!r.ok) {
      const msg = (json && json.error && (json.error.message || json.error.description)) || text.slice(0, 200);
      throw Object.assign(new Error(`liteapi flights ${r.status}: ${msg}`), { status: r.status });
    }
    return json || {};
  } finally {
    clearTimeout(timer);
  }
}

function cleanQuery(q) {
  const from = cleanCode(q.from);
  const to = cleanCode(q.to);
  const date = ISO.test(String(q.date || '')) ? String(q.date) : null;
  if (!from || !to || !date || from === to) return null;
  const clamp = (v, lo, hi, d) => Math.min(Math.max(Number.isFinite(+v) ? Math.round(+v) : d, lo), hi);
  const adults = clamp(q.adults, 1, 9, 2);
  const children = clamp(q.children, 0, 8, 0);
  const infants = Math.min(clamp(q.infants, 0, 4, 0), adults);
  const cabin = CABINS.includes(String(q.cabin || '').toUpperCase()) ? String(q.cabin).toUpperCase() : 'ECONOMY';
  return { from, to, date, adults, children, infants, cabin };
}

// the leg as asked: the day, and the airports where the query named an airport (a metro
// code such as LON stands for any of its airports, so it is not compared)
function answers(q, j) {
  if (j.departDate !== q.date) return false;
  if (!METROS[q.from] && j.from !== q.from) return false;
  if (!METROS[q.to] && j.to !== q.to) return false;
  return true;
}

// what the traveller can do when we have nothing (or as well as what we have): the same
// route and day on the big public search sites, in Hebrew and in shekels where they offer it
function searchLinks(q) {
  const [y, m, d] = q.date.split('-');
  const pax = q.adults + q.children + q.infants;
  const gq = encodeURIComponent(`Flights from ${q.from} to ${q.to} on ${q.date} one way ${pax} passengers`);
  const sky = `https://www.skyscanner.co.il/transport/flights/${q.from.toLowerCase()}/${q.to.toLowerCase()}/${y.slice(2)}${m}${d}/` +
    `?adultsv2=${q.adults}${q.children ? `&childrenv2=${Array(q.children).fill(8).concat(Array(q.infants).fill(1)).join('|')}` : q.infants ? `&childrenv2=${Array(q.infants).fill(1).join('|')}` : ''}` +
    `&cabinclass=${q.cabin.toLowerCase()}&rtn=0`;
  return {
    google: `https://www.google.com/travel/flights?q=${gq}&hl=iw&curr=ILS`,
    skyscanner: sky,
    kayak: `https://www.kayak.com/flights/${q.from}-${q.to}/${q.date}/${q.adults}adults${q.children ? `/children-${Array(q.children).fill(11).join('-')}` : ''}?sort=price_a`,
  };
}

// One leg, one day: every itinerary, cheapest first, in shekels. `meterName` is whose
// allowance pays for a search the cache cannot answer (the neighbouring-days strip has
// its own, so it never spends the searches a traveller asked for).
async function search(raw, { meterName = 'liteapi_flights' } = {}) {
  const q = cleanQuery(raw || {});
  if (!q) return { ok: false, reason: 'bad_query' };
  const links = searchLinks(q);
  let t = null;
  if (useTp(q)) {
    // the recent-fares cache knows only the days somebody searched; a day it has nothing
    // for goes to the live providers (Vienna, 2026-12-21: no fare cached for March 18 on
    // a route Austrian, El Al and Wizz all fly direct)
    t = await tpSearch(q, links);
    if (t.ok && t.results.length) return t;
  }
  // live Google Flights prices, on SerpApi's free monthly allowance (lib/serpapi-flights.js)
  if (serp.key()) {
    const g = await serp.search(q);
    if (g.ok) {
      return { ok: true, provider: 'google', query: q, links, results: g.results, insights: g.insights, at: new Date().toISOString() };
    }
  }
  if (t && (!t.ok || !key() || sandboxHidden())) return t;
  if (!key()) return { ok: false, reason: 'not_configured', query: q, links, results: [] };
  if (sandboxHidden()) return { ok: false, reason: 'sandbox', query: q, links, results: [] };
  const k = `s:${q.from}:${q.to}:${q.date}:${q.adults}:${q.children}:${q.infants}:${q.cabin}`;
  const hit = cached(k);
  if (hit) return hit;
  return once(k, async () => {
    const shared = await budget().cacheGet('liteapi_flights', k, { ttlDays: SHARED_TTL_DAYS });
    if (shared.hit && shared.value) { store(k, shared.value); return shared.value; }
    const body = {
      legs: [{ origin: q.from, destination: q.to, date: q.date }],
      adults: q.adults,
      currency: 'ILS',
      country: 'IL',
      cabinClass: q.cabin,
      sort: { sortBy: 'price', sortOrder: 'asc' },
    };
    if (q.children) { body.children = q.children; body.childrenAges = Array(q.children).fill(8); }
    if (q.infants) { body.infants = q.infants; body.infantAges = Array(q.infants).fill(1); }
    let json;
    try {
      json = await post(body, 25000, meterName);
    } catch (err) {
      console.error(`flight-search: ${q.from}-${q.to} ${q.date} failed (${err.message})`);
      const reason = err.status === 401 || err.status === 403 ? 'not_enabled' : err.status === 429 ? 'busy' : 'unavailable';
      return { ok: false, reason, query: q, links, results: [] };
    }
    if (!json) return { ok: false, reason: 'capped', query: q, links, results: [] };
    const journeys = ((json.data && json.data[0] && json.data[0].journeys) || []);
    // the test-feed detector only runs against the sandbox: in production two real
    // codeshares can share a minute and a number, and nothing there is a test seller
    // and an itinerary that does not fly the leg that was asked — another airport, another
    // day (the sandbox sold "TLV-BUD" leaving a different airport two days later, cheapest
    // of all) — is not an answer to the question, whatever it costs
    const parsed = journeys.map(normJourney).filter(Boolean).filter((j) => answers(q, j));
    const norm = lite.isSandbox() ? dropTestInventory(parsed)
      : parsed.filter((j) => !j.impossible).map(({ impossible, seller, ...j }) => j);
    const results = (await toShekels(norm)).sort((a, b) => a.price - b.price).slice(0, MAX_JOURNEYS);
    if (journeys.length && !results.length) console.error(`flight-search: ${journeys.length} journeys for ${q.from}-${q.to}, none usable`);
    const value = { ok: true, provider: 'liteapi', query: q, links, results, at: new Date().toISOString() };
    store(k, value);
    await budget().cacheSet('liteapi_flights', k, value);
    return value;
  });
}

// The cheapest fare on each of the days around the chosen one — the "is a day earlier
// cheaper?" strip. Each day is its own search (cached like any other), at most three at a
// time: the sandbox allows five requests a second, and the main search shares it.
async function cheapestAround(raw, span = 3) {
  const q = cleanQuery(raw || {});
  if (!q) return { ok: false, reason: 'bad_query' };
  if (useTp(q)) return tpAround(q, span);
  if (!key() || sandboxHidden()) return { ok: false, days: [] };
  const base = new Date(`${q.date}T12:00:00Z`);
  const today = new Date(); today.setUTCHours(0, 0, 0, 0);
  const days = [];
  for (let i = -span; i <= span; i++) {
    const d = new Date(base); d.setUTCDate(d.getUTCDate() + i);
    if (d < today) continue;
    days.push(d.toISOString().slice(0, 10));
  }
  const out = [];
  for (let i = 0; i < days.length; i += 3) {
    const batch = await Promise.all(days.slice(i, i + 3).map(async (date) => {
      // the chosen day itself is the traveller's search; only its neighbours are the strip's
      const r = await search({ ...q, date }, { meterName: date === q.date ? 'liteapi_flights' : 'liteapi_flight_days' });
      const best = r.ok && r.results.length ? r.results[0] : null;
      const direct = r.ok ? r.results.find((j) => j.stops === 0) : null;
      // per passenger, like the cards and the headline of the sheet
      const per = (j) => (j ? (j.perAdult || j.price) : null);
      return { date, price: per(best), direct: per(direct), ok: !!r.ok };
    }));
    out.push(...batch);
  }
  return { ok: out.some((d) => d.ok), days: out };
}

/* ---------------------------- Travelpayouts (cached fares) ---------------------------- */

// the month's rows for both kinds (any, direct-only), or null when the meter said no
async function tpMonth(q, ym) {
  const [any, direct] = await Promise.all([
    tp.month({ from: q.from, to: q.to, ym, direct: false }),
    tp.month({ from: q.from, to: q.to, ym, direct: true }),
  ]);
  if (any === null && direct === null) return null;
  return { any: any || [], direct: direct || [] };
}

// The chosen day: the cheapest ticket found for it, and the cheapest direct one when that
// is a different ticket. Rows for another day, or another airport than the one asked
// (the city code answers for all of a city's airports), are not this leg.
async function tpSearch(q, links) {
  let m;
  try {
    m = await tpMonth(q, tp.ymOf(q.date));
  } catch (err) {
    console.error(`flight-search: travelpayouts ${q.from}-${q.to} ${q.date} failed (${err.message})`);
    return { ok: false, reason: err.status === 401 || err.status === 403 ? 'not_enabled' : 'unavailable', query: q, links, results: [] };
  }
  if (!m) return { ok: false, reason: 'capped', query: q, links, results: [] };
  const seen = new Set();
  const results = [...m.any, ...m.direct]
    .filter(tp.usable)
    .map((r) => tp.toJourney(r, q, tp.airlineName))
    // the day must match; an airport may differ only for another airport of the same city
    // (asked for FCO, the cache sold Ciampino) — never for another city
    .filter((j) => j.departDate === q.date && sameCity(q.from, j.from) && sameCity(q.to, j.to))
    .filter((j) => !seen.has(j.key) && seen.add(j.key))
    .sort((a, b) => a.price - b.price);
  return { ok: true, provider: 'travelpayouts', recent: true, query: q, links, results, at: new Date().toISOString() };
}

function sameCity(asked, got) {
  if (!got || asked === got || METROS[asked]) return true;
  const a = AIRPORTS.byCode(asked);
  const b = AIRPORTS.byCode(got);
  return !!(a && b && a.city && a.city === b.city);
}

// the strip: every day around the chosen one from the same month answers (one or two)
async function tpAround(q, span) {
  const base = new Date(`${q.date}T12:00:00Z`);
  const today = new Date(); today.setUTCHours(0, 0, 0, 0);
  const days = [];
  for (let i = -span; i <= span; i++) {
    const d = new Date(base); d.setUTCDate(d.getUTCDate() + i);
    if (d >= today) days.push(d.toISOString().slice(0, 10));
  }
  const months = {};
  for (const ym of [...new Set(days.map(tp.ymOf))]) {
    try { months[ym] = await tpMonth(q, ym); } catch { months[ym] = null; }
  }
  const out = days.map((date) => {
    const m = months[tp.ymOf(date)];
    if (!m) return { date, price: null, direct: null, ok: false };
    const best = (rows) => {
      const p = rows.filter((r) => tp.dayOf(r.departure_at) === date && tp.usable(r)).map((r) => Math.round(+r.price));
      return p.length ? Math.min(...p) : null;
    };
    return { date, price: best(m.any), direct: best(m.direct), ok: true };
  });
  return { ok: out.some((d) => d.ok), days: out };
}

module.exports = { search, cheapestAround, searchLinks, cleanQuery, normJourney, dropTestInventory, METROS };
