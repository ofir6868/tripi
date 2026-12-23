// Sign in with Apple: only Apple's word, for us, now, answering our own question
// (lib/apple.js): `node tools/apple-signin-check.js`. A key made here stands in for Apple's.
const assert = require('assert');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const apple = require('../lib/apple');

const pair = () => crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const good = pair(), other = pair();
apple._setKeys([{ ...good.publicKey.export({ format: 'jwk' }), kid: 'k1', alg: 'RS256' }]);
const token = (over = {}, { key = good, kid = 'k1', alg = 'RS256' } = {}) => jwt.sign(
  { iss: apple.ISS, aud: 'app.id', sub: '001.a', email: 'Dana@Example.com', email_verified: 'true', nonce: 'n1', ...over },
  alg === 'HS256' ? 'x' : key.privateKey, { algorithm: alg, keyid: kid, ...('exp' in over ? {} : { expiresIn: '5m' }) });
const want = { audience: 'app.id', nonce: 'n1' };

(async () => {
  assert.deepStrictEqual(await apple.verify(token(), want), { sub: '001.a', email: 'dana@example.com', verified: true });
  assert.strictEqual((await apple.verify(token({ email_verified: false }), want)).verified, false);
  const refused = {
    'another app': token({ aud: 'other' }), 'another issuer': token({ iss: 'https://evil' }), 'an old one': token({ exp: 1 }),
    'another question': token({ nonce: 'n2' }), 'no question': token({ nonce: undefined }), 'somebody else\'s key': token({}, { key: other }),
    'a shared secret': token({}, { alg: 'HS256' }), 'no email': token({ email: undefined }), nothing: '',
  };
  for (const [why, t] of Object.entries(refused)) await assert.rejects(apple.verify(t, want), undefined, why);
  await assert.rejects(apple.verify(token(), { audience: 'app.id' }), undefined, 'we asked nothing');
  assert.strictEqual(apple.webReady(), false, 'closed until the keys exist');
  console.log(`apple sign-in: Apple's word is taken, ${Object.keys(refused).length + 1} others are refused`);
})().catch((err) => { console.error('✗', err.message); process.exit(1); });
