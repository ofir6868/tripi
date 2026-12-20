// LiteAPI (Nuitée): the one place that knows which key we hold, which environment it
// opens, and how many calls of each kind a month may spend. lib/hotel-content.js and
// lib/flight-search.js ask here instead of reading LITEAPI_KEY themselves.
//
// ---- what a call costs (read 2026-12-20) ----
// https://docs.nuitee.com/reference/api-pricing-usage-costs — usage is billed by calendar
// month, and:
//   - hotel content, rates and booking endpoints are free "within the Terms of Service and
//     a 5000:1 search-to-book ratio"; searches beyond the ratio "may be billed" (no price
//     is published for them);
//   - a flight search beyond a 1500:1 search-to-booking ratio costs EUR 0.005;
//   - the price-index endpoints ($0.05) and the places endpoints ($0.01) bill per request.
//     We call neither: hotels are found by coordinates (/data/hotels), not by place.
// We send nobody to book through LiteAPI — the Book buttons open a public search site — so
// our ratio is searches:0 and every search is, on paper, beyond it. That is the number the
// limits below are set against: a month at every ceiling costs at most EUR 5 in flight
// searches (1,000 × 0.005), and the hotel side stays at a few thousand calls a month, far
// under anything that reads as bulk use. Terms: https://connect.nuitee.com/terms/ (§3, §5:
// display rates to our own users, no redistribution, no bulk download, no bypassing limits).
//
// ---- the key ----
// One variable: LITEAPI_KEY. A sandbox key starts "sand_", a production key "prod_"; the
// environment is read from that prefix, and LITEAPI_ENV=sandbox|production overrides it
// for a key that carries neither. Swapping to production is changing LITEAPI_KEY, nothing
// else. The sandbox's test inventory filters (lib/flight-search.js) run only in sandbox.
//
// ---- the meters ----
// Each kind of call has its own monthly ceiling in lib/api-budget.js (api_usage, durable,
// shared by every instance, counted before the call, failing closed). A spent ceiling is
// the same answer as a missing key: no price line, no flight prices, the rest of the page
// as it was. Every limit can be moved with its env variable without a deploy of code.

const key = () => process.env.LITEAPI_KEY || null;
const base = () => process.env.LITEAPI_BASE || 'https://api.liteapi.travel/v3.0';

function env() {
  const forced = String(process.env.LITEAPI_ENV || '').toLowerCase();
  if (forced === 'sandbox' || forced === 'production') return forced;
  const k = key();
  if (!k) return null;
  if (/^prod_/i.test(k)) return 'production';
  return 'sandbox'; // "sand_…", or a key we cannot read: the careful side, with the filters on
}
const isSandbox = () => env() === 'sandbox';

const headers = (json = false) => ({
  'X-API-Key': key(),
  Accept: 'application/json',
  ...(json ? { 'Content-Type': 'application/json' } : {}),
});

// Billing is by calendar month; the provider does not say in which time zone, so UTC.
const METERS = [
  {
    meter: 'liteapi_hotels', scopes: ['liteapi_hotels'], limit: 3000, env: 'LITEAPI_HOTELS_MONTHLY_LIMIT',
    endpoint: 'GET /data/hotels',
    what: 'מלונות ליד נקודה (תמונה, דירוג, כוכבים) בכרטיסי הלילה',
    fallback: 'מלונות מ-OpenStreetMap, בלי תמונה ובלי מחיר',
  },
  {
    meter: 'liteapi_rates', scopes: ['liteapi_rate'], limit: 1500, env: 'LITEAPI_RATES_MONTHLY_LIMIT',
    endpoint: 'POST /hotels/min-rates',
    what: 'המחיר הזול ללילה בכרטיסי המלונות ובכלי המלונות של הצ׳אט',
    fallback: 'הכרטיס בלי שורת מחיר',
  },
  {
    meter: 'liteapi_hotel', scopes: ['liteapi_hotel'], limit: 1500, env: 'LITEAPI_HOTEL_MONTHLY_LIMIT',
    endpoint: 'GET /data/hotel',
    what: 'דף פרטי המלון (תמונות, מתקנים, שעות)',
    fallback: 'הכרטיס עצמו, בלי דף פרטים',
  },
  {
    meter: 'liteapi_reviews', scopes: ['liteapi_reviews'], limit: 1500, env: 'LITEAPI_REVIEWS_MONTHLY_LIMIT',
    endpoint: 'GET /data/reviews',
    what: 'מה אורחים אהבו ופחות אהבו, בדף פרטי המלון',
    fallback: 'דף הפרטים בלי סיכום הביקורות',
  },
  {
    meter: 'liteapi_flights', scopes: ['liteapi_flights'], limit: 600, env: 'LITEAPI_FLIGHTS_MONTHLY_LIMIT',
    endpoint: 'POST /flights/rates',
    what: 'חיפוש טיסות ביום שנבחר (לשונית התחבורה וכלי הטיסות של הצ׳אט)',
    fallback: 'קישורים לאותו מסלול ותאריך בגוגל טיסות, סקייסקאנר וקיאק',
    eurPerCall: 0.005,
  },
  {
    // the "a day earlier?" strip is seven searches a view: its own, smaller allowance, so
    // it can never use up the searches a traveller actually asked for
    meter: 'liteapi_flight_days', scopes: ['liteapi_flight_days'], limit: 400, env: 'LITEAPI_FLIGHT_DAYS_MONTHLY_LIMIT',
    endpoint: 'POST /flights/rates',
    what: 'פס "יום לפני / יום אחרי" בגיליון הטיסות',
    fallback: 'הימים הסמוכים בלי מחיר',
    eurPerCall: 0.005,
  },
].map((m) => ({ ...m, tz: 'UTC', free: null, provider: 'liteapi' }));

function limitOf(def) {
  const raw = def.env ? process.env[def.env] : undefined;
  if (raw !== undefined && raw !== '' && Number.isFinite(+raw) && +raw >= 0) return Math.floor(+raw);
  return def.limit;
}

module.exports = { key, base, env, isSandbox, headers, METERS, limitOf };
