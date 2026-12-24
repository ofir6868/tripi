// Sign in with Apple, beside Google (App Store guideline 4.8), on the site and in the
// iPhone app. Closed until its keys exist: the app's door opens with APPLE_BUNDLE_ID, and the
// site shows a button only with a Services ID, which the first version goes without (Ofir,
// Dec 23 2026: as little as possible to set up at Apple). From the app to the site: a code
// (routes/auth.js /api/auth/code).
//
//   APPLE_BUNDLE_ID     the app's id: who an identity token from the phone must be for
//   APPLE_SERVICES_ID   the site's id for the same sign-in
//   APPLE_TEAM_ID, APPLE_KEY_ID, APPLE_PRIVATE_KEY   the key (.p8, whole text) that proves
//                       us to Apple: to finish the site's sign-in, and to give the access
//                       back when somebody deletes their account (Apple asks for that)
const crypto = require('crypto');
const jwt = require('jsonwebtoken');

const ISS = 'https://appleid.apple.com';
const env = (k) => String(process.env[k] || '').trim();
const hasKey = () => !!(env('APPLE_TEAM_ID') && env('APPLE_KEY_ID') && env('APPLE_PRIVATE_KEY'));
const webReady = () => !!(env('APPLE_SERVICES_ID') && hasKey());
const appReady = () => !!env('APPLE_BUNDLE_ID');

let keys = { at: 0, list: [] };
async function publicKey(kid) {
  const fresh = Date.now() - keys.at < 6 * 3600e3;
  if (!fresh || (!keys.list.some((k) => k.kid === kid) && Date.now() - keys.at > 60e3)) {
    const r = await fetch(`${ISS}/auth/keys`, { signal: AbortSignal.timeout(6000) });
    if (!r.ok) throw new Error(`apple keys ${r.status}`);
    keys = { at: Date.now(), list: (await r.json()).keys || [] };
  }
  const jwk = keys.list.find((k) => k.kid === kid);
  if (!jwk) throw new Error('unknown apple key');
  return crypto.createPublicKey({ key: jwk, format: 'jwk' });
}

// Who Apple says this is: signed by Apple, for us, now, and answering the question we asked
// (`nonce`: the phone sends its hash to Apple and the plain one to us)
async function verify(idToken, { audience, nonce }) {
  const head = jwt.decode(String(idToken || ''), { complete: true });
  if (!head || head.header.alg !== 'RS256') throw new Error('not an apple token');
  const c = jwt.verify(idToken, await publicKey(head.header.kid), { algorithms: ['RS256'], issuer: ISS, audience });
  if (!nonce || c.nonce !== nonce) throw new Error('nonce');
  if (!c.sub || !c.email) throw new Error('apple sent no email');
  return { sub: String(c.sub), email: String(c.email).toLowerCase(), verified: c.email_verified === true || c.email_verified === 'true' };
}

// the .p8 as it was, also when it was pasted on a phone and lost its line breaks or its
// first and last lines
const pem = (text) => {
  const body = text.replace(/-----[A-Z ]*-----/g, '').replace(/\\n|\s/g, '');
  return `-----BEGIN PRIVATE KEY-----\n${(body.match(/.{1,64}/g) || []).join('\n')}\n-----END PRIVATE KEY-----\n`;
};
const clientSecret = (clientId) => jwt.sign({}, pem(env('APPLE_PRIVATE_KEY')), {
  algorithm: 'ES256', keyid: env('APPLE_KEY_ID'), issuer: env('APPLE_TEAM_ID'), audience: ISS, subject: clientId, expiresIn: '5m',
});
const post = (path, body) => fetch(`${ISS}/auth/${path}`, {
  method: 'POST', signal: AbortSignal.timeout(8000),
  headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(body),
});

async function exchange(code, clientId, redirectUri) {
  const r = await post('token', {
    client_id: clientId, client_secret: clientSecret(clientId), code, grant_type: 'authorization_code', ...(redirectUri ? { redirect_uri: redirectUri } : {}),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`apple token ${r.status} ${j.error || ''}`);
  return j; // { id_token, refresh_token, … }
}

// giving the access back, when an account is deleted. A failure is logged and goes no
// further: the person's own deletion must not wait on Apple.
async function revoke(refreshToken, clientId) {
  if (!refreshToken || !clientId || !hasKey()) return false;
  try {
    const r = await post('revoke', { client_id: clientId, client_secret: clientSecret(clientId), token: refreshToken, token_type_hint: 'refresh_token' });
    if (!r.ok) console.error('apple revoke', r.status);
    return r.ok;
  } catch (err) { console.error('apple revoke:', err.message); return false; }
}

// Does Apple take our key? Asked to finish a sign-in that never was, it turns down the sign-in
// (invalid_grant) when it knows us, and us (invalid_client) when it doesn't. One word, and
// nothing of the key; remembered, so that asking us often is not asking Apple often.
let taken = { at: 0, says: '' };
async function keyState() {
  if (!appReady() || !hasKey()) return 'missing';
  if (Date.now() - taken.at < 10 * 60e3) return taken.says;
  let says;
  try { clientSecret(env('APPLE_BUNDLE_ID')); } catch { says = 'unreadable'; }
  if (!says) {
    try { await exchange('none', env('APPLE_BUNDLE_ID')); says = 'unknown'; } catch (err) {
      says = /invalid_grant/.test(err.message) ? 'accepted' : /invalid_client/.test(err.message) ? 'refused' : 'unknown';
    }
  }
  taken = { at: Date.now(), says };
  return says;
}

module.exports = { ISS, env, webReady, appReady, hasKey, verify, exchange, revoke, keyState, _clientSecret: clientSecret, _setKeys: (list) => { keys = { at: Date.now(), list }; } };
