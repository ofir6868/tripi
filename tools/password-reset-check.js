// Who a forgotten password's link reaches, and who it does not: `node tools/password-reset-check.js`.
// No network and no database: the account is a row here, and the mail a list. The whole way
// through, on a real database and a phone, is the promise 'forgot-password' (tools/qa/promises).
const assert = require('assert');
const http = require('http');
for (const k of ['DATABASE_URL', 'RESEND_API_KEY', 'MAIL_FROM']) delete process.env[k];
const { pool } = require('../lib/db');
const express = require('express');
const jwt = require('jsonwebtoken');
const { JWT_SECRET, readToken, forgetSessions } = require('../lib/auth');
const mail = require('../lib/mail');
const { letter } = require('../lib/password-reset');

const users = [{ id: 5, name: 'נועה', email: 'n@somebody.co', is_admin: false, is_guest: false, since: null },
  { id: 6, name: 'בוחן', email: 'reviewer@test.com', is_admin: false, is_guest: false, since: null }];
let live = null; // the one link
let looked = 0;
const codesGone = []; // whose waiting code from the app was dropped
const answer = async (sql, args = []) => {
  if (/SELECT id, email FROM users/.test(sql)) { looked++; return { rows: users.filter((u) => u.email === args[0].toLowerCase()) }; }
  if (/INSERT INTO password_resets/.test(sql)) live = { user_id: args[0], hash: args[1], live: true };
  if (/DELETE FROM password_resets/.test(sql)) { const hit = live && live.hash === args[0] ? live : null; if (hit) live = null; return { rows: hit ? [hit] : [] }; }
  if (/UPDATE users SET password_hash/.test(sql)) { const u = users.find((x) => x.id === args[2]); u.hash = args[0]; u.since = args[1] ?? u.since; return { rows: [u] }; }
  if (/SELECT password_hash FROM users/.test(sql)) return { rows: users.filter((u) => u.id === args[0]).map((u) => ({ password_hash: u.hash || null })) };
  if (/DELETE FROM sign_in_codes/.test(sql)) codesGone.push(args[0]);
  if (/extract\(epoch FROM sessions_from\)/.test(sql)) return { rows: users.filter((u) => u.since) };
  return { rows: [] };
};
pool.query = answer;
pool.connect = async () => ({ query: answer, release() {} });

const sent = [];
const real = globalThis.fetch;
globalThis.fetch = async (url, init) => {
  if (url !== 'https://api.resend.com/emails') return real(url, init);
  sent.push(JSON.parse(init.body)); return new Response('{"id":"x"}', { status: 200 });
};

(async () => {
  const app = express();
  app.use(express.json());
  app.use(require('../routes/auth'));
  const srv = http.createServer(app).listen(0, '127.0.0.1');
  await new Promise((r) => srv.once('listening', r));
  const at = `http://127.0.0.1:${srv.address().port}`;
  const post = async (p, body, headers = {}) => { const r = await real(at + p, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) }); return { status: r.status, body: await r.text() }; };
  const settle = () => new Promise((r) => setTimeout(r, 60));
  const forgot = async (email, h) => { const r = await post('/api/auth/forgot', { email }, h); await settle(); return r; };
  const doors = async () => (await real(`${at}/api/auth/providers`)).json();

  // before mail is set up nothing is promised
  assert.strictEqual((await forgot('n@somebody.co')).status, 503);
  const d = await doors(); assert.strictEqual(d.reset, false); assert.ok(d.help.includes('@'), 'and there is where to write');

  process.env.RESEND_API_KEY = 'k'; process.env.MAIL_FROM = 'TRIP MAKER <noreply@tripmaker.co.il>';
  assert.deepStrictEqual([(await doors()).reset, (await doors()).help], [true, undefined]);
  const has = await forgot('N@somebody.co', { host: 'evil.example' }); const hasNot = await forgot('x@somebody.co');
  assert.deepStrictEqual(has, hasNot, 'the same answer with an account and without');
  assert.strictEqual(sent.length, 1); assert.deepStrictEqual(sent[0].to, ['n@somebody.co']);
  assert.match(sent[0].text, /https:\/\/tripmaker\.co\.il\/reset#[\w-]{43}\n/, 'to our own address, whatever the request called itself');
  assert.ok(!/נועה/.test(JSON.stringify(sent[0])), 'nothing about the person');
  await forgot('reviewer@test.com');
  assert.strictEqual(sent.length, 1, 'test.com belongs to strangers');

  const token = /reset#([\w-]+)/.exec(sent[0].text)[1];
  assert.ok(!live.hash.includes(token) && live.hash.length === 64, 'only its hash is kept');
  const before = jwt.sign({ id: 5, iat: Math.floor(Date.now() / 1000) - 60 }, JWT_SECRET);
  assert.ok(await readToken(before));
  assert.strictEqual((await post('/api/auth/reset', { token, password: '12345' })).status, 400);
  assert.strictEqual((await post('/api/auth/reset', { token, password: { length: 9 } })).status, 400);
  assert.ok(live, 'a password too short does not spend the link');
  for (const t of ['', 'x', null, { a: 1 }, 'A'.repeat(43)]) assert.strictEqual((await post('/api/auth/reset', { token: t, password: 'longer1' })).status, 410);
  const done = await post('/api/auth/reset', { token, password: 'longer1' });
  assert.strictEqual(done.status, 200);
  assert.strictEqual((await readToken(JSON.parse(done.body).token)).id, 5, 'the new sign-in works');
  assert.strictEqual(await readToken(before), null, 'the ones from before do not');
  assert.ok(await readToken(jwt.sign({ id: 6, iat: 1e9 }, JWT_SECRET)), 'and nobody else is signed out');
  assert.strictEqual((await post('/api/auth/reset', { token, password: 'longer2' })).status, 410, 'one use');

  // the password changed in the settings: this browser stays in, every other sign-in is over
  const ago = (id, s, more = {}) => jwt.sign({ ...more, id, iat: Math.floor(Date.now() / 1000) - s }, JWT_SECRET);
  const change = (as, body) => post('/api/me/password', body, { authorization: `Bearer ${as}` });
  users[0].since = null; forgetSessions(); codesGone.length = 0;
  const here = ago(5, 60, { test: true }); const lost = ago(5, 50);
  assert.strictEqual((await change(here, { currentPassword: 'wrong-1', newPassword: 'longer3' })).status, 401);
  assert.ok(await readToken(lost), 'a wrong current password signs nobody out');
  const changed = JSON.parse((await change(here, { currentPassword: 'longer1', newPassword: 'longer3' })).body);
  assert.strictEqual(changed.others_out, true);
  const fresh = await readToken(changed.token);
  assert.deepStrictEqual([fresh.id, fresh.test], [5, true], 'the browser it was changed in is handed a new sign-in');
  assert.deepStrictEqual([await readToken(here), await readToken(lost)], [null, null], 'and the ones from before are over');
  assert.deepStrictEqual(codesGone, [5], 'a code already shown in the app too');
  // a Google or Apple account's first password asks for no proof, so it puts nobody out
  const google = ago(6, 60);
  assert.deepStrictEqual(JSON.parse((await change(google, { newPassword: 'first-1' })).body), { ok: true });
  assert.ok(await readToken(google), 'the first password ends nothing');

  // three an hour to one inbox, and the answer stays the same
  for (let i = 0; i < 4; i++) assert.strictEqual((await forgot('n@somebody.co')).status, 200);
  assert.strictEqual(sent.length, 3);
  looked = 0; for (let i = 0; i < 4; i++) await forgot('n@somebody.co');
  assert.ok(looked < 4, 'and one visitor cannot ask forever');

  for (const no of ['a@test.com', 'a@x.test.com', 'a@example.org', 'a@b.test', 'a@b.invalid', 'a@localhost', 'a@b.co,c@d.co', '']) assert.ok(!mail.deliverable(no), no);
  for (const yes of ['a@gmail.com', 'a.b+c@walla.co.il', 'a@contest.com', 'a@mytest.com']) assert.ok(mail.deliverable(yes), yes);
  assert.match(letter('https://x/', 'en').html, /dir="ltr"/);
  srv.close();
  console.log('password reset: one link, one use, one inbox, and every earlier sign-in over, after a change in the settings too');
  process.exit(0);
})().catch((err) => { console.error('✗', err.message); process.exit(1); });
