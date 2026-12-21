// Live flight prices for any day — Google Flights through SerpApi, the source behind the
// flight sheet and צפי's search_flights tool when the recent-fares cache has nothing.
//
// ---- why this source (2026-12-21) ----
// Travelpayouts (lib/travelpayouts.js) is free and unlimited, but it only knows the days
// somebody searched on Aviasales in the last 48 hours: TLV-VIE on March 18 came back
// empty on a route Austrian, El Al and Wizz all fly direct. The live sources left in 2026
// are paid or gated: Amadeus Self-Service closed on 2026-07-17, Kiwi Tequila is
// invitation-only, Skyscanner wants 100K monthly users, Duffel bills every search past a
// 1,500:1 search-to-book ratio (we send nobody to book there, so all of them), LiteAPI's
// production flights need a card and an approval. SerpApi's free plan is 250 searches a
// month, no card, and its Google Flights engine answers any route on any day with the
// prices Google shows. SerpApi runs the search and carries the legal side of it; we call
// a documented, licensed API.
//   https://serpapi.com/google-flights-api   https://serpapi.com/pricing
//
// ---- how the 250 last a month ----
//   - it is the second source, never the first: a day Travelpayouts answers costs nothing
//   - one search per route, day and cabin, for one adult: the fare per person is the same
//     whoever asks, so two travellers and a family of five share one search (the total is
//     the fare times the seats, the same way the cached source counts it)
//   - every answer is kept for six hours in api_cache, shared by every instance
//   - the meter (lib/api-budget.js) releases the month day by day: a busy afternoon can
//     spend a few days ahead, never the month. A spent day answers like no key at all —
//     the sheet and צפי fall back to the search links.
//   - the "a day earlier?" strip never spends it (seven searches a view)

const key = () => process.env.SERPAPI_KEY || null;
const BASE = 'https://serpapi.com/search.json';
const TTL_DAYS = 6 / 24;
const MAX_RESULTS = 40;

const METERS = [
  {
    meter: 'serpapi_flights', scopes: ['serpapi_flights'], limit: 240, env: 'SERPAPI_FLIGHTS_MONTHLY_LIMIT',
    endpoint: 'GET /search.json?engine=google_flights',
    what: 'מחירי טיסות חיים (גוגל טיסות) ליום שאין לו מחיר במטמון — בגיליון הטיסות ובצ׳אט',
    fallback: 'קישורים לאותו מסלול ותאריך בגוגל טיסות, סקייסקאנר וקיאק',
    tz: 'UTC', free: null, provider: 'serpapi',
  },
];

const budget = () => require('./api-budget');

// A city code is "any of its airports"; Google Flights takes them as a comma list
const METRO_AIRPORTS = {
  LON: 'LHR,LGW,STN,LTN,LCY,SEN', PAR: 'CDG,ORY,BVA', ROM: 'FCO,CIA', MIL: 'MXP,LIN,BGY', SEL: 'ICN,GMP',
  TYO: 'HND,NRT', NYC: 'JFK,EWR,LGA', BKK: 'BKK,DMK', IST: 'IST,SAW', OSA: 'KIX,ITM', STO: 'ARN,BMA,NYO',
  BUE: 'EZE,AEP', SAO: 'GRU,CGH,VCP', WAS: 'IAD,DCA,BWI', CHI: 'ORD,MDW', BJS: 'PEK,PKX', SHA: 'PVG,SHA',
  BER: 'BER', MOW: 'SVO,DME,VKO',
};
const ids = (code) => METRO_AIRPORTS[code] || code;

const CLASS = { ECONOMY: 1, PREMIUM_ECONOMY: 2, BUSINESS: 3, FIRST: 4 };

// "2027-03-18 06:15" → ["2027-03-18", "06:15"]
const split = (t) => {
  const m = /^(\d{4}-\d{2}-\d{2})[ T](\d{1,2}):(\d{2})/.exec(String(t || ''));
  return m ? [m[1], `${m[2].padStart(2, '0')}:${m[3]}`] : ['', ''];
};

// "OS 858", as Google writes it
function flightNo(s) {
  const n = String(s.flight_number || '').trim();
  return n.slice(0, 12);
}

const codeOf = (s) => (/^([A-Z0-9]{2})\s?\d/.exec(String(s.flight_number || '').toUpperCase()) || [])[1] || '';

// one Google Flights itinerary as the flight sheet's journey (lib/flight-search.js's shape)
function toJourney(f, q) {
  const segs = Array.isArray(f.flights) ? f.flights : [];
  const per = Math.round(+f.price);
  if (!segs.length || !(per > 0)) return null;
  const first = segs[0];
  const last = segs[segs.length - 1];
  const [departDate, depart] = split(first.departure_airport && first.departure_airport.time);
  const [arriveDate, arrive] = split(last.arrival_airport && last.arrival_airport.time);
  if (!departDate) return null;
  const carriers = [];
  for (const s of segs) {
    const code = codeOf(s) || String(s.airline || '').slice(0, 3).toUpperCase();
    if (!code || carriers.some((c) => c.code === code)) continue;
    carriers.push({
      code,
      name: String(s.airline || code).slice(0, 60),
      logo: /^https:\/\//.test(s.airline_logo || '') ? s.airline_logo : null,
    });
  }
  const layovers = Array.isArray(f.layovers) ? f.layovers : [];
  const from = String((first.departure_airport || {}).id || q.from);
  const to = String((last.arrival_airport || {}).id || q.to);
  return {
    key: `g:${from}:${to}:${departDate}T${depart}:${segs.map(flightNo).join('/')}`.slice(0, 200),
    price: per * (q.adults + q.children),
    perAdult: per,
    currency: 'ILS',
    carriers,
    flightNumbers: segs.map(flightNo).filter(Boolean),
    from,
    to,
    depart,
    departDate,
    arrive,
    arriveDate,
    minutes: +f.total_duration || null,
    stops: layovers.length || segs.length - 1,
    via: [...new Set(layovers.map((l) => String(l.id || '')).filter(Boolean))].slice(0, 3),
    overnight: layovers.some((l) => l && l.overnight) || segs.some((s) => s && s.overnight),
    cabinBag: null, checkedBag: null, checkedKg: null,
    refundable: false, changeable: false, seatsLeft: null, fare: null,
    segments: segs.slice(0, 4).map((s) => {
      const [dd, dt] = split(s.departure_airport && s.departure_airport.time);
      const [ad, at] = split(s.arrival_airport && s.arrival_airport.time);
      return {
        from: String((s.departure_airport || {}).id || ''), to: String((s.arrival_airport || {}).id || ''),
        depart: dt, departDate: dd, arrive: at, arriveDate: ad,
        minutes: +s.duration || null,
        flight: flightNo(s),
        carrier: String(s.airline || '').slice(0, 60),
        operatedBy: null,
      };
    }),
    converted: false,
    recent: false,
  };
}

// Google's own read of the day's price: "low", "typical" or "high" against the route's
// usual range — worth a sentence to a traveller deciding whether to book now
function insights(json) {
  const p = json && json.price_insights;
  if (!p) return null;
  const range = Array.isArray(p.typical_price_range) && p.typical_price_range.length === 2
    && p.typical_price_range.every((n) => +n > 0) ? p.typical_price_range.map((n) => Math.round(+n)) : null;
  const level = ['low', 'typical', 'high'].includes(p.price_level) ? p.price_level : null;
  if (!level && !range) return null;
  return { level, typical: range, lowest: +p.lowest_price > 0 ? Math.round(+p.lowest_price) : null };
}

// The day's flights for one adult, cheapest first, or { ok:false, reason } — the same
// contract as the other sources, so lib/flight-search.js can stack them.
async function search(q) {
  if (!key()) return { ok: false, reason: 'not_configured' };
  const k = `${q.from}:${q.to}:${q.date}:${q.cabin}`;
  const b = budget();
  const hit = await b.cacheGet('serpapi_flights', k, { ttlDays: TTL_DAYS });
  let raw = hit.hit ? hit.value : null;
  if (!raw) {
    raw = await b.once(`serp:${k}`, async () => {
      const params = new URLSearchParams({
        engine: 'google_flights', departure_id: ids(q.from), arrival_id: ids(q.to), outbound_date: q.date,
        type: '2', travel_class: String(CLASS[q.cabin] || 1), adults: '1',
        currency: 'ILS', hl: 'en', gl: 'il', api_key: key(),
      });
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 25000);
      let res;
      try {
        res = await b.meter('serpapi_flights').fetch(`${BASE}?${params}`, { headers: { Accept: 'application/json' }, signal: ctrl.signal });
      } catch (err) {
        console.error(`serpapi-flights: ${q.from}-${q.to} ${q.date} failed (${err.name === 'AbortError' ? 'timeout' : err.message})`);
        return { error: 'unavailable' };
      } finally {
        clearTimeout(timer);
      }
      if (!res) return { error: 'capped' };
      const text = await res.text();
      let json = null;
      try { json = JSON.parse(text); } catch { /* reported below */ }
      if (!res.ok) {
        const msg = (json && json.error) || text.slice(0, 200);
        console.error(`serpapi-flights: ${q.from}-${q.to} ${q.date} HTTP ${res.status} (${String(msg).slice(0, 200)})`);
        return { error: res.status === 401 || res.status === 403 ? 'not_enabled' : res.status === 429 ? 'capped' : 'unavailable' };
      }
      // "Google Flights hasn't returned any results" is an answer, not a failure: no
      // flights that day (or on that route) — kept, so nobody pays for it twice
      const empty = json && json.error && /hasn.t returned any results/i.test(json.error);
      if (!json || (json.error && !empty)) {
        console.error(`serpapi-flights: ${q.from}-${q.to} ${q.date}: ${String((json && json.error) || 'bad JSON').slice(0, 200)}`);
        return { error: 'unavailable' };
      }
      const value = {
        flights: [...(json.best_flights || []), ...(json.other_flights || [])],
        insights: insights(json),
      };
      await b.cacheSet('serpapi_flights', k, value);
      return value;
    });
  }
  if (raw.error) return { ok: false, reason: raw.error };
  const seen = new Set();
  const results = raw.flights
    .map((f) => toJourney(f, q))
    .filter(Boolean)
    .filter((j) => j.departDate === q.date)
    .filter((j) => !seen.has(j.key) && seen.add(j.key))
    .sort((a, b) => a.price - b.price)
    .slice(0, MAX_RESULTS);
  return { ok: true, results, insights: raw.insights || null };
}

module.exports = { key, search, toJourney, insights, METERS, METRO_AIRPORTS };
