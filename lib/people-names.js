// The money page knows people by name: an expense says who paid and who shares it, in
// words (trip_expenses.paid_by / paid_to / split_among, trip_expense_settlements.debtor_*).
// So a person whose name changes takes their rows along, or the trip grows a second person
// who owes money and is nobody (found 2026-12-23: דנה renamed herself to "דנה כהן", her page
// said "אצלך הכל סגור" and the friend kept owing a "דנה" who was no longer there). Three
// moments change a name: the settings screen, a guest signing up, a guest logging in.
//
// Two people with one name are told apart the same way everywhere: the second to join is
// "דנה (2)" on this trip. Without it their debt to each other did not exist.
const keyOf = (n) => String(n || '').trim().toLowerCase();

// rows: [{ id, name, is_owner, joined_at }] → Map id → the name this trip knows them by
function tripNames(rows) {
  const order = [...rows].sort((a, b) => (b.is_owner ? 1 : 0) - (a.is_owner ? 1 : 0)
    || new Date(a.joined_at || 0) - new Date(b.joined_at || 0) || a.id - b.id);
  const used = new Set();
  const out = new Map();
  for (const p of order) {
    const base = String(p.name || '').trim();
    let name = base;
    for (let i = 2; used.has(keyOf(name)); i++) name = `${base} (${i})`;
    used.add(keyOf(name));
    out.set(p.id, name);
  }
  return out;
}

const MEMBERS = `
  SELECT t.id AS trip_id, u.id, u.name, (u.id = t.owner_id) AS is_owner, p.joined_at
    FROM trips t
    JOIN users u ON u.id = t.owner_id OR u.id IN (SELECT user_id FROM trip_participants WHERE trip_id = t.id)
    LEFT JOIN trip_participants p ON p.trip_id = t.id AND p.user_id = u.id
   WHERE t.id = ANY($1::int[])`;
async function namesByTrip(client, tripIds) {
  const { rows } = await client.query(MEMBERS, [tripIds]);
  const byTrip = new Map(tripIds.map((id) => [id, []]));
  for (const r of rows) byTrip.get(r.trip_id).push(r);
  return new Map([...byTrip].map(([id, list]) => [id, tripNames(list)]));
}

// Runs `change` (which renames somebody, or folds one person into another) and moves the
// money rows of their trips to whatever the people are called afterwards. `client` is a
// transaction the caller opened. `into`: { from: id, to: id } when a person becomes another.
async function keepingMoney(client, userIds, change, into = null) {
  const { rows: trips } = await client.query(
    `SELECT DISTINCT t.id FROM trips t JOIN trip_expenses e ON e.trip_id = t.id
      WHERE t.owner_id = ANY($1::int[]) OR t.id IN (SELECT trip_id FROM trip_participants WHERE user_id = ANY($1::int[]))`, [userIds]);
  const ids = trips.map((t) => t.id);
  if (!ids.length) return change();
  const before = await namesByTrip(client, ids);
  const result = await change();
  const after = await namesByTrip(client, ids);
  for (const id of ids) {
    const map = new Map();
    for (const [uid, was] of before.get(id)) {
      const now = after.get(id).get(into && uid === into.from ? into.to : uid);
      if (now && now !== was) map.set(keyOf(was), now);
    }
    if (map.size) await rewrite(client, id, map);
  }
  return result;
}

// Somebody leaves for good (lib/delete-account.js). The others' sums must not move, so the
// name on their rows becomes "משתתף שעזב" (a second one who left the same trip is "(2)").
// `change` takes them off their trips. Two passes, the one who left first: with two people
// called דנה the second is "דנה (2)" only as long as the first is there, and in one pass
// her new plain name would run into the rows the first has not left yet.
const GONE = 'משתתף שעזב';
async function leavingMoney(client, userId, change) {
  const { rows: trips } = await client.query(
    `SELECT DISTINCT t.id FROM trips t JOIN trip_expenses e ON e.trip_id = t.id
      WHERE t.owner_id = $1 OR t.id IN (SELECT trip_id FROM trip_participants WHERE user_id = $1)`, [userId]);
  const ids = trips.map((t) => t.id);
  if (!ids.length) return change();
  const before = await namesByTrip(client, ids);
  const result = await change();
  const after = await namesByTrip(client, ids);
  for (const id of ids) {
    const names = before.get(id);
    const { rows: used } = await client.query(
      `SELECT lower(paid_by) AS n FROM trip_expenses WHERE trip_id = $1 UNION SELECT lower(paid_to) FROM trip_expenses WHERE trip_id = $1
       UNION SELECT lower(x) FROM trip_expenses e, jsonb_array_elements_text(CASE WHEN jsonb_typeof(e.split_among) = 'array' THEN e.split_among ELSE '[]' END) x WHERE e.trip_id = $1
       UNION SELECT debtor_key FROM trip_expense_settlements WHERE trip_id = $1`, [id]);
    const taken = new Set(used.map((u) => keyOf(u.n)));
    let gone = GONE;
    for (let i = 2; taken.has(keyOf(gone)); i++) gone = `${GONE} (${i})`;
    if (names.has(userId)) await rewrite(client, id, new Map([[keyOf(names.get(userId)), gone]]));
    const rest = new Map();
    for (const [uid, was] of names) {
      const now = uid === userId ? null : after.get(id).get(uid);
      if (now && now !== was) rest.set(keyOf(was), now);
    }
    if (rest.size) await rewrite(client, id, rest);
  }
  return result;
}

async function rewrite(client, tripId, map) {
  const to = (n) => (n == null ? n : map.get(keyOf(n)) || n);
  const { rows } = await client.query('SELECT id, paid_by, paid_to, split_among FROM trip_expenses WHERE trip_id = $1', [tripId]);
  for (const e of rows) {
    const split = Array.isArray(e.split_among)
      ? [...new Map(e.split_among.map(to).map((n) => [keyOf(n), n])).values()] : null; // one person once
    const next = { by: to(e.paid_by), to: to(e.paid_to) };
    if (next.by === e.paid_by && next.to === e.paid_to && JSON.stringify(split) === JSON.stringify(e.split_among ?? null)) continue;
    // a payment between the two halves of one person is no payment any more
    if (next.to && keyOf(next.to) === keyOf(next.by)) { await client.query('DELETE FROM trip_expenses WHERE id = $1', [e.id]); continue; }
    await client.query('UPDATE trip_expenses SET paid_by = $1, paid_to = $2, split_among = $3 WHERE id = $4',
      [next.by, next.to, split ? JSON.stringify(split) : null, e.id]);
  }
  const { rows: marks } = await client.query('SELECT id, expense_id, debtor_name, debtor_key FROM trip_expense_settlements WHERE trip_id = $1', [tripId]);
  for (const s of marks) {
    const now = to(s.debtor_name || s.debtor_key);
    if (now === (s.debtor_name || s.debtor_key)) continue;
    const { rows: twin } = await client.query('SELECT 1 FROM trip_expense_settlements WHERE expense_id = $1 AND debtor_key = $2 AND id <> $3', [s.expense_id, keyOf(now), s.id]);
    if (twin[0]) await client.query('DELETE FROM trip_expense_settlements WHERE id = $1', [s.id]);
    else await client.query('UPDATE trip_expense_settlements SET debtor_name = $1, debtor_key = $2 WHERE id = $3', [now, keyOf(now), s.id]);
  }
}

module.exports = { tripNames, keepingMoney, leavingMoney, GONE };
