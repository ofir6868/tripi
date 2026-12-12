// A stop's price, in the trip's own currency.
//
// The cost on a stop is one number, and the page draws it with the trip's budget
// currency (₪ unless the traveller chose another). Every prompt used to ask the model
// for "an estimate per person in shekels", and on 2026-12-12 a Seoul trip came out with
// lunch at ₪35,000 and a theme park at ₪65,000: the model knew the prices in won and
// wrote them as they are paid there. A Tokyo trip from 2026-12-08 had the same thing on
// half its days, in yen. A model asked to convert in its head converts sometimes.
//
// So the model is no longer asked to convert. It writes the price the way it knows it —
// the local price, in the local currency — and names that currency (cost_currency, an
// ISO code). The conversion is ours, at the day's rate (lib/fx.js, cached a day), and a
// price we cannot convert is dropped rather than shown in the wrong unit: no price is a
// gap, a wrong price is a lie the traveller plans around.
const fx = require('./fx');
const FX = require('../public/js/fx-currencies');

// one shape for every schema that carries a cost
const COST_CURRENCY_FIELD = { type: ['string', 'null'] };

// the instruction, in the prompts' own Hebrew — one sentence every prompt shares
const COST_RULE = 'cost הוא מחיר אופייני לאדם (מספר שלם) כפי שמשלמים אותו במקום, במטבע המקומי, ו-cost_currency הוא קוד ה-ISO של המטבע הזה (למשל KRW, JPY, EUR, USD, THB, ILS) — אל תמיר לשקלים, ההמרה נעשית אצלנו; לתחנה חינמית או כשאין מחיר החזר null בשניהם';

// above this, in shekels per person, an estimate for one stop is a unit mistake, not a
// price: a long flight is the dearest stop a trip has, and it stays well under it
const MAX_ILS = { travel: 12000, other: 5000 };

async function tripCurrency(db, tripId) {
  try {
    const { rows } = await db.query('SELECT currency FROM trip_budgets WHERE trip_id = $1', [tripId]);
    const c = rows[0] && rows[0].currency;
    return c && FX.isKnown(c) ? String(c).toUpperCase() : 'ILS';
  } catch { return 'ILS'; }
}

// rates are fetched once per currency per call, and a failed one fails only its stops
async function rateOrNull(from, to, memo) {
  const k = `${from}>${to}`;
  if (!memo.has(k)) memo.set(k, fx.rate(from, to).then((r) => r.rate).catch(() => null));
  return memo.get(k);
}

// Rewrites `cost` on each entry into `target`, in place, and drops `cost_currency`.
// An entry with no currency is taken to be in `target` already (a person typing a price,
// or an older client), but still has to pass the sanity cap.
async function convertCosts(list, target = 'ILS') {
  target = FX.isKnown(target) ? String(target).toUpperCase() : 'ILS';
  const memo = new Map();
  await Promise.all((list || []).map(async (it) => {
    if (!it || typeof it !== 'object') return;
    const raw = it.cost_currency;
    delete it.cost_currency;
    const n = +it.cost;
    if (it.cost == null || !Number.isFinite(n) || n <= 0) return;
    const from = raw && FX.isKnown(raw) ? String(raw).toUpperCase() : (raw ? null : target);
    if (!from) { it.cost = null; return; } // a currency we don't know is a price we can't read
    const r = from === target ? 1 : await rateOrNull(from, target, memo);
    if (!(r > 0)) { it.cost = null; return; }
    const value = n * r;
    // the cap is in shekels: one more rate, cached like the rest
    const toIls = target === 'ILS' ? 1 : await rateOrNull(target, 'ILS', memo);
    const cap = it.category === 'נסיעה' ? MAX_ILS.travel : MAX_ILS.other;
    if (toIls > 0 && value * toIls > cap) { it.cost = null; return; }
    it.cost = Math.max(1, Math.round(value));
  }));
  return list;
}

module.exports = { convertCosts, tripCurrency, COST_RULE, COST_CURRENCY_FIELD };
