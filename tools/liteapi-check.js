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

  global.fetch = realFetch;
  if (bad) { console.log(`liteapi: ${bad} check(s) failed`); process.exit(1); }
  console.log('liteapi: the key, the meters, the sandbox and the caps hold');
})().catch((e) => { console.error(e); process.exit(1); });
