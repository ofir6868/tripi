// The way back: this browser's sign-in, kept once more where a phone does not throw it away.
//
// The sign-in lives in localStorage, and Safari deletes everything a page's own code stored
// after seven days of use without a visit to the site. For an account that is a nuisance.
// For a guest (lib/guest.js) it was the trip: planned in January for March, still whole in
// the database, and out of reach on the very phone it was made on (found 2026-12-23: a third
// of the guests' dated trips are planned more than a month ahead). A cookie the *server*
// sets is not part of that clean-up. So the server leaves two:
//
//   tm_key    who this browser is, signed, HttpOnly: no script on the page can read it, it
//             goes to /api/ of this site only, and it opens nothing by itself. The one thing
//             it is good for is POST /api/auth/back (routes/auth.js), which hands this
//             browser a sign-in again. Signed with a key of its own, so it can't pass for a
//             sign-in token, nor a token for it.
//   tm_back=1 "there is something to ask for". Pages read it, so that a visitor who never
//             planned here costs no request and wakes no database (js/page-shell.js).
//
// A guest's lasts 400 days from the last visit, the most Chrome keeps a cookie (Safari's engine
// stops at 365, measured 2026-12-23). An
// account's lasts the 30 days its sign-in lasts anyway. /api/me renews it daily, which is
// also how whoever still holds a sign-in from before gets one. Signing out, deleting
// yourself and becoming an account end it. In the iPhone app the app itself keeps the
// sign-in, and the pages in it never ask (page-shell.js).
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('./auth');
const { pool } = require('./db');
const { readCookie, secure } = require('./oauth-nonce');

const KEY = 'tm_key', HINT = 'tm_back';
const SECRET = crypto.createHmac('sha256', JWT_SECRET).update('tripmaker way back').digest('hex');
const DAY = 86400;
const days = (guest) => (guest ? 400 : 30);

const line = (res, name, value, maxAge, path, http) => res.append('Set-Cookie',
  `${name}=${value}; Path=${path}; Max-Age=${maxAge}${http ? '; HttpOnly' : ''}${secure(res)}; SameSite=Lax`);

function leave(res, user, { test = false } = {}) {
  const guest = !!user.is_guest;
  const note = jwt.sign({ who: user.id, guest, ...(test ? { test } : {}) }, SECRET, { expiresIn: days(guest) * DAY });
  line(res, KEY, note, days(guest) * DAY, '/api/', true);
  line(res, HINT, '1', days(guest) * DAY, '/', false);
}

function drop(res) {
  line(res, KEY, '', 0, '/api/', true);
  line(res, HINT, '', 0, '/', false);
}

// → { who, guest, test, iat }, or null for none, a forged one or one that ran out
function read(req) {
  const raw = readCookie(req, KEY);
  if (!raw) return null;
  try {
    const n = jwt.verify(raw, SECRET, { algorithms: ['HS256'] });
    return Number.isInteger(n.who) ? n : null;
  } catch { return null; }
}

// who the cookie was left for, if they are still who they were then → { user, test, iat } | null
async function person(req) {
  const note = read(req);
  if (!note) return null;
  const { rows: [user] } = await pool.query(
    `SELECT id, name, email, is_admin, is_guest, ai_ok, (password_hash IS NOT NULL) AS has_password FROM users WHERE id = $1 AND is_guest = $2
        AND (sessions_from IS NULL OR sessions_from <= to_timestamp($3))`,
    [note.who, note.guest, note.iat]);
  return user ? { user, test: !!note.test, iat: note.iat } : null;
}

// on /api/me: once a day, and whenever the browser holds somebody else's or none
function renew(req, res, user, opts) {
  const n = read(req);
  if (n && n.who === user.id && n.guest === !!user.is_guest && Date.now() / 1000 - n.iat < DAY) return;
  leave(res, user, opts);
}

module.exports = { leave, drop, read, person, renew };
