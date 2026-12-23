// The trip counts its money in one currency, and changing it changes the money, not the
// sign in front of it. Until 2026-12-23 the switch rewrote `currency` alone: a €100 dinner
// saved as ₪370 became "€370", and a friend owed €185 for it.
//
// Every place that sets the budget frame goes through setBudget: the page's own form, the
// chat's budget_set and budget_clear, and their undo. An expense typed in the trip's old
// currency keeps what was paid (orig_amount / orig_currency), so switching back returns the
// very number that was typed, not one that went through two rates.
const fx = require('./fx');
const FX = require('../public/js/fx-currencies');

class NoRate extends Error {}
const NO_RATE = 'לא הצלחנו להביא שער המרה עכשיו, אז המטבע לא הוחלף. נסו שוב בעוד רגע';

async function convertTrip(db, tripId, from, to) {
  const { rows: [has] } = await db.query(
    `SELECT EXISTS (SELECT 1 FROM trip_expenses WHERE trip_id = $1)
         OR EXISTS (SELECT 1 FROM trip_hotels WHERE trip_id = $1 AND price_total IS NOT NULL)
         OR EXISTS (SELECT 1 FROM trip_items WHERE trip_id = $1 AND cost IS NOT NULL) AS any`, [tripId]);
  if (!has.any) return 0;
  const r = await rateOf(from, to);
  await db.query(
    `UPDATE trip_expenses SET
        amount = CASE WHEN orig_currency = $3 AND orig_amount > 0 THEN orig_amount ELSE GREATEST(round(amount * $2::numeric, 2), 0.01) END,
        orig_amount = CASE WHEN orig_currency = $3 THEN NULL WHEN orig_currency IS NULL AND paid_to IS NULL THEN amount ELSE orig_amount END,
        orig_currency = CASE WHEN orig_currency = $3 THEN NULL WHEN orig_currency IS NULL AND paid_to IS NULL THEN $4 ELSE orig_currency END
      WHERE trip_id = $1`, [tripId, r, to, from]);
  await db.query('UPDATE trip_hotels SET price_total = round(price_total * $2::numeric, 2) WHERE trip_id = $1 AND price_total IS NOT NULL', [tripId, r]);
  await db.query('UPDATE trip_items SET cost = GREATEST(round(cost * $2::numeric), 1) WHERE trip_id = $1 AND cost > 0', [tripId, r]);
  return r;
}

async function rateOf(from, to) {
  try { return (await fx.rate(from, to)).rate; } catch (err) {
    console.error(`trip-currency: ${from}>${to} ${err.message}`);
    throw Object.assign(new NoRate(NO_RATE), { status: 502 });
  }
}

const load = async (db, tripId) => (await db.query('SELECT total, currency, travelers FROM trip_budgets WHERE trip_id = $1', [tripId])).rows[0] || null;

// { total?, currency?, travelers? } over what the trip has; a field left out stays. A total
// that was not given follows the currency. → { row, prev, converted }
async function setBudget(db, tripId, next) {
  const prev = await load(db, tripId);
  const from = prev && FX.isKnown(prev.currency) ? prev.currency : 'ILS';
  const to = next.currency && FX.isKnown(next.currency) ? next.currency : from;
  const travelers = next.travelers != null ? next.travelers : (prev ? prev.travelers : 2);
  let total = next.total !== undefined ? next.total : (prev ? prev.total : null);
  let converted = false;
  if (to !== from) {
    converted = !!(await convertTrip(db, tripId, from, to));
    if (next.total === undefined && total != null) total = Math.max(1, Math.round(+total * await rateOf(from, to)));
  }
  const { rows } = await db.query(
    `INSERT INTO trip_budgets (trip_id, total, currency, travelers) VALUES ($1,$2,$3,$4)
     ON CONFLICT (trip_id) DO UPDATE SET total = $2, currency = $3, travelers = $4, updated_at = now()
     RETURNING total, currency, travelers`, [tripId, total, to, travelers]);
  return { row: rows[0], prev, converted };
}

module.exports = { setBudget, NoRate };
