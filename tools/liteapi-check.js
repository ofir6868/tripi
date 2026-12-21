// LiteAPI's meters, key and fallbacks, with no network, no key and no database (`npm test`).
// What must hold: the environment is read from the key; a sandbox key shows no flight
// fares; every call is counted on its own monthly meter, on the UTC month; a spent meter
// is a missing price, never an error; and a hotel already priced is not asked about again.
delete process.env.DATABASE_URL;
const lite = require('../lib/liteapi');
const { meter } = require('../lib/api-budget');

let bad = 0;
const check = (ok, what) => { if (!ok) { bad++; console.log('  ✗ ' + what); } };
console.warn = () => {}; // the no-database notice and the "spent" line are expected here

const realFetch = global.fetch;
let sent = [];
const answer = (json, status = 200) => new Response(JSON.stringify(json), { status, headers: { 'content-type': 'application/json' } });

(async () => {
  // ---- the key decides the environment ----
  process.env.LITEAPI_KEY = 'sand_abc';
  check(lite.env() === 'sandbox', 'a sand_ key is the sandbox');
  process.env.LITEAPI_KEY = 'prod_abc';
  check(lite.env() === 'production', 'a prod_ key is production');
  process.env.LITEAPI_ENV = 'sandbox';
  check(lite.env() === 'sandbox', 'LITEAPI_ENV overrides the prefix');
  delete process.env.LITEAPI_ENV;

  // ---- the meters count by the UTC month ----
  const m = meter('liteapi_flights');
  check(m.month(new Date('2027-01-01T03:00:00Z')) === '2027-01', 'the 1st at 03:00 UTC is already the new month (Pacific would still say December)');
  check(m.limit === 600, 'flights default to 600 a month');
  process.env.LITEAPI_REVIEWS_MONTHLY_LIMIT = '7';
  check(meter('liteapi_reviews').limit === 7, 'a limit moves with its env variable');
  // spend a meter to its ceiling for today (pacing included), the way a busy month would
  const drain = async (name) => { for (let i = 0; i < 5000 && (await meter(name).claim()); i++); };

  // ---- sandbox: no flight fares at all, no call made ----
  const flights = require('../lib/flight-search');
  process.env.LITEAPI_KEY = 'sand_abc';
  global.fetch = async (url) => { sent.push(String(url)); return answer({ data: [{ journeys: [] }] }); };
  const day = new Date(Date.now() + 40 * 86400000).toISOString().slice(0, 10);
  const sb = await flights.search({ from: 'TLV', to: 'ATH', date: day });
  check(!sb.ok && sb.reason === 'sandbox' && sb.links && sb.links.google, 'a sandbox key answers with the search links, not fares');
  check(sent.length === 0, 'and sends nothing');

  // ---- production: counted, and a spent month is "capped", not an error ----
  process.env.LITEAPI_KEY = 'prod_abc';
  await drain('liteapi_flights');
  const capped = await flights.search({ from: 'TLV', to: 'ROM', date: day });
  check(!capped.ok && capped.reason === 'capped' && capped.links, 'a spent month answers with the links');
  check(sent.length === 0, 'a spent month sends nothing');

  // ---- hotel prices: per hotel, cached, and `off` when the meter says no ----
  process.env.HOTEL_CONTENT_PROVIDER = 'liteapi';
  const hotels = require('../lib/hotel-content');
  sent = [];
  let body = null;
  global.fetch = async (url, init) => { sent.push(String(url)); body = JSON.parse(init.body); return answer({ data: [{ hotelId: 'a1', price: 500 }] }); };
  const q = { checkin: '2027-03-01', checkout: '2027-03-02', adults: 2, currency: 'ILS' };
  const p1 = await hotels.minPrices({ ids: ['liteapi:a1', 'liteapi:b2'], ...q });
  check(p1['liteapi:a1'] && p1['liteapi:a1'].amount === 500 && !p1['liteapi:b2'], 'priced the one with a rate');
  check(sent.length === 1 && body.hotelIds.join() === 'a1,b2', 'one call for both');
  const p2 = await hotels.minPrices({ ids: ['liteapi:a1', 'liteapi:b2', 'liteapi:c3'], ...q });
  check(sent.length === 2 && body.hotelIds.join() === 'c3', 'the next list asks only about the hotel nobody asked about');
  check(p2['liteapi:a1'] && p2['liteapi:a1'].amount === 500, 'the cached price is still there');
  await drain('liteapi_rates');
  const p3 = await hotels.minPrices({ ids: ['liteapi:a1', 'liteapi:d4'], ...q });
  check(sent.length === 2, 'a spent month sends nothing');
  check(p3.off === true && p3['liteapi:a1'] && !p3['liteapi:d4'], 'what was cached is served, the rest is marked off');
  check(!Object.keys(p3).includes('off') && JSON.stringify(p3).indexOf('off') === -1, 'the mark never reaches the JSON as a hotel');

  // ---- Travelpayouts: one month call answers the day and the strip ----
  process.env.TRAVELPAYOUTS_TOKEN = 'tp_test';
  const ym = day.slice(0, 7);
  const other = `${ym}-${day.slice(8) === '28' ? '27' : '28'}`;
  let tpCalls = [];
  // an Aviasales ticket id: carrier, local departure and arrival as epoch seconds, minutes
  const ticket = (carrier, date, clock, minutes) => {
    const dep = Date.parse(`${date}T${clock}:00Z`) / 1000;
    return `t=${carrier}${dep}${dep + minutes * 60}${String(minutes).padStart(6, '0')}TLVATH_x`;
  };
  global.fetch = async (url) => {
    const u = new URL(String(url));
    tpCalls.push(u.searchParams.get('direct'));
    const direct = u.searchParams.get('direct') === 'true';
    return answer({ success: true, data: [
      { origin: 'TLV', destination: 'ATH', origin_airport: 'TLV', destination_airport: 'ATH', price: direct ? 410 : 320, airline: direct ? 'LY' : 'A3', flight_number: '541', departure_at: `${day}T08:15:00+02:00`, transfers: direct ? 0 : 1, duration_to: direct ? 130 : 300, link: `/search/TLV${day.slice(8, 10)}${day.slice(5, 7)}ATH1?${direct ? ticket('LY', day, '08:15', 130) : 't=x'}` },
      // "1 stop, 5 h" by its duration_to, two days door to door by its ticket — not a flight to offer
      { origin: 'TLV', destination: 'ATH', origin_airport: 'TLV', destination_airport: 'ATH', price: 150, airline: 'W6', flight_number: '9', departure_at: `${day}T06:00:00+02:00`, transfers: 1, duration_to: 300, link: `/search/x?${ticket('W6', day, '06:00', 2975)}` },
      { origin: 'TLV', destination: 'ATH', origin_airport: 'TLV', destination_airport: 'ATH', price: 199, airline: 'W6', flight_number: '1', departure_at: `${other}T10:00:00+02:00`, transfers: 0, duration_to: 130, link: '/search/x' },
      { origin: 'TLV', destination: 'SKG', origin_airport: 'TLV', destination_airport: 'SKG', price: 99, airline: 'W6', flight_number: '2', departure_at: `${day}T10:00:00+02:00`, transfers: 0, duration_to: 130, link: '/search/y' },
    ] });
  };
  const t = await flights.search({ from: 'TLV', to: 'ATH', date: day, adults: 2 });
  check(t.ok && t.provider === 'travelpayouts' && t.recent, 'with a token, Travelpayouts answers');
  check(t.results.length === 2 && t.results[0].perAdult === 320 && t.results[0].price === 640, 'the day only, per adult and for two');
  check(!t.results.some((j) => j.to === 'SKG'), 'another city is not this leg');
  check(!t.results.some((j) => j.perAdult === 150), 'a two-day self-transfer is dropped, however cheap');
  const ly = t.results.find((j) => j.perAdult === 410);
  check(ly && ly.arrive === '10:25' && ly.arriveDate === day && ly.minutes === 130, 'the ticket id gives the arrival and the door-to-door minutes');
  check(/^https:\/\/www\.aviasales\.com\/search\/.+marker=766283/.test(t.results[0].book), 'the card books on Aviasales with our marker');
  check(t.results.some((j) => j.carriers[0].name === 'El Al'), 'airline codes read as names');
  check(tpCalls.length === 2, 'two calls (any, direct) for the month');
  const strip = await flights.cheapestAround({ from: 'TLV', to: 'ATH', date: day });
  check(strip.ok && tpCalls.length <= 4, 'the strip reads the cached month (a second month at most)');

  // two markets: each knows other days; the same flight keeps its lower price
  process.env.TRAVELPAYOUTS_MARKET = 'ru, us,xx1';
  const mDay = `${ym}-${day.slice(8) === '26' ? '25' : '26'}`;
  global.fetch = async (url) => {
    const mk = new URL(String(url)).searchParams.get('market');
    const row = (price, date, fn) => ({ origin: 'TLV', destination: 'ROM', origin_airport: 'TLV', destination_airport: 'FCO', price, airline: 'W4', flight_number: fn, departure_at: `${date}T19:35:00+02:00`, transfers: 0, duration_to: 235, link: '/search/z' });
    return answer({ success: true, data: mk === 'ru' ? [row(210, day, '6044')] : [row(201, day, '6044'), row(180, mDay, '6044')] });
  };
  const two = await flights.search({ from: 'TLV', to: 'ROM', date: day, adults: 1 });
  check(two.ok && two.results.length === 1 && two.results[0].perAdult === 201, 'the same flight in two markets keeps the lower price');
  const twoDay = await flights.search({ from: 'TLV', to: 'ROM', date: mDay, adults: 1 });
  check(twoDay.ok && twoDay.results.length === 1, 'a day only the second market knows is answered');
  delete process.env.TRAVELPAYOUTS_MARKET;

  // ---- SerpApi (live Google Flights): a day the cache has nothing for ----
  process.env.SERPAPI_KEY = 'serp_test';
  const vDay = `${ym}-${day.slice(8) === '24' ? '23' : '24'}`;
  let serpCalls = [];
  global.fetch = async (url) => {
    const u = new URL(String(url));
    if (u.hostname === 'api.travelpayouts.com') return answer({ success: true, data: [] });
    serpCalls.push(u);
    const f = (price, no, dep, arr, mins, layovers) => ({
      price, total_duration: mins, layovers,
      flights: [{ departure_airport: { id: 'TLV', time: `${vDay} ${dep}` }, arrival_airport: { id: 'VIE', time: `${vDay} ${arr}` }, duration: mins, airline: 'Austrian', airline_logo: 'https://x/os.png', flight_number: no }],
    });
    return answer({
      best_flights: [f(780, 'OS 858', '06:15', '09:40', 265)],
      other_flights: [f(520, 'W6 2318', '04:30', '07:50', 260), { price: null, flights: [] }],
      price_insights: { lowest_price: 520, price_level: 'low', typical_price_range: [600, 900] },
    });
  };
  const v = await flights.search({ from: 'TLV', to: 'VIE', date: vDay, adults: 2, children: 1 });
  check(v.ok && v.provider === 'google' && !v.recent, 'an empty cached day goes to live Google Flights');
  check(v.results.length === 2 && v.results[0].perAdult === 520 && v.results[0].price === 1560, 'cheapest first, per person and for three');
  check(v.results[1].carriers[0].code === 'OS' && v.results[1].flightNumbers[0] === 'OS 858' && v.results[1].arrive === '09:40', 'airline, flight number, arrival');
  check(v.insights && v.insights.level === 'low' && v.insights.typical.join() === '600,900', "Google's read of the day rides along");
  check(serpCalls.length === 1 && serpCalls[0].searchParams.get('adults') === '1' && serpCalls[0].searchParams.get('currency') === 'ILS' && serpCalls[0].searchParams.get('type') === '2', 'one one-way search for one adult, in shekels');
  await flights.search({ from: 'TLV', to: 'VIE', date: vDay, adults: 1 });
  check(serpCalls.length === 1, 'another party size on the same day is the same search');
  await flights.cheapestAround({ from: 'TLV', to: 'VIE', date: vDay });
  check(serpCalls.length === 1, 'the days strip never spends live searches');
  await drain('serpapi_flights');
  const vOff = await flights.search({ from: 'TLV', to: 'VIE', date: `${ym}-${vDay.slice(8) === '22' ? '21' : '22'}`, adults: 2 });
  check(serpCalls.length === 1 && vOff.provider !== 'google', 'a spent month sends nothing; the sheet falls back as before');
  delete process.env.SERPAPI_KEY;
  delete process.env.TRAVELPAYOUTS_TOKEN;

  global.fetch = realFetch;
  if (bad) { console.log(`liteapi: ${bad} check(s) failed`); process.exit(1); }
  console.log('liteapi: the key, the meters, the sandbox and the caps hold');
})().catch((e) => { console.error(e); process.exit(1); });
