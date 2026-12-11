// Exchange rates for the money page: an expense typed in baht, soles or euros is
// converted into the trip's budget currency once, when it is saved.
//
// The source is ExchangeRate-API's open endpoint (open.er-api.com): free, no key, ~160
// currencies including the ones a big trip runs through (LAK, KHR, BOB, PEN, GTQ…),
// updated once a day. Its terms ask for one request a day per base and an attribution
// link wherever its rates show — the expense sheet carries that link. One call per
// target currency fills every pair into it, cached a day in api_cache, so a trip that
// logs fifty expenses in baht costs one request a day in total, not fifty.
const { cacheGet, cacheSet } = require('./api-budget');
const FX = require('../public/js/fx-currencies');

const SCOPE = 'fx_rates.v1';

async function getJson(url, timeoutMs = 7000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { 'User-Agent': 'TRIPMAKER/1.0 (https://tripmaker.co.il; fx)' } });
    if (!res.ok) throw new Error(`er-api ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

// every known currency's value in `to`, from the cache or one fresh call
async function table(to) {
  const hit = await cacheGet(SCOPE, to, { ttlDays: 1 });
  if (hit.hit && hit.value && hit.value.rates) return hit.value;
  const j = await getJson(`https://open.er-api.com/v6/latest/${to}`);
  if (!j || j.result !== 'success' || !j.rates) throw new Error('er-api: no rates');
  // keep only the codes the page offers: the cache stays small and the answer stays ours
  const rates = {};
  for (const code of FX.CODES) if (+j.rates[code] > 0) rates[code] = +j.rates[code];
  const out = { rates, updated: j.time_last_update_utc || null };
  await cacheSet(SCOPE, to, out);
  return out;
}

// how many `to` one `from` buys — { rate, updated } — or throws
async function rate(from, to) {
  from = String(from || '').toUpperCase();
  to = String(to || '').toUpperCase();
  if (!FX.isKnown(from) || !FX.isKnown(to)) throw Object.assign(new Error('unknown currency'), { status: 400 });
  if (from === to) return { rate: 1, updated: null };
  const t = await table(to);
  // the table is "1 `to` = rates[x] of x", so one `from` is 1 / rates[from] of `to`
  const r = t.rates[from];
  if (!(r > 0)) throw new Error(`er-api: no ${from}`);
  return { rate: 1 / r, updated: t.updated };
}

module.exports = { rate };
