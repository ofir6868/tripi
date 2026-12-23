// What the server's cookie can and cannot do (lib/way-back.js): `node tools/way-back-check.js`.
// It brings back the person it was left for, on the browser it was left on, and nothing else.
// No network and no database: the people are a list here.
const assert = require('assert');
const http = require('http');
delete process.env.DATABASE_URL;
const { pool } = require('../lib/db');
const express = require('express');
const jwt = require('jsonwebtoken');
const { readToken, JWT_SECRET } = require('../lib/auth');
const wayBack = require('../lib/way-back');

const people = { 7: { id: 7, name: 'אורח', email: null, is_admin: false, is_guest: true }, 8: { id: 8, name: 'נועה', email: 'n@example.test', is_admin: false, is_guest: false } };
let down = false;
pool.query = async (sql, args = []) => {
  if (down) throw new Error('down');
  const p = people[args[0]];
  if (/AND is_guest = \$2/.test(sql)) return { rows: p && p.is_guest === args[1] ? [p] : [] };
  if (/AND is_guest'?$/.test(sql.trim())) return { rows: p && p.is_guest ? [p] : [] };
  return { rows: p ? [p] : [] };
};

(async () => {
  const app = express();
  app.use(express.json());
  app.get('/leave/:id', (req, res) => { wayBack.leave(res, people[req.params.id]); res.end(); });
  app.use(require('../routes/auth'));
  const srv = http.createServer(app).listen(0, '127.0.0.1');
  await new Promise((r) => srv.once('listening', r));
  const at = `http://127.0.0.1:${srv.address().port}`;
  const jar = (r) => Object.fromEntries(r.headers.getSetCookie().map((c) => [c.slice(0, c.indexOf('=')), c]));
  const given = async (id) => jar(await fetch(`${at}/leave/${id}`));
  const value = (c) => c.split(';')[0];
  const back = (cookie, headers = {}) => fetch(`${at}/api/auth/back`, { method: 'POST', headers: { ...(cookie ? { cookie } : {}), ...headers } });

  const g = await given(7);
  assert.match(g.tm_key, /; Path=\/api\/; Max-Age=34560000; HttpOnly.*; SameSite=Lax$/, 'the key: 400 days, for the server only');
  assert.match(g.tm_back, /^tm_back=1; Path=\/; Max-Age=34560000/, 'the mark says nothing about who');
  const a = await given(8);
  assert.match(a.tm_key, /Max-Age=2592000; HttpOnly/, 'an account stays the 30 days its sign-in does');

  const r = await back(value(g.tm_key));
  const d = await r.json();
  assert.strictEqual(r.status, 200); assert.strictEqual(d.user.id, 7);
  assert.strictEqual((await readToken(d.token)).id, 7, 'and the sign-in it hands out works');
  assert.strictEqual(r.headers.get('cache-control'), 'no-store');

  const note = value(g.tm_key).slice('tm_key='.length);
  assert.strictEqual(await readToken(note), null, 'the key is not a sign-in by itself');
  const refused = {
    nothing: '', 'a sign-in token': `tm_key=${d.token}`, 'one somebody wrote': `tm_key=${jwt.sign({ who: 7, guest: true }, 'x')}`,
    'one signed like a sign-in': `tm_key=${jwt.sign({ who: 7, guest: true }, JWT_SECRET)}`, 'one with no signature': `tm_key=${jwt.sign({ who: 7, guest: true }, '', { algorithm: 'none' })}`,
    'one changed by a letter': `tm_key=${note.slice(0, -2)}${note.slice(-2) === 'AA' ? 'BB' : 'AA'}`,
  };
  for (const [why, c] of Object.entries(refused)) {
    const x = await back(c); assert.strictEqual(x.status, 401, why); assert.match(jar(x).tm_key, /Max-Age=0/, why);
  }
  assert.strictEqual((await back(value(g.tm_key), { 'sec-fetch-site': 'cross-site' })).status, 403, 'another site asks');

  people[7].is_guest = false; // the guest became an account
  assert.strictEqual((await back(value(g.tm_key))).status, 401, 'a guest key does not open the account');
  people[7].is_guest = true; const was = people[7]; delete people[7]; // deleted themselves
  assert.strictEqual((await back(value(g.tm_key))).status, 401, 'nor a deleted guest');
  people[7] = was; down = true;
  const s = await back(value(g.tm_key)); down = false;
  assert.strictEqual(s.status, 503); assert.ok(!s.headers.getSetCookie().length, 'a database that is down forgets nobody');

  const me = (token, cookie) => fetch(`${at}/api/me`, { headers: { authorization: `Bearer ${token}`, ...(cookie ? { cookie } : {}) } });
  assert.ok(jar(await me(d.token)).tm_key, 'who has only the old sign-in gets the key on their next visit');
  assert.ok(!(await me(d.token, value(g.tm_key))).headers.getSetCookie().length, 'and not again the same day');
  assert.ok(jar(await me(d.token, value(a.tm_key))).tm_key, 'somebody else\'s is replaced');
  assert.match(jar(await fetch(`${at}/api/auth/leave`, { method: 'POST' })).tm_key, /Max-Age=0/);
  srv.close();
  console.log(`way back: a guest is recognized for 400 days, ${Object.keys(refused).length + 3} others are refused`);
  process.exit(0);
})().catch((err) => { console.error('✗', err.message); process.exit(1); });
