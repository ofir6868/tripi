// Letters one of us wrote, or read and approved, that go out of their own mailbox.
//
// A mail to one person at one site is personal: it leaves from the writer's own Gmail, not
// from our mail service (lib/mail.js), which is for what an account asked for. The sending
// is done by a small Google Apps Script in the writer's own account
// (tools/outbox/sender.gs). It holds Google's send-only permission and cannot read mail.
// It asks here what is next, sends that one letter and says how it went.
//
// What this file promises:
//   · a letter is here only with the id of the message that approved it (the table refuses
//     it otherwise), and nobody can add one from the outside: there is no route for it
//   · a letter is handed out once. It is claimed before it is sent, so when the answer is
//     lost it stays 'sending' for a person to look at, and is never tried again by itself
//   · one address gets one letter, ever, and no more than daily_cap leave in a day
//   · paused = true stops everything at the next question
//
// No secret is kept in the repository or in the environment. The script is pasted with a
// code that works once and only for a few days; with it the script registers a key it made itself,
// and only the hash of that key is stored here.
const crypto = require('crypto');
const { pool } = require('./db');

const sha = (s) => crypto.createHash('sha256').update(String(s)).digest('hex');
const KEY = /^[A-Za-z0-9_-]{40,200}$/;

// The code opens once: whoever comes second is refused, and we hear about it.
async function pair(code, key) {
  if (!KEY.test(code || '') || !KEY.test(key || '')) return null;
  const { rows } = await pool.query(
    `UPDATE mail_sender SET key_hash = $2, code_hash = NULL, code_until = NULL, paired_at = now(), last_seen = now()
      WHERE code_hash = $1 AND code_until > now() RETURNING mailbox, from_name AS name`, [sha(code), sha(key)]);
  return rows[0] || null;
}

// → null (not our script), {paused}, {full} or {mail: {...}} / {}
async function next(key) {
  if (!KEY.test(key || '')) return null;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // the row lock is what keeps two questions at once from passing the day's cap together
    const { rows: [s] } = await client.query(
      `UPDATE mail_sender SET last_seen = now() WHERE key_hash = $1 RETURNING mailbox, paused, daily_cap`, [sha(key)]);
    let out = null;
    if (s && s.paused) out = { paused: true };
    else if (s) {
      const { rows: [{ n }] } = await client.query(
        `SELECT count(*)::int AS n FROM mail_outbox
          WHERE kind = 'letter' AND claimed_at >= date_trunc('day', now() AT TIME ZONE 'Asia/Jerusalem') AT TIME ZONE 'Asia/Jerusalem'`);
      const full = n >= s.daily_cap;
      const { rows: [m] } = await client.query(
        `UPDATE mail_outbox SET status = 'sending', claimed_at = now()
          WHERE id = (SELECT id FROM mail_outbox
                       WHERE status = 'approved' AND (not_before IS NULL OR not_before <= now())
                         AND (kind = 'test' OR NOT $1)
                       ORDER BY kind = 'test' DESC, id LIMIT 1 FOR UPDATE SKIP LOCKED)
          RETURNING id, to_email, subject, body, kind`, [full]);
      // a test goes to the mailbox itself and nowhere else, whatever the row says
      if (m) out = { mail: { id: m.id, to: m.kind === 'test' ? s.mailbox : m.to_email, subject: m.subject, body: m.body } };
      else out = full ? { full: true } : {};
    }
    await client.query('COMMIT');
    return out;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

async function report(key, { id, ok, error } = {}) {
  if (!KEY.test(key || '') || !Number.isInteger(id)) return null;
  const { rows: [s] } = await pool.query('UPDATE mail_sender SET last_seen = now() WHERE key_hash = $1 RETURNING id', [sha(key)]);
  if (!s) return null;
  const { rowCount } = await pool.query(
    `UPDATE mail_outbox SET status = $2, sent_at = CASE WHEN $2 = 'sent' THEN now() END, error = $3
      WHERE id = $1 AND status = 'sending'`,
    [id, ok === true ? 'sent' : 'failed', ok === true ? null : String(error || 'no reason given').slice(0, 300)]);
  return { noted: rowCount === 1 };
}

module.exports = { pair, next, report, sha };
