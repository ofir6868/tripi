// Binds an OAuth round trip to the browser that started it (security review 2026-12-20).
//
// The state we hand Google is a signed token, so nobody can forge one — but anyone can
// START a flow and send the resulting consent link to someone else. For the connectors
// that meant: an attacker starts "connect Gmail" signed in as themselves, a victim
// approves it, and the victim's mail is stored on the attacker's account. For sign-in it
// meant logging a victim into the attacker's account (login CSRF). The fix is the
// standard one: the state carries a random nonce, the same nonce goes into an httpOnly
// cookie on the starting browser, and the callback refuses a state whose nonce that
// browser does not hold. SameSite=Lax still sends it on Google's top-level redirect back.
const crypto = require('crypto');

function cookieName(kind) { return `tm_oauth_${kind}`; }

// Secure everywhere but plain-http local development, where a Secure cookie is never stored
const secure = (res) => (res.req && res.req.secure === false && /^(localhost|127\.|\[::1\])/.test(res.req.hostname || '') ? '' : '; Secure');

// `crossPost`: Apple answers with a POST from its own site, which a Lax cookie never rides
function issue(res, kind, maxAgeSec = 900, { crossPost = false } = {}) {
  const n = crypto.randomBytes(16).toString('hex');
  res.append('Set-Cookie',
    `${cookieName(kind)}=${n}; Path=/api/; Max-Age=${maxAgeSec}; HttpOnly${secure(res)}; SameSite=${crossPost && secure(res) ? 'None' : 'Lax'}`);
  return n;
}

function readCookie(req, name) {
  const raw = req.headers.cookie || '';
  for (const part of raw.split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return null;
}

// true when this browser holds the nonce the state was issued with; clears it either way
function check(req, res, kind, n) {
  const held = readCookie(req, cookieName(kind));
  res.append('Set-Cookie', `${cookieName(kind)}=; Path=/api/; Max-Age=0; HttpOnly${secure(res)}; SameSite=Lax`);
  if (!held || typeof n !== 'string' || held.length !== n.length) return false;
  return crypto.timingSafeEqual(Buffer.from(held), Buffer.from(n));
}

module.exports = { issue, check, readCookie, secure };
