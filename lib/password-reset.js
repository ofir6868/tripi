// A forgotten password: one link, by mail, to the address the account was opened with.
//
// Until Dec 24 2026 there was no way back at all: whoever signed up with a password and
// forgot it lost their trips, unless they thought of pressing Google with the same address.
//
// What the link is: 32 random bytes, of which only the hash is kept (password_resets, one
// row per account), good for half an hour and for one use. It rides after the # of the
// address, which no server, log or Referer ever sees (public/js/reset.js takes it off the
// address bar first thing).
//
// Who gets in with it. Nobody's address is checked at sign-up, so the mail may reach
// somebody who never opened an account here, when its owner mistyped their own address or
// typed another's. Whoever reads that inbox could then set a password. That is the rule
// everywhere on this site already (Google with the same address opens the same account,
// routes/auth.js accountOf): the account belongs to whoever reads its mail. So:
//   - the mail goes only when asked for, only to the address on the account, and names no
//     person and no trip;
//   - somebody who registered another's address loses their hold on it: the password they
//     chose is replaced and every sign-in from before is over (lib/auth.js);
//   - Google and Apple stay connected as they were. They were vouched for by the same
//     address, so both ways in lead to the same person, and an account that never had a
//     password gets its first one, as in the settings.
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { rateLimiter } = require('./rate-limit');
const { inTransaction } = require('./guest');
const { ORIGIN } = require('./canonical-origin');
const mail = require('./mail');

const MINUTES = 30;
const HOUR = 60 * 60 * 1000;
// three an hour per account, so nobody's inbox can be flooded from here, and forty a day in
// all: the free plan's hundred is shared, and must not be spent by one bored visitor. Both
// are silent (the answer never says whether there is an account), so only the log knows.
const perAccount = rateLimiter({ windowMs: HOUR, max: 3, durable: 'reset-mail' });
const perDay = rateLimiter({ windowMs: 24 * HOUR, max: 40, durable: 'reset-mail-day' });

const hashOf = (token) => crypto.createHash('sha256').update('password-reset:' + String(token || '')).digest('hex');

function letter(link, lang) {
  const he = lang !== 'en';
  const w = he
    ? { subject: 'סיסמה חדשה ל-TRIP MAKER', lead: 'ביקשתם לבחור סיסמה חדשה.', button: 'לבחירת סיסמה', small: `הקישור תקף ${MINUTES} דקות. לא ביקשתם? אפשר להתעלם, שום דבר לא השתנה.` }
    : { subject: 'A new password for TRIP MAKER', lead: 'You asked to choose a new password.', button: 'Choose a password', small: `The link works for ${MINUTES} minutes. Not you? Ignore this, nothing has changed.` };
  return {
    subject: w.subject,
    text: `${w.lead}\n\n${link}\n\n${w.small}\n`,
    html: `<!DOCTYPE html><html lang="${he ? 'he' : 'en'}" dir="${he ? 'rtl' : 'ltr'}"><body style="margin:0;padding:32px 20px;background:#f5f3ee;font-family:Arial,sans-serif;color:#1b1d2c">`
      + `<div style="max-width:420px;margin:0 auto;background:#ffffff;border-radius:18px;padding:28px 24px;text-align:center">`
      + `<div dir="ltr" style="font-weight:bold;letter-spacing:2px;font-size:15px;margin-bottom:18px">TRIP MAKER</div>`
      + `<p style="font-size:18px;margin:0 0 22px">${w.lead}</p>`
      + `<a href="${link}" style="display:inline-block;background:#ffb45c;color:#241302;font-weight:bold;font-size:17px;text-decoration:none;padding:14px 30px;border-radius:999px">${w.button}</a>`
      + `<p style="font-size:13px;line-height:1.6;color:#6a6c7a;margin:24px 0 0">${w.small}</p></div></body></html>`,
  };
}

// Somebody asked for a link. Runs after the answer went out, so neither what it says nor how
// long it took tells whether the address has an account. → what happened, for the check
async function ask(pool, rawEmail, lang) {
  const { rows: [user] } = await pool.query('SELECT id, email FROM users WHERE email = lower($1) AND NOT is_guest', [String(rawEmail).trim()]);
  if (!user) return 'nobody';
  if (!mail.deliverable(user.email)) return 'undeliverable';
  await Promise.all([perAccount.prime(user.id), perDay.prime('all')]);
  if (perAccount.blocked(user.id) || perDay.blocked('all')) {
    console.warn(`password reset: over the limit (${perDay.blocked('all') ? 'the day' : 'the account'})`);
    return 'limited';
  }
  perAccount.hit(user.id); perDay.hit('all');
  const token = crypto.randomBytes(32).toString('base64url');
  await pool.query(
    `INSERT INTO password_resets (user_id, token_hash, expires_at) VALUES ($1, $2, now() + interval '${MINUTES} minutes')
     ON CONFLICT (user_id) DO UPDATE SET token_hash = EXCLUDED.token_hash, expires_at = EXCLUDED.expires_at`,
    [user.id, hashOf(token)]);
  // our own address, never the Host header: a forged one would mail out a link to elsewhere
  return (await mail.send({ to: user.email, ...letter(`${ORIGIN}/reset#${token}`, lang) })) ? 'sent' : 'failed';
}

// The link came back with a new password. → the account, or null for a link that is used,
// replaced, too old or invented
async function use(pool, token, password) {
  if (!/^[A-Za-z0-9_-]{43}$/.test(String(token || ''))) return null;
  const passwordHash = await bcrypt.hash(password, 10);
  return inTransaction(pool, async (client) => {
    // taken and gone in one statement: the same link in two tabs sets one password
    const { rows: [hit] } = await client.query('DELETE FROM password_resets WHERE token_hash = $1 RETURNING user_id, expires_at > now() AS live', [hashOf(token)]);
    if (!hit || !hit.live) return null;
    // a code already on its way from the app belongs to the sign-ins that end here
    await client.query('DELETE FROM sign_in_codes WHERE user_id = $1', [hit.user_id]);
    // by this machine's clock, the one that dates the new sign-in a moment from now
    const { rows: [user] } = await client.query(
      `UPDATE users SET password_hash = $1, sessions_from = to_timestamp($2) WHERE id = $3 AND NOT is_guest
       RETURNING id, name, email, is_admin, is_guest`,
      [passwordHash, Math.floor(Date.now() / 1000), hit.user_id]);
    return user || null;
  });
}

module.exports = { ask, use, letter, MINUTES };
