const express = require('express');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../lib/db');
const { JWT_SECRET, readToken, forgetSessions, authRequired, authOptional } = require('../lib/auth');
const { rateLimiter } = require('../lib/rate-limit');
const analytics = require('../lib/posthog');
const testTraffic = require('../lib/test-traffic');
const { createGuest, claimGuest, mergeGuestInto, inTransaction } = require('../lib/guest');
const { keepingMoney } = require('../lib/people-names');
const { preview: deletePreview, deleteAccount } = require('../lib/delete-account');
const aiConsent = require('../lib/ai-consent');
const apple = require('../lib/apple');
const vault = require('../lib/connectors');
const { ORIGIN, isLocalHost } = require('../lib/canonical-origin');
const mail = require('../lib/mail');
const passwordReset = require('../lib/password-reset');
const { keepAlive } = require('../lib/background');
const { langOf } = require('../lib/i18n');
const { OPERATOR } = require('../lib/legal');

const router = express.Router();

// register: every attempt counts (mass account creation). login: only *failed*
// attempts count (below), so real users are never locked out by their own logins.
const registerLimit = rateLimiter({
  windowMs: 15 * 60 * 1000, max: 10, durable: 'register',
  error: 'יותר מדי נסיונות הרשמה — נסו שוב בעוד רבע שעה',
});
const loginLimit = rateLimiter({ windowMs: 15 * 60 * 1000, max: 15, durable: 'login-fail' });
// keyed by user id (not IP): a wrong current-password guess counts against the
// account being attacked, same brute-force shape as login but scoped per-account
const passwordChangeLimit = rateLimiter({
  windowMs: 15 * 60 * 1000, max: 10, durable: 'password-change',
  error: 'יותר מדי נסיונות — נסו שוב בעוד רבע שעה',
});
// a forgotten password: how many links one address asks for, and how many it tries to use
// (lib/password-reset.js counts the mails themselves)
const forgotLimit = rateLimiter({
  windowMs: 60 * 60 * 1000, max: 10, durable: 'forgot',
  error: 'ביקשתם כבר כמה קישורים. נסו שוב בעוד שעה',
});
const resetLimit = rateLimiter({
  windowMs: 15 * 60 * 1000, max: 20, durable: 'reset-use',
  error: 'יותר מדי נסיונות — נסו שוב בעוד רבע שעה',
});
const googleLimit = rateLimiter({
  windowMs: 15 * 60 * 1000, max: 30,
  error: 'יותר מדי נסיונות התחברות עם Google — נסו שוב בעוד רבע שעה',
});
// a guest is minted once per browser, the first time it creates a trip (lib/guest.js).
// Every guest is a fresh set of AI quotas, so minting is the thing to pace — the same
// shape and the same allowance as registering, which it replaces at that moment.
const guestLimit = rateLimiter({
  windowMs: 15 * 60 * 1000, max: 10, durable: 'guest-mint',
  error: 'יותר מדי טיולים חדשים מהכתובת הזו — נסו שוב בעוד רבע שעה',
});

// a hash of nothing anyone knows, compared against when the email has no password to check
const oauthNonce = require('../lib/oauth-nonce');
const wayBack = require('../lib/way-back');
const DUMMY_HASH = '$2a$10$CwTycUXWue0Thq9StjUM0uJ8.n7j/5h9yU1PbG7xRzIP0nBq7ZpOa';

const GOOGLE_CLIENT_ID = () => process.env.GOOGLE_CLIENT_ID || '';
const GOOGLE_CLIENT_SECRET = () => process.env.GOOGLE_CLIENT_SECRET || '';
const googleConfigured = () => !!(GOOGLE_CLIENT_ID() && GOOGLE_CLIENT_SECRET());

function publicOrigin(req) {
  // Render terminates TLS at the proxy; trust proxy is on in server.js
  const proto = (req.get('x-forwarded-proto') || req.protocol || 'http').split(',')[0].trim();
  const host = (req.get('x-forwarded-host') || req.get('host') || '').split(',')[0].trim();
  return `${proto}://${host}`;
}

function googleRedirectUri(req) {
  return process.env.GOOGLE_REDIRECT_URI || `${publicOrigin(req)}/api/auth/google/callback`;
}

function signUserToken(user, extra = {}) {
  const claims = { ...extra, id: user.id, name: user.name, is_admin: !!user.is_admin };
  if (user.is_guest) claims.guest = true; // routes read it to keep the two account-only doors shut
  return jwt.sign(claims, JWT_SECRET, { expiresIn: '30d' });
}

// the guest a request arrives as, if it does — the id the sign-up or login below folds
// into the account. A token that says guest but names a row that was already claimed
// (two tabs, two sign-ups) is treated as no guest at all by the helpers themselves.
const guestOf = (req) => (req.user && req.user.guest ? req.user.id : null);

const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email, is_admin: !!u.is_admin });

function safeReturnPath(raw) {
  if (!raw || typeof raw !== 'string') return '/';
  // only same-origin relative paths — block open redirects
  if (!raw.startsWith('/') || raw.startsWith('//') || raw.includes('\\')) return '/';
  return raw.slice(0, 300);
}

// A guest account for a visitor who wants to plan before signing up (lib/guest.js).
// Minted only when the wizard is about to create a trip — the client asks for it at
// that moment and never before, so a visitor who only browses leaves no row behind.
router.post('/api/auth/guest', guestLimit.middleware, async (req, res) => {
  try {
    const user = await createGuest(pool);
    analytics.capture('guest_started', 'user_' + user.id, {});
    // a test's guest stays a test on every later request (lib/test-traffic.js)
    const token = signUserToken(user, testTraffic.isTest() ? { test: true } : {});
    wayBack.leave(res, user, { test: testTraffic.isTest() });
    res.json({ token, user: { ...publicUser(user), is_guest: true } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'שגיאת שרת' });
  }
});

// The same browser, after its storage was emptied under it (lib/way-back.js): the cookie the
// server left there gets it a sign-in again. Asked by js/page-shell.js before the page shows.
// Only from our own pages, and only for the person it was left for as they were then: a guest
// who has become an account since is asked for the account's own sign-in.
router.post('/api/auth/back', async (req, res) => {
  res.set('Cache-Control', 'no-store');
  if (!/^(same-origin|none)?$/.test(req.get('sec-fetch-site') || '')) return res.status(403).json({ error: 'לא מכאן' });
  try {
    const note = wayBack.read(req);
    const { rows: [me] } = note ? await pool.query(
      `SELECT id, name, email, is_admin, is_guest, ai_ok, (password_hash IS NOT NULL) AS has_password FROM users WHERE id = $1 AND is_guest = $2
        AND (sessions_from IS NULL OR sessions_from <= to_timestamp($3))`,
      [note.who, note.guest, note.iat]) : { rows: [] };
    if (!me) {
      wayBack.drop(res);
      return res.status(401).json({ error: 'נדרשת התחברות' });
    }
    // how often the storage is emptied under people, and after how long
    analytics.capture('came_back_recognized', 'user_' + me.id, { guest: me.is_guest, days_away: Math.floor((Date.now() / 1000 - note.iat) / 86400) });
    const extra = note.test ? { test: true } : {};
    wayBack.leave(res, me, extra);
    res.json({ token: signUserToken(me, extra), user: me });
  } catch (err) {
    console.error('way back:', err.message);
    res.status(503).json({ error: 'מסד הנתונים לא זמין כרגע — נסו שוב בעוד רגע' });
  }
});

// signing out on this browser: the page forgets its copy, and this the server's
router.post('/api/auth/leave', (_req, res) => { wayBack.drop(res); res.json({ ok: true }); });

router.post('/api/auth/register', registerLimit.middleware, authOptional, async (req, res) => {
  try {
    const { name, email, password } = req.body || {};
    if (!name || !email || !password) return res.status(400).json({ error: 'נא למלא את כל השדות' });
    if (password.length < 6) return res.status(400).json({ error: 'הסיסמה חייבת להכיל לפחות 6 תווים' });
    const hash = await bcrypt.hash(password, 10);
    // a guest signing up keeps their id: the row they planned on becomes the account
    let user = guestOf(req)
      ? await claimGuest(pool, guestOf(req), { name: name.trim(), email: email.trim(), passwordHash: hash })
      : null;
    if (!user) {
      const { rows } = await pool.query(
        'INSERT INTO users (name, email, password_hash) VALUES ($1, lower($2), $3) RETURNING id, name, email, is_admin',
        [name.trim(), email.trim(), hash]
      );
      user = rows[0];
    }
    // acquisition: the moment of signup, captured server-side so it can't be lost
    // to an adblocker; joins the person's first_source (set by the client) by id
    analytics.capture('signed_up', 'user_' + user.id, { method: 'email', from_guest: !!guestOf(req) });
    const token = signUserToken(user);
    wayBack.leave(res, user);
    res.json({ token, user });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'כתובת האימייל כבר רשומה במערכת' });
    console.error(err);
    res.status(500).json({ error: 'שגיאת שרת' });
  }
});

router.post('/api/auth/login', authOptional, async (req, res) => {
  try {
    await loginLimit.prime(req.ip);
    if (loginLimit.blocked(req.ip)) {
      return res.status(429).json({ error: 'יותר מדי נסיונות התחברות כושלים — נסו שוב בעוד רבע שעה' });
    }
    const { email, password } = req.body || {};
    if (!email || !password) return res.status(400).json({ error: 'נא למלא אימייל וסיסמה' });
    const { rows } = await pool.query('SELECT * FROM users WHERE email = lower($1)', [email.trim()]);
    const user = rows[0];
    // no such user still pays for one bcrypt comparison: an answer that came back faster
    // for unknown emails told a scanner which addresses have accounts
    const ok = user && user.password_hash
      ? await bcrypt.compare(String(password), user.password_hash)
      : (await bcrypt.compare(String(password), DUMMY_HASH), false);
    if (!ok) {
      loginLimit.hit(req.ip); // brute-force signal: only wrong credentials count
      return res.status(401).json({ error: 'אימייל או סיסמה שגויים' });
    }
    // the trips planned as a guest in this browser come along into the account
    if (guestOf(req)) await mergeGuestInto(pool, guestOf(req), user.id);
    const token = signUserToken(user);
    wayBack.leave(res, user);
    res.json({ token, user: publicUser(user) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'שגיאת שרת' });
  }
});

// "שכחתי סיסמה" (lib/password-reset.js). The answer is the same, and as quick, whether or not
// the address has an account: the looking up and the sending happen after it.
router.post('/api/auth/forgot', forgotLimit.middleware, (req, res) => {
  const email = String((req.body || {}).email || '').trim();
  if (!mail.ready()) return res.status(503).json({ error: 'אי אפשר לשלוח מייל כרגע' });
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'נראה שחסר משהו באימייל' });
  keepAlive(passwordReset.ask(pool, email, langOf(req))
    .then((how) => console.log(`password reset: ${how}`))
    .catch((err) => console.error('password reset:', err.message)));
  res.json({ ok: true });
});

// the link from the mail, with the password they chose: in, and everybody else out
router.post('/api/auth/reset', resetLimit.middleware, authOptional, async (req, res) => {
  res.set('Cache-Control', 'no-store');
  try {
    const { token, password } = req.body || {};
    // before the link is spent: a password too short must not cost them the mail
    if (typeof password !== 'string' || password.length < 6) return res.status(400).json({ error: 'הסיסמה צריכה לפחות 6 תווים' });
    const user = await passwordReset.use(pool, token, password);
    if (!user) return res.status(410).json({ error: 'הקישור כבר לא תקף', over: true });
    forgetSessions();
    if (guestOf(req)) await mergeGuestInto(pool, guestOf(req), user.id);
    analytics.capture('password_reset_done', 'user_' + user.id, {});
    wayBack.leave(res, user);
    res.json({ token: signUserToken(user), user: publicUser(user) });
  } catch (err) {
    console.error('password reset:', err.message);
    res.status(500).json({ error: 'שגיאת שרת' });
  }
});

// the client's cached user can predate the admin column — this is the fresh copy.
// has_password tells the settings screen whether to ask for a current password
// (a Google-only account has none yet, and is setting its first one)
router.get('/api/me', authRequired, async (req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT id, name, email, is_admin, is_guest, ai_ok, (password_hash IS NOT NULL) AS has_password FROM users WHERE id = $1',
      [req.user.id]
    );
    const me = rows[0];
    // `gone`: the account was deleted, so the iPhone app deletes its copy too. A sign-in that
    // only ended keeps the files that are on that phone alone (ios/TripMaker/PhoneFiles.swift)
    if (!me) return res.status(401).json({ error: 'המשתמש לא נמצא', expired: true, gone: true });
    // whoever keeps coming back stays signed in: every page load asks this, and a token
    // more than a day old goes back as a new one. The 30 days are for somebody who stopped.
    // (a guest token whose row has since become an account is not turned into one of those)
    const same = !(req.user.guest && !me.is_guest);
    const stale = Date.now() / 1000 - (req.user.iat || 0) > 86400 && same;
    if (same) wayBack.renew(req, res, me, { test: !!req.user.test });
    res.json(stale ? { ...me, token: signUserToken(me, req.user.test ? { test: true } : {}) } : me);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'שגיאת שרת' });
  }
});

// settings screen: rename. Email is the account's stable identity (also the
// login handle) and isn't editable here — changing it is a bigger, separate
// feature (re-verification etc.) that nobody has asked for yet.
router.patch('/api/me', authRequired, async (req, res) => {
  try {
    const name = String((req.body && req.body.name) || '').trim();
    if (!name) return res.status(400).json({ error: 'נא למלא שם' });
    if (name.length > 80) return res.status(400).json({ error: 'השם ארוך מדי' });
    // what they paid and owe is written by name: it changes with them (lib/people-names.js)
    const rows = await inTransaction(pool, (client) => keepingMoney(client, [req.user.id], async () => (await client.query(
      `UPDATE users SET name = $1 WHERE id = $2
       RETURNING id, name, email, is_admin, is_guest, (password_hash IS NOT NULL) AS has_password`,
      [name, req.user.id]
    )).rows));
    if (!rows[0]) return res.status(401).json({ error: 'המשתמש לא נמצא' });
    // the token carries the name too, and the server signs edits and payments with it
    res.json(req.user.guest && !rows[0].is_guest ? rows[0] : { ...rows[0], token: signUserToken(rows[0], req.user.test ? { test: true } : {}) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'שגיאת שרת' });
  }
});

// settings screen: change (or, for a Google-only account with no password yet,
// set a first) password. Current password is required whenever one already
// exists — this is the one endpoint where "logged in" alone must not be enough,
// since a stolen/left-open session shouldn't be able to lock the real owner out.
router.post('/api/me/password', authRequired, async (req, res) => {
  try {
    await passwordChangeLimit.prime(req.user.id);
    if (passwordChangeLimit.blocked(req.user.id)) {
      return res.status(429).json({ error: 'יותר מדי נסיונות — נסו שוב בעוד רבע שעה' });
    }
    const { currentPassword, newPassword } = req.body || {};
    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({ error: 'הסיסמה החדשה חייבת להכיל לפחות 6 תווים' });
    }
    const { rows } = await pool.query('SELECT password_hash FROM users WHERE id = $1', [req.user.id]);
    if (!rows[0]) return res.status(401).json({ error: 'המשתמש לא נמצא' });
    const { password_hash } = rows[0];
    if (password_hash) {
      const ok = currentPassword && await bcrypt.compare(currentPassword, password_hash);
      if (!ok) {
        passwordChangeLimit.hit(req.user.id);
        return res.status(401).json({ error: 'הסיסמה הנוכחית שגויה' });
      }
    }
    const hash = await bcrypt.hash(newPassword, 10);
    // A new password in place of an old one ends every other sign-in, as a reset does
    // (lib/password-reset.js), and the browser it was changed in gets a fresh one. Until
    // Dec 28 2026 a lost phone stayed in for as long as it kept being opened. The first
    // password of a Google or Apple account asks for no proof, so it ends nothing: a phone
    // left open on a table must not be enough to put its owner out everywhere else.
    const others = !!password_hash;
    const user = await inTransaction(pool, async (client) => {
      if (others) await client.query('DELETE FROM sign_in_codes WHERE user_id = $1', [req.user.id]);
      return (await client.query(
        `UPDATE users SET password_hash = $1, sessions_from = COALESCE(to_timestamp($2), sessions_from) WHERE id = $3
         RETURNING id, name, email, is_admin, is_guest`,
        [hash, others ? Math.floor(Date.now() / 1000) : null, req.user.id])).rows[0];
    });
    if (!user) return res.status(401).json({ error: 'המשתמש לא נמצא' });
    if (!others) return res.json({ ok: true });
    forgetSessions();
    const extra = req.user.test ? { test: true } : {};
    wayBack.leave(res, user, extra);
    res.set('Cache-Control', 'no-store').json({ ok: true, others_out: true, token: signUserToken(user, extra) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'שגיאת שרת' });
  }
});

// the one question about the AI, answered (public/js/common.js askAi) or taken back in the
// settings: lib/ai-consent.js reads it before anything is sent
router.post('/api/me/ai', authRequired, async (req, res) => {
  try {
    await aiConsent.save(req.user.id, (req.body || {}).ok === true);
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'שגיאת שרת' });
  }
});

// settings screen: what would go if they deleted the account now, for the confirmation
router.get('/api/me/delete', authRequired, async (req, res) => {
  try {
    const p = await deletePreview(req.user.id);
    if (!p) return res.status(401).json({ error: 'המשתמש לא נמצא', expired: true });
    res.json(p);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'שגיאת שרת' });
  }
});

// ...and gone (lib/delete-account.js). A guest too: their trips are as much theirs. An
// account with a password asks for it, for the same reason changing it does: a phone left
// open on a table must not be enough to wipe someone's trips.
router.post('/api/me/delete', authRequired, async (req, res) => {
  try {
    const b = req.body || {};
    if (b.confirm !== true) return res.status(400).json({ error: 'צריך לאשר את המחיקה' });
    const { rows: [me] } = await pool.query('SELECT password_hash, is_admin FROM users WHERE id = $1', [req.user.id]);
    if (!me) return res.status(401).json({ error: 'המשתמש לא נמצא', expired: true });
    if (me.is_admin) return res.status(400).json({ error: 'זה חשבון ניהול. צריך להסיר קודם את הרשאת הניהול' });
    if (me.password_hash) {
      await passwordChangeLimit.prime(req.user.id);
      if (passwordChangeLimit.blocked(req.user.id)) return res.status(429).json({ error: 'יותר מדי נסיונות — נסו שוב בעוד רבע שעה' });
      if (!b.password || !(await bcrypt.compare(String(b.password), me.password_hash))) {
        passwordChangeLimit.hit(req.user.id);
        return res.status(403).json({ error: 'הסיסמה שגויה' });
      }
    }
    const out = await deleteAccount(req.user.id);
    wayBack.drop(res);
    if (!out) return res.status(401).json({ error: 'המשתמש לא נמצא', expired: true });
    res.json({ ok: true, ...out });
  } catch (err) {
    console.error('delete account:', err);
    res.status(500).json({ error: 'המחיקה לא הושלמה, ושום דבר לא נמחק. נסו שוב' });
  }
});

// ---------- referrals: three friends signed up through your link = every AI quota doubled ----------
//
// The link is /?ref=CODE. Any page that lands with ?ref= keeps the code in the browser
// (common.js), and the first sign-in afterwards claims it — a claim is accepted only for
// an account younger than half an hour with no referrer yet, so a link forwarded to an
// old user changes nothing, and nobody can be claimed twice. The third accepted claim
// flips the referrer's bonus (lib/quota.js reads it); the referred friends get nothing
// beyond the app itself, which keeps the loop honest: the only thing worth faking is
// three real sign-ups.
const REFERRALS_NEEDED = 3;
const CLAIM_WINDOW = "interval '30 minutes'";

async function referralCodeFor(userId) {
  const { rows } = await pool.query('SELECT referral_code FROM users WHERE id = $1', [userId]);
  if (!rows[0]) return null;
  if (rows[0].referral_code) return rows[0].referral_code;
  for (let i = 0; i < 10; i++) {
    const code = crypto.randomBytes(5).toString('base64url').replace(/[-_]/g, 'x').slice(0, 7);
    const upd = await pool.query(
      'UPDATE users SET referral_code = $1 WHERE id = $2 AND referral_code IS NULL RETURNING referral_code', [code, userId]
    ).catch((err) => { if (err.code === '23505') return { rows: [] }; throw err; });
    if (upd.rows[0]) return upd.rows[0].referral_code;
    const again = await pool.query('SELECT referral_code FROM users WHERE id = $1', [userId]);
    if (again.rows[0] && again.rows[0].referral_code) return again.rows[0].referral_code; // a parallel request won
  }
  return null;
}

router.get('/api/me/referral', authRequired, async (req, res) => {
  try {
    const code = await referralCodeFor(req.user.id);
    if (!code) return res.status(401).json({ error: 'המשתמש לא נמצא' });
    const { rows } = await pool.query(
      'SELECT (SELECT count(*) FROM users WHERE referred_by = $1)::int AS referred, referral_bonus FROM users WHERE id = $1', [req.user.id]
    );
    res.json({
      code,
      link: `${publicOrigin(req)}/?ref=${code}&utm_source=referral`,
      referred: rows[0].referred,
      needed: REFERRALS_NEEDED,
      bonus: !!rows[0].referral_bonus,
      multiplier: require('../lib/quota').BONUS_MULTIPLIER,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'שגיאת שרת' });
  }
});

router.post('/api/me/referral/claim', authRequired, async (req, res) => {
  try {
    const ref = String((req.body && req.body.ref) || '').trim().slice(0, 20);
    if (!/^[A-Za-z0-9]{4,20}$/.test(ref)) return res.json({ claimed: false });
    const { rows } = await pool.query(
      `UPDATE users SET referred_by = r.id
         FROM (SELECT id FROM users WHERE referral_code = $1) r
        WHERE users.id = $2 AND users.referred_by IS NULL AND r.id <> users.id
          AND users.created_at > now() - ${CLAIM_WINDOW}
        RETURNING r.id AS referrer`,
      [ref, req.user.id]
    );
    if (!rows[0]) return res.json({ claimed: false });
    const referrer = rows[0].referrer;
    const { rows: n } = await pool.query(
      `UPDATE users SET referral_bonus = true
        WHERE id = $1 AND NOT referral_bonus AND (SELECT count(*) FROM users WHERE referred_by = $1) >= $2
        RETURNING id`,
      [referrer, REFERRALS_NEEDED]
    );
    if (n[0]) require('../lib/quota').forgetBonus(referrer);
    res.json({ claimed: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'שגיאת שרת' });
  }
});

// The account behind an identity somebody else vouches for (Google, Apple): the one that
// already signs in that way, the one with the same email, or a new one — and for a guest,
// the row they planned on becomes it, or its trips follow them in.
const SUB = { google: 'google_sub', apple: 'apple_sub' };
async function accountOf(provider, { sub, email, name, guest }) {
  const col = SUB[provider];
  let user = (await pool.query(`SELECT id, name, email, is_admin FROM users WHERE ${col} = $1`, [sub])).rows[0];
  if (!user) {
    const { rows: [same] } = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    if (same) {
      // link an existing email/password account to this identity. Registering never proved
      // the email was theirs, so a password set before anybody vouched for it is dropped
      // here: otherwise anyone could register victim@gmail.com first and keep a password
      // into the account its real owner then signs into with Google (account
      // pre-hijacking). From here on the provider is how this account signs in, and what
      // that password had opened until now is closed with it.
      const { rows: [u] } = await pool.query(
        `UPDATE users SET ${col} = $1, name = COALESCE(NULLIF(name, ''), $2),
                password_hash = CASE WHEN google_sub IS NULL AND apple_sub IS NULL THEN NULL ELSE password_hash END,
                sessions_from = CASE WHEN google_sub IS NULL AND apple_sub IS NULL AND password_hash IS NOT NULL THEN to_timestamp($4) ELSE sessions_from END
         WHERE id = $3 RETURNING id, name, email, is_admin`, [sub, name, same.id, Math.floor(Date.now() / 1000)]);
      user = u;
      forgetSessions();
    } else {
      // a NEW account — and for a guest, the row they planned on is the account
      user = guest ? await claimGuest(pool, guest, { name, email, [provider + 'Sub']: sub }) : null;
      if (!user) {
        user = (await pool.query(
          `INSERT INTO users (name, email, ${col}, password_hash) VALUES ($1, $2, $3, NULL)
           RETURNING id, name, email, is_admin`, [name, email, sub])).rows[0];
      }
      // only this branch is a NEW account — the two above are returning users
      analytics.capture('signed_up', 'user_' + user.id, { method: provider, from_guest: !!guest });
    }
  }
  // a returning user who planned as a guest first: the guest's trips follow them in
  if (guest && guest !== user.id) await mergeGuestInto(pool, guest, user.id);
  return user;
}

// The iPhone app signs in on a sheet of Safari, and the way back into the app is an address
// other apps could claim. So what travels is not the key itself but a sealed note that
// opens only for whoever knows the secret this sign-in started with (PKCE's idea):
// ?app=<sha256 of the secret> goes in, tripmaker://auth?code=… comes out, and the app
// trades code + secret for the key at POST /api/auth/app.
const APP_BACK = 'tripmaker://auth';
const appChallenge = (raw) => (/^[A-Za-z0-9_-]{43}$/.test(String(raw || '')) ? String(raw) : null);
const appCode = (token, challenge) => encodeURIComponent(vault.seal(JSON.stringify({ t: token, c: challenge, e: Date.now() + 2 * 60 * 1000 })));
router.post('/api/auth/app', googleLimit.middleware, async (req, res) => {
  try {
    const b = req.body || {};
    const note = JSON.parse(vault.open(String(b.code || '')) || 'null');
    const mine = crypto.createHash('sha256').update(String(b.secret || '')).digest('base64url');
    if (!note || note.e < Date.now() || note.c !== mine) return res.status(400).json({ error: 'ההתחברות לא הושלמה. נסו שוב' });
    const who = await readToken(note.t);
    const { rows: [u] } = who ? await pool.query('SELECT * FROM users WHERE id = $1', [who.id]) : { rows: [] };
    if (!u) return res.status(400).json({ error: 'ההתחברות לא הושלמה. נסו שוב' });
    res.json({ token: note.t, user: publicUser(u) });
  } catch (err) {
    console.error('app sign-in:', err.message);
    res.status(400).json({ error: 'ההתחברות לא הושלמה. נסו שוב' });
  }
});

// ---------- Sign in with Apple (lib/apple.js) ----------

const appleName = (n) => [n && n.firstName, n && n.lastName].map((x) => String(x || '').trim()).filter(Boolean).join(' ').slice(0, 80);
async function appleAccount({ sub, email, verified }, { name, guest, refresh, client }) {
  if (!verified) throw new Error('apple email not verified');
  // Apple gives the name once, at the first sign-in, and may hide the address behind a
  // relay whose first half is no name to call anybody
  const fallback = /@privaterelay\.appleid\.com$/.test(email) ? 'מטייל' : email.split('@')[0];
  const user = await accountOf('apple', { sub, email, name: name || fallback, guest });
  if (refresh) await pool.query('UPDATE users SET apple_refresh_enc = $1, apple_client = $2 WHERE id = $3', [vault.seal(refresh), client, user.id]);
  return user;
}

// from the phone: the system's own sheet already signed them in, and this is its word
router.post('/api/auth/apple/app', googleLimit.middleware, authOptional, async (req, res) => {
  if (!apple.appReady()) return res.status(503).json({ error: 'התחברות עם Apple לא זמינה כרגע' });
  try {
    const b = req.body || {};
    const client = apple.env('APPLE_BUNDLE_ID');
    const who = await apple.verify(b.identityToken, { audience: client, nonce: crypto.createHash('sha256').update(String(b.nonce || '')).digest('hex') });
    const got = b.code && apple.hasKey() ? await apple.exchange(String(b.code), client).catch((err) => { console.error(err.message); return {}; }) : {};
    const user = await appleAccount(who, { name: appleName(b.name), guest: guestOf(req), refresh: got.refresh_token, client });
    res.json({ token: signUserToken(user), user: publicUser(user) });
  } catch (err) {
    console.error('apple app sign-in:', err.message);
    res.status(401).json({ error: 'ההתחברות עם Apple לא הושלמה. נסו שוב' });
  }
});

// ---------- from the app to the site ----------
// Apple's sign-in is on the phone only, and may have hidden the address: there is no email
// or password to type on a computer. So the app shows a code, and the site takes it. One
// live code per account, ten minutes, one use; wrong ones count with wrong passwords.
const CODE_LETTERS = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const codeHash = (raw) => crypto.createHash('sha256').update('sign-in-code:' + String(raw || '').toUpperCase().replace(/[^0-9A-Z]/g, '')).digest('hex');

router.post('/api/auth/code', authRequired, async (req, res) => {
  try {
    const { rows: [me] } = await pool.query('SELECT is_guest FROM users WHERE id = $1', [req.user.id]);
    if (!me) return res.status(401).json({ error: 'המשתמש לא נמצא', expired: true });
    if (me.is_guest) return res.status(400).json({ error: 'צריך להיכנס לחשבון קודם' });
    const code = Array.from({ length: 8 }, () => CODE_LETTERS[crypto.randomInt(CODE_LETTERS.length)]).join('');
    await pool.query(
      `INSERT INTO sign_in_codes (user_id, code_hash, expires_at) VALUES ($1, $2, now() + interval '10 minutes')
       ON CONFLICT (user_id) DO UPDATE SET code_hash = EXCLUDED.code_hash, expires_at = EXCLUDED.expires_at`,
      [req.user.id, codeHash(code)]);
    res.json({ code: `${code.slice(0, 4)}-${code.slice(4)}`, minutes: 10 });
  } catch (err) {
    console.error('sign-in code:', err.message);
    res.status(500).json({ error: 'שגיאת שרת' });
  }
});

router.post('/api/auth/code/use', authOptional, async (req, res) => {
  try {
    await loginLimit.prime(req.ip);
    if (loginLimit.blocked(req.ip)) return res.status(429).json({ error: 'יותר מדי נסיונות — נסו שוב בעוד רבע שעה' });
    // taken and gone in one statement: two browsers with the same code cannot both get in
    const { rows: [hit] } = await pool.query('DELETE FROM sign_in_codes WHERE code_hash = $1 RETURNING user_id, expires_at > now() AS live', [codeHash((req.body || {}).code)]);
    const { rows: [user] } = hit && hit.live ? await pool.query('SELECT * FROM users WHERE id = $1 AND NOT is_guest', [hit.user_id]) : { rows: [] };
    if (!user) {
      loginLimit.hit(req.ip);
      return res.status(401).json({ error: 'הקוד לא נכון או שפג תוקפו. אפשר להוציא קוד חדש באפליקציה' });
    }
    if (guestOf(req)) await mergeGuestInto(pool, guestOf(req), user.id);
    wayBack.leave(res, user);
    res.json({ token: signUserToken(user), user: publicUser(user) });
  } catch (err) {
    console.error('sign-in code:', err.message);
    res.status(500).json({ error: 'שגיאת שרת' });
  }
});

const appleRedirect = (req) => `${publicOrigin(req)}/api/auth/apple/callback`;
router.get('/api/auth/apple', googleLimit.middleware, async (req, res) => {
  if (!apple.webReady()) return res.status(503).json({ error: 'התחברות עם Apple לא מוגדרת כרגע' });
  if (!isLocalHost(req.hostname || '') && publicOrigin(req) !== ORIGIN) return res.redirect(302, ORIGIN + req.originalUrl.replace(/^\/+/, '/'));
  const g = req.query.guest ? await readToken(String(req.query.guest)).catch(() => null) : null;
  const n = oauthNonce.issue(res, 'apple', 600, { crossPost: true });
  const state = jwt.sign({ n, r: safeReturnPath(req.query.next), g: g && g.guest ? g.id : null }, JWT_SECRET, { expiresIn: '10m' });
  res.redirect(`${apple.ISS}/auth/authorize?${new URLSearchParams({
    client_id: apple.env('APPLE_SERVICES_ID'), redirect_uri: appleRedirect(req), response_type: 'code', response_mode: 'form_post', scope: 'name email', state, nonce: n,
  })}`);
});
router.post('/api/auth/apple/callback', express.urlencoded({ extended: false, limit: '20kb' }), async (req, res) => {
  const fail = (msg) => res.redirect(303, `/?${new URLSearchParams({ google_error: msg })}`);
  try {
    const b = req.body || {};
    if (!apple.webReady()) return fail('התחברות עם Apple לא מוגדרת');
    if (b.error) return fail('ההתחברות עם Apple בוטלה');
    let st;
    try {
      st = jwt.verify(String(b.state), JWT_SECRET);
      if (!oauthNonce.check(req, res, 'apple', st.n)) throw new Error('nonce');
    } catch { return fail('פג תוקף הבקשה — נסו שוב'); }
    const client = apple.env('APPLE_SERVICES_ID');
    const got = await apple.exchange(String(b.code), client, appleRedirect(req));
    const who = await apple.verify(got.id_token, { audience: client, nonce: st.n });
    let given = null; try { given = JSON.parse(b.user || 'null'); } catch { /* only on a first sign-in */ }
    const user = await appleAccount(who, { name: appleName(given && given.name), guest: Number.isInteger(st.g) ? st.g : null, refresh: got.refresh_token, client });
    const dest = new URL(safeReturnPath(st.r), publicOrigin(req));
    dest.hash = `google_token=${encodeURIComponent(signUserToken(user))}`;
    res.redirect(303, dest.pathname + dest.search + dest.hash);
  } catch (err) {
    console.error('apple sign-in:', err.message);
    return fail('ההתחברות עם Apple לא הושלמה');
  }
});

// ---------- Google OAuth ----------

router.get('/api/auth/providers', (_req, res) => {
  // reset: a forgotten password gets a link by mail. Until mail is set up (lib/mail.js) the
  // screen says where to write instead. The environment alone decides it, and a change there
  // comes with a deploy, which empties Vercel's edge: every page view asks, the function doesn't
  res.set('Vercel-CDN-Cache-Control', 'max-age=86400');
  res.json({ google: googleConfigured(), apple: apple.webReady(), appleApp: apple.appReady(), reset: mail.ready(), ...(mail.ready() ? {} : { help: OPERATOR.email }) });
});

router.get('/api/auth/google', googleLimit.middleware, async (req, res) => {
  if (!googleConfigured()) {
    return res.status(503).json({ error: 'התחברות עם Google לא מוגדרת כרגע' });
  }
  // Google accepts only the redirect URIs listed in the Cloud Console, and only the
  // canonical origin's callback is listed there. A flow started on any other door (www.,
  // http://, a phone holding an old www. page) would send its own host's callback and get
  // "Error 400: redirect_uri_mismatch". Restart such a flow on the canonical origin: the
  // state is a signed token, not a cookie, so nothing is lost by moving hosts here.
  if (!process.env.GOOGLE_REDIRECT_URI && !isLocalHost(req.hostname || '')
      && publicOrigin(req) !== ORIGIN) {
    return res.redirect(302, ORIGIN + req.originalUrl.replace(/^\/+/, '/'));
  }
  // a guest arrives here by navigation, not by fetch, so the guest token rides the
  // query string instead of the Authorization header; only its id is kept, inside the
  // signed state, so the callback can fold the guest into whoever Google says this is
  let guest = null;
  try {
    const g = req.query.guest ? await readToken(String(req.query.guest)) : null;
    if (g && g.guest) guest = g.id;
  } catch { /* an expired or forged guest token is simply no guest */ }
  const state = jwt.sign(
    { n: oauthNonce.issue(res, 'login', 600), r: safeReturnPath(req.query.next), g: guest, a: appChallenge(req.query.app) },
    JWT_SECRET,
    { expiresIn: '10m' },
  );
  const params = new URLSearchParams({
    client_id: GOOGLE_CLIENT_ID(),
    redirect_uri: googleRedirectUri(req),
    response_type: 'code',
    scope: 'openid email profile',
    state,
    prompt: 'select_account',
  });
  // "שכחתי סיסמה" with a Gmail address: Google opens on that account
  const hint = String(req.query.hint || '');
  if (hint.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(hint)) params.set('login_hint', hint);
  res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params}`);
});

router.get('/api/auth/google/callback', async (req, res) => {
  let app = null; // the iPhone app's challenge, when it is the one asking (APP_BACK above)
  const fail = (msg) => {
    const q = new URLSearchParams({ google_error: msg });
    res.redirect(app ? `${APP_BACK}?error=1` : `/?${q}`);
  };
  try {
    if (!googleConfigured()) return fail('התחברות עם Google לא מוגדרת');
    const { code, state, error } = req.query;
    // a cancel has to find its way back into the app too, and changes nothing by itself
    try { app = appChallenge(jwt.verify(String(state), JWT_SECRET).a); } catch { /* checked for real below */ }
    if (error) return fail('ההתחברות עם Google בוטלה');
    if (!code || !state) return fail('תשובה לא תקינה מ-Google');

    let returnPath = '/';
    let guest = null;
    try {
      const st = jwt.verify(String(state), JWT_SECRET);
      // only the browser that started this sign-in may finish it (login CSRF, lib/oauth-nonce.js)
      if (!oauthNonce.check(req, res, 'login', st.n)) throw new Error('nonce');
      returnPath = safeReturnPath(st.r);
      guest = Number.isInteger(st.g) ? st.g : null;
    } catch {
      return fail('פג תוקף הבקשה — נסו שוב');
    }

    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code: String(code),
        client_id: GOOGLE_CLIENT_ID(),
        client_secret: GOOGLE_CLIENT_SECRET(),
        redirect_uri: googleRedirectUri(req),
        grant_type: 'authorization_code',
      }),
    });
    const tokenJson = await tokenRes.json().catch(() => ({}));
    if (!tokenRes.ok || !tokenJson.access_token) {
      console.error('google token exchange failed', tokenJson);
      return fail('לא הצלחנו להשלים את ההתחברות עם Google');
    }

    const profileRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: { Authorization: `Bearer ${tokenJson.access_token}` },
    });
    const profile = await profileRes.json().catch(() => ({}));
    if (!profileRes.ok || !profile.sub || !profile.email) {
      console.error('google userinfo failed', profile);
      return fail('לא הצלחנו לקרוא את פרטי החשבון מ-Google');
    }
    if (profile.email_verified === false) {
      return fail('יש לאמת את האימייל ב-Google לפני ההתחברות');
    }

    const email = String(profile.email).trim().toLowerCase();
    const name = String(profile.name || profile.given_name || email.split('@')[0]).trim().slice(0, 80);
    const sub = String(profile.sub);

    const user = await accountOf('google', { sub, email, name, guest });

    const token = signUserToken(user);
    if (app) return res.redirect(`${APP_BACK}?code=${appCode(token, app)}`);
    // fragment keeps the JWT out of server/proxy access logs for the landing page
    const dest = new URL(returnPath, publicOrigin(req));
    dest.hash = `google_token=${encodeURIComponent(token)}`;
    res.redirect(dest.pathname + dest.search + dest.hash);
  } catch (err) {
    console.error(err);
    return fail('שגיאה בהתחברות עם Google');
  }
});

module.exports = router;
