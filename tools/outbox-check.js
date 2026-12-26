// The sender that leaves from our own mailbox: `node tools/outbox-check.js`.
// The Google script itself runs here (tools/outbox/sender.gs) with stand-ins for Google's
// services. Without a database: how it writes a letter, that it never sends one twice, and
// that it keeps to its hours. With DATABASE_URL on this machine, also the whole way through
// a real Postgres and the real routes (as .github/workflows/check.yml runs it).
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const SOURCE = fs.readFileSync(path.join(__dirname, 'outbox', 'sender.gs'), 'utf8');
const url = process.env.DATABASE_URL || '';
const real = /@(localhost|127\.0\.0\.1)[:/]/.test(url);
if (!real) process.env.DATABASE_URL = '';

// one Google account with the script in it; `site` answers its questions
function account({ me = 'me@example.com', code = 'x'.repeat(64), site }) {
  const store = {}; const sent = []; let triggers = []; let now = new Date('2026-12-27T08:00:00Z');
  const box = { sent, store, said: [], failMail: null, clock: (iso) => { now = new Date(iso); }, triggers: () => triggers };
  class FixedDate extends Date { constructor(...a) { if (a.length) super(...a); else super(now.getTime()); } }
  const part = (d, tz, opt) => new Intl.DateTimeFormat('en-GB', { timeZone: tz, hourCycle: 'h23', ...opt }).format(d);
  const context = vm.createContext({
    Date: FixedDate, JSON, Number, String, Object,
    console: { log: (s) => box.said.push(s) },
    PropertiesService: { getScriptProperties: () => ({
      getProperty: (k) => (k in store ? store[k] : null), setProperty: (k, v) => { store[k] = String(v); },
      setProperties: (o) => { for (const k of Object.keys(o)) store[k] = String(o[k]); },
      getProperties: () => ({ ...store }), getKeys: () => Object.keys(store), deleteProperty: (k) => { delete store[k]; } }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }) },
    Session: { getEffectiveUser: () => ({ getEmail: () => me }) },
    ScriptApp: { getProjectTriggers: () => [...triggers], deleteTrigger: (t) => { triggers = triggers.filter((x) => x !== t); },
      newTrigger: (fn) => ({ timeBased: () => ({ everyMinutes: (m) => ({ create: () => triggers.push({ fn, m }) }) }) }) },
    Utilities: { getUuid: () => require('crypto').randomUUID(), sleep() {},
      formatDate: (d, tz, f) => (f === 'H' ? part(d, tz, { hour: 'numeric' }) : f === 'm' ? part(d, tz, { minute: 'numeric' })
        : new Intl.DateTimeFormat('en-CA', { timeZone: tz }).format(d)) },
    MailApp: { sendEmail: (to, subject, body, o) => { if (box.failMail) throw new Error(box.failMail); sent.push({ to, subject, body, ...o }); } },
    UrlFetchApp: { fetch: (u, o) => { const r = site(u, o); return { getResponseCode: () => r.status, getContentText: () => r.text }; } },
  });
  vm.runInContext(SOURCE.replace('__CODE__', code), context);
  return Object.assign(box, { go: (fn, ...a) => context[fn](...a) });
}

function alone() {
  let queue = []; let told = []; let down = false;
  const site = (u, o) => {
    const what = u.split('/').pop();
    if (what === 'report' && down) return { status: 500, text: '' };
    if (what === 'pair') return { status: 200, text: JSON.stringify({ mailbox: 'me@example.com', name: 'אני' }) };
    if (what === 'report') { told.push(JSON.parse(o.payload)); return { status: 200, text: '{"noted":true}' }; }
    return { status: 200, text: JSON.stringify(queue.length ? { mail: queue.shift() } : {}) };
  };
  const g = account({ site });
  const letter = (id, body = 'שלום') => ({ id, to: 'a@b.co.il', subject: 'נושא', body });

  g.go('install');
  assert.deepStrictEqual(JSON.parse(JSON.stringify(g.triggers())), [{ fn: 'run', m: 30 }]);
  g.go('install'); assert.strictEqual(g.triggers().length, 1, 'installing again leaves one clock');

  queue = [letter(1, 'היי דנה,\nהכלי: https://tripmaker.co.il.\nגם tripmaker.co.il/plan?a=1&b=2, או hi@tripmaker.co.il <b>')];
  g.go('work');
  assert.strictEqual(g.sent.length, 1); assert.strictEqual(g.sent[0].name, 'אני');
  const links = [...g.sent[0].htmlBody.matchAll(/href="([^"]*)"/g)].map((m) => m[1]);
  assert.deepStrictEqual(links, ['https://tripmaker.co.il', 'https://tripmaker.co.il/plan?a=1&amp;b=2'], 'each address links to itself');
  assert.match(g.sent[0].htmlBody, /^<div dir="rtl">היי דנה,<br>/); assert.ok(g.sent[0].htmlBody.includes('&lt;b&gt;') && g.sent[0].htmlBody.includes('</a>.<br>'));
  assert.ok(g.sent[0].body.includes('https://tripmaker.co.il.'), 'the plain text is the approved text, untouched');

  queue = [letter(1)]; g.go('work'); assert.strictEqual(g.sent.length, 1, 'the same letter handed out again is not sent again');
  down = true; queue = [letter(2)]; g.go('work'); assert.strictEqual(g.sent.length, 2);
  down = false; told = []; g.go('work'); assert.deepStrictEqual(JSON.parse(JSON.stringify(told)), [{ id: 2, ok: true }], 'what the site missed is told later'); assert.strictEqual(g.sent.length, 2);
  g.failMail = 'Invalid email'; queue = [letter(3)]; told = []; g.go('work'); assert.strictEqual(told[0].ok, false); g.failMail = null;

  queue = Array.from({ length: 30 }, (_, i) => letter(10 + i));
  for (let i = 0; i < 12; i++) g.go('work');
  assert.strictEqual(g.sent.length, 9, 'ten tries a day (one failed), whatever the site says');
  g.clock('2026-12-28T08:00:00Z'); g.go('work'); assert.strictEqual(g.sent.length, 12, 'three a round, and a new day');

  const at = (iso) => { const n = g.sent.length; g.clock(iso); g.go('run'); return g.sent.length > n; };
  assert.deepStrictEqual(['2026-12-29T05:59:00Z', '2026-12-29T06:01:00Z', '2026-12-29T06:31:00Z', '2026-12-29T12:31:00Z', '2026-12-29T12:01:00Z', '2026-12-29T19:00:00Z'].map(at),
    [false, true, true, false, true, false], '8 to 21 in Israel, once an hour from 13');
  g.go('stop'); assert.strictEqual(g.triggers().length, 0);

  const other = account({ me: 'office@example.com', site });
  assert.throws(() => other.go('install'), /office@example.com/, 'another Google account is refused'); assert.strictEqual(other.triggers().length, 0);
  assert.strictEqual(other.sent.length, 0);
}

async function whole() {
  const { Pool } = require('pg');
  const { migrate } = require('../db/migrate');
  const { SCHEMA } = require('../db/setup');
  const name = `outbox_check_${Date.now().toString(36)}`;
  const admin = new Pool({ connectionString: url, max: 1 });
  await admin.query(`CREATE DATABASE ${name}`);
  const at = new URL(url); at.pathname = `/${name}`; process.env.DATABASE_URL = at.toString();
  const { pool } = require('../lib/db');
  const { sha } = require('../lib/outbox');
  let srv;
  try {
    await pool.query(SCHEMA); await migrate(pool, () => {});
    const express = require('express');
    const app = express(); app.use(express.json()); app.use(require('../routes/outbox'));
    srv = app.listen(0, '127.0.0.1'); await new Promise((r) => srv.once('listening', r));
    const base = `http://127.0.0.1:${srv.address().port}`;
    const q = async (sql, v) => (await pool.query(sql, v)).rows;
    const code = 'c'.repeat(64); const ok = 'cmsg_01ABCDEFGHIJKLMNOPQRSTUV';
    await q(`INSERT INTO mail_sender (mailbox, from_name, daily_cap, code_hash, code_until) VALUES ('me@example.com', 'אני', 2, $1, now() + interval '1 day')`, [sha(code)]);
    const add = (to, more = {}) => q(`INSERT INTO mail_outbox (to_email, subject, body, approved_by, kind, not_before) VALUES ($1, 'נושא', 'https://tripmaker.co.il', $2, $3, $4) RETURNING id`, [to, 'by' in more ? more.by : ok, more.kind || 'letter', more.later || null]);
    const post = async (what, key, body = {}) => { const r = await fetch(`${base}/api/outbox/${what}`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` }, body: JSON.stringify(body) }); return { status: r.status, ...(await r.json()) }; };
    const key = 'k'.repeat(64);

    for (const by of [null, '', 'yes', 'cmsg_x']) await assert.rejects(add('a@b.co', { by }), 'no approval, no letter');
    for (const to of ['a@b.co,c@d.co', 'a@b.co c@d.co', 'x', 'A <a@b.co>']) await assert.rejects(add(to), 'one plain address');
    await add('one@b.co'); await assert.rejects(add('ONE@b.co'), 'one letter to one address');

    assert.strictEqual((await post('next', key)).status, 401, 'nobody asks before pairing');
    assert.strictEqual((await post('pair', key, { code: 'd'.repeat(64) })).status, 401);
    assert.strictEqual((await post('pair', key, { code })).mailbox, 'me@example.com');
    assert.strictEqual((await post('pair', 'z'.repeat(64), { code })).status, 401, 'the code opens once');

    await add('two@b.co'); await add('three@b.co'); await add('later@b.co', { later: '2099-01-01' });
    const [a, b, c] = await Promise.all([post('next', key), post('next', key), post('next', key)]);
    const got = [a, b, c].filter((x) => x.mail).map((x) => x.mail.to).sort();
    assert.deepStrictEqual(got, ['one@b.co', 'two@b.co'], 'each letter once, and the day has its cap'); assert.ok([a, b, c].some((x) => x.full));
    const first = [a, b, c].find((x) => x.mail && x.mail.to === 'one@b.co').mail.id;
    assert.strictEqual((await post('report', key, { id: first, ok: true })).noted, true);
    assert.strictEqual((await post('report', key, { id: first, ok: false })).noted, false, 'what was sent stays sent');
    await add('stranger@b.co', { kind: 'test' });
    assert.strictEqual((await post('next', key)).mail.to, 'me@example.com', 'a test goes to ourselves, past the cap');
    await q('UPDATE mail_sender SET paused = true, daily_cap = 10');
    assert.strictEqual((await post('next', key)).paused, true, 'paused is paused');
    await q('UPDATE mail_sender SET paused = false');
    assert.strictEqual((await post('next', key)).mail.to, 'three@b.co'); assert.strictEqual((await post('next', key)).mail, undefined, 'later is later');
    const states = await q('SELECT status, count(*)::int AS n FROM mail_outbox GROUP BY 1 ORDER BY 1');
    assert.deepStrictEqual(states, [{ status: 'approved', n: 1 }, { status: 'sending', n: 3 }, { status: 'sent', n: 1 }], 'an unanswered letter waits for a person');
  } finally {
    if (srv) srv.close();
    await pool.end(); await admin.query(`DROP DATABASE ${name}`); await admin.end();
  }
}

(async () => {
  alone();
  if (real) await whole();
  console.log(`outbox: the script ${real ? 'and the queue behind it hold' : 'holds'} (once each, approved only, a few a day)`);
})().catch((err) => { console.error(`✗ outbox: ${err.stack}`); process.exit(1); });
