const jwt = require('jsonwebtoken');
const { pool } = require('./db');

// a known fallback secret means anyone can forge tokens (including admin ones) —
// tolerable on a laptop, never in production. Every host we deploy to ends up saying
// NODE_ENV=production here, whether it set it itself or lib/env.js read it off the
// host's own marker — that normalisation is what keeps this line honest on a host
// nobody thought about when writing it.
if (!process.env.JWT_SECRET && (process.env.NODE_ENV === 'production' || process.env.RENDER)) {
  throw new Error('JWT_SECRET is not set — refusing to start with the known dev secret in production');
}
const JWT_SECRET = process.env.JWT_SECRET || 'tripmaker-dev-secret-change-me';

// Who a token says this is. A guest's token does not run out: it is the only key to the
// trips planned in that browser — there is no password to come back with — and after 30 days
// it used to lock them out of their own trip for good (found 2026-12-23), right under the
// words "הטיול שמור בדפדפן הזה. אפשר לפתוח חשבון מתי שתרצו". Its signature still has to hold,
// and only while the row is still a guest: once claimed it is an account like any other.
async function readToken(token) {
  try { return jwt.verify(token, JWT_SECRET); } catch (err) {
    if (err.name !== 'TokenExpiredError') return null;
    const old = jwt.verify(token, JWT_SECRET, { ignoreExpiration: true });
    if (!old.guest) return null;
    const { rows } = await pool.query('SELECT 1 FROM users WHERE id = $1 AND is_guest', [old.id]);
    return rows[0] ? old : null;
  }
}

async function authRequired(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'נדרשת התחברות' });
  try { req.user = await readToken(token); } catch (err) {
    console.error('auth:', err.message);
    return res.status(503).json({ error: 'מסד הנתונים לא זמין כרגע — נסו שוב בעוד רגע' });
  }
  // `expired`: the page drops the dead token and opens the login (common.js), instead of
  // every screen showing its own dead end
  if (!req.user) return res.status(401).json({ error: 'ההתחברות פגה, נא להתחבר מחדש', expired: true });
  next();
}

async function authOptional(req, _res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (token) {
    try { req.user = (await readToken(token)) || undefined; } catch { /* nobody */ }
  }
  next();
}

// admin flag: read once per request from the DB, never off the token. The JWT's
// is_admin claim was trusted until 2026-12-20 — which meant a demotion (or a token stolen
// from an admin) kept admin rights for the token's whole 30 days. The database is the
// only place a demotion is written, so it is the only place the flag is read.
async function isAdmin(req) {
  if (!req.user) return false;
  if (req.adminChecked !== undefined) return req.adminChecked;
  try {
    const { rows } = await pool.query('SELECT is_admin FROM users WHERE id = $1', [req.user.id]);
    req.adminChecked = !!(rows[0] && rows[0].is_admin);
  } catch {
    req.adminChecked = false; // a DB hiccup must never hand out admin rights
  }
  return req.adminChecked;
}

// use after authRequired
async function adminRequired(req, res, next) {
  if (!(await isAdmin(req))) return res.status(403).json({ error: 'האזור הזה מיועד למנהלי המערכת' });
  next();
}

module.exports = { JWT_SECRET, readToken, authRequired, authOptional, isAdmin, adminRequired };
