#!/usr/bin/env node
// Did the tap do what it said?
//
// The nightly walk (tools/qa/walk.js) judges how a screen looks. It opens the sheet, takes
// the picture and goes on, so a button that answers "נוסף" and adds nothing passes it every
// night. Those were the owner's own finds in December 2026: צפי's flight that said "אין
// שינויים לבצע" on אישור, reminders that never rang on time, a tap that did nothing. So here
// every scene is a promise the app makes in words, and what is checked is the outcome, where a
// person would look for it: after a reload, on the other person's phone, on the lock screen.
//
// It runs on this checkout, not on the live site: a real server on an empty Postgres, a real
// browser at iPhone size, no internet, and a script in place of the AI (model.js). So it is
// free, says the same thing every time, and can run before a change is live. What it cannot
// see: the real model's answers, Google, Vercel's queue, Safari. Those stay with the walk
// and tools/ai-eval.
//
//   cd tools/visual && npm ci && npx playwright install chromium
//   NODE_PATH=tools/visual/node_modules node tools/qa/promises/run.js --db postgres://u:p@localhost/x [--only chat] [--shots]
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const args = process.argv.slice(2);
const opt = (name, dflt) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : dflt; };
const ROOT = path.join(__dirname, '..', '..', '..');
const OUT = path.resolve(opt('out', 'promises-out'));
const DB = opt('db', process.env.DATABASE_URL);
const PORT = +opt('port', 3950);
const ONLY = opt('only', '').split(',').map((s) => s.trim()).filter(Boolean);
const LANES = +opt('lanes', 3);
const SHOTS = args.includes('--shots'); // keep the pictures a scene takes on its way (`look`), not only a broken one's
const WEBKIT = opt('engine', 'chromium') === 'webkit'; // Safari's engine, for a promise about Safari
const BASE = `http://localhost:${PORT}`;
if (!DB) { console.error('need --db or DATABASE_URL'); process.exit(2); }
let pw; try { pw = require('playwright'); } catch { pw = require('playwright-core'); }
const { Client } = require(path.join(ROOT, 'node_modules', 'pg'));
const jwt = require(path.join(ROOT, 'node_modules', 'jsonwebtoken'));
const webpush = require(path.join(ROOT, 'node_modules', 'web-push'));

fs.mkdirSync(path.join(OUT, 'shots'), { recursive: true });
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'promises-'));
const MODEL = path.join(TMP, 'model.json');
const PUSHES = path.join(TMP, 'pushes.log');
const MAILS = path.join(TMP, 'mails.log');
fs.writeFileSync(MODEL, '[]'); fs.writeFileSync(PUSHES, ''); fs.writeFileSync(MAILS, '');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---- the server under test ---------------------------------------------------------------
async function startServer() {
  const vapid = webpush.generateVAPIDKeys();
  const env = {
    ...process.env, DATABASE_URL: DB, PORT: String(PORT), NODE_ENV: 'development',
    OPENAI_API_KEY: 'scripted', QA_MODEL_FILE: MODEL, QA_PUSH_LOG: PUSHES,
    VAPID_PUBLIC_KEY: vapid.publicKey, VAPID_PRIVATE_KEY: vapid.privateKey, VAPID_SUBJECT: 'mailto:qa@example.test',
    RESEND_API_KEY: 'qa', MAIL_FROM: 'TRIP MAKER <noreply@example.test>', QA_MAIL_LOG: MAILS,
  };
  for (const k of ['JWT_SECRET', 'VERCEL', 'RENDER', 'POSTHOG_KEY', 'GOOGLE_MAPS_API_KEY', 'GOOGLE_PLACES_API_KEY', 'DB_BACKUP_KEY', 'IMPORT_FROM_DATABASE_URL']) delete env[k];
  const log = fs.createWriteStream(path.join(OUT, 'server.log'));
  const proc = spawn(process.execPath, ['-r', path.join(__dirname, 'model.js'), 'server.js'], { cwd: ROOT, env, stdio: ['ignore', 'pipe', 'pipe'] });
  proc.stdout.pipe(log); proc.stderr.pipe(log);
  for (let i = 0; i < 120; i++) {
    if (proc.exitCode !== null) throw new Error(`the server did not start — see ${OUT}/server.log`);
    // health answers before the schema is in; a suggested trip answers after the seed
    try { const r = await fetch(`${BASE}/api/trips/suggested`); if (r.ok && (await r.text()).length > 50) return proc; } catch { /* not yet */ }
    await sleep(500);
  }
  proc.kill(); throw new Error('the server did not answer in a minute');
}

// ---- people, trips, phones ---------------------------------------------------------------
let db;
async function person(name) {
  const email = `qa-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}@example.test`;
  const { rows: [u] } = await db.query('INSERT INTO users (name, email) VALUES ($1, $2) RETURNING id, name, email', [name, email]);
  // lib/auth.js signs with this secret when JWT_SECRET is unset, as it is here
  return { user: { ...u, is_admin: false }, token: jwt.sign({ id: u.id, name, is_admin: false }, 'tripmaker-dev-secret-change-me', { expiresIn: '1d' }) };
}
// the same person a month and a day later: the sign-in on this phone ran out
const expired = (who) => ({ user: who.user, token: jwt.sign({ id: who.user.id, name: who.user.name, is_admin: false, ...(who.user.is_guest ? { guest: true } : {}) }, 'tripmaker-dev-secret-change-me', { expiresIn: -10 }) });
async function api(who, pathname, { method = 'GET', body } = {}) {
  const r = await fetch(BASE + pathname, { method, headers: { 'content-type': 'application/json', 'x-ai-ok': '1', ...(who ? { authorization: `Bearer ${who.token}` } : { 'x-forwarded-for': address() }) }, body: body ? JSON.stringify(body) : undefined });
  const text = await r.text();
  if (!r.ok) throw new Error(`${method} ${pathname} → ${r.status} ${text.slice(0, 160)}`);
  return JSON.parse(text);
}
// the database busy with one row for a while: `const free = await hold('SELECT … FOR UPDATE')`
async function hold(sql, params) {
  const c = new Client({ connectionString: DB }); await c.connect();
  await c.query('BEGIN'); await c.query(sql, params);
  return async () => { await c.query('COMMIT'); await c.end(); };
}
const iso = (d) => d.toLocaleDateString('en-CA', { timeZone: 'Asia/Jerusalem' });
const plus = (n) => iso(new Date(Date.now() + n * 86400e3));
async function romeTrip(who, { draft = false, startIn = 30, plan_state } = {}) {
  const I = (day_number, time_label, title, category, lat, lon) => ({ day_number, time_label, title, category, area: 'רומא', lat, lon });
  return api(who, '/api/trips', {
    method: 'POST',
    body: {
      title: 'רומא בבדיקה', destination: 'רומא', country: 'איטליה', emoji: '🇮🇹', days: 4, draft, plan_state,
      start_date: plus(startIn), end_date: plus(startIn + 3),
      destinations: [{ name: 'רומא', country: 'איטליה', query: 'Rome, Italy', lat: 41.9028, lon: 12.4964 }],
      items: [
        I(1, '06:10', 'טיסה מתל אביב לרומא', 'נסיעה'), I(1, '12:00', 'קולוסיאום', 'היסטוריה', 41.8902, 12.4922), I(1, '15:00', 'הפורום הרומי', 'היסטוריה', 41.8925, 12.4853),
        I(2, '10:00', 'הוותיקן', 'תרבות', 41.9029, 12.4534), I(2, '19:00', 'ארוחת ערב בטרסטוורה', 'אוכל', 41.8896, 12.4697),
        I(3, '10:00', 'וילה בורגזה', 'טבע', 41.9142, 12.4923), I(4, '09:00', 'מזרקת טרווי', 'אטרקציה', 41.9009, 12.4833),
      ],
    },
  });
}

// Every scene comes from an address of its own, as real people do: the limits that count per
// address (ten new guests in a quarter of an hour) are not shared by the whole run.
let addresses = 0;
const address = () => { addresses += 1; return `10.20.${addresses >> 8}.${addresses & 255}`; };
let browser;
// a phone in someone's hand (who: null = nobody signed in)
// app: the site's page inside the iPhone app's own window (ios/TripMaker/WebScreen.swift)
const APP_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) TripMakerApp/1';
async function phone(who, S, { zone = 'Asia/Jerusalem', app = false } = {}) {
  S.address = S.address || address();
  const ctx = await browser.newContext({
    extraHTTPHeaders: { 'x-forwarded-for': S.address },
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
    locale: 'he-IL', timezoneId: zone, colorScheme: 'dark', serviceWorkers: 'block', ...(WEBKIT ? {} : { permissions: ['clipboard-read', 'clipboard-write'] }),
    userAgent: app ? APP_UA : 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
  });
  if (app) await ctx.addInitScript(() => { window.webkit = { messageHandlers: { tripmaker: { postMessage() {} } } }; });
  await ctx.addInitScript((a) => {
    try {
      localStorage.setItem('tm_analytics_optout', '1'); localStorage.setItem('tm_ai_ok', '1');
      if (a && !localStorage.getItem('tripmaker_token')) { localStorage.setItem('tripmaker_token', a.token); localStorage.setItem('tripmaker_user', JSON.stringify(a.user)); }
    } catch { /* about:blank */ }
    // each phone has a clipboard of its own: the scenes run side by side in one browser, and
    // the system's is one for all — a scene used to read back the link another had copied
    try {
      const c = navigator.clipboard; const write = c.writeText.bind(c); let mine = null;
      c.writeText = async (t) => { await write(t); mine = String(t); };
      c.readText = async () => mine || '';
    } catch { /* no clipboard here */ }
  }, who);
  await ctx.route((u) => u.hostname !== 'localhost', (r) => r.abort());
  const page = await ctx.newPage();
  page.setDefaultTimeout(9000);
  page.on('pageerror', (e) => { if (!/localStorage/.test(e.message)) S.noise.push(`page error: ${e.message.slice(0, 160)}`); });
  page.on('response', (r) => { if (r.status() >= 500 && r.url().startsWith(BASE)) S.noise.push(`${r.status()} ${r.request().method()} ${r.url().slice(BASE.length, BASE.length + 90)}`); });
  S.phones.push({ ctx, page });
  return page;
}

// ---- what a scene can do -----------------------------------------------------------------
const lines = [];
// what the scripted model says when asked something that contains `when`, `wait` ms later
function says(schema, when, answer, { wait = 0 } = {}) { lines.unshift({ schema, when, answer, wait }); fs.writeFileSync(MODEL, JSON.stringify(lines)); }
const RECS = { text: 'הנה.', cards: [], ops: [], actions: [] };
const TURN = { text: 'הנה.', stage: 'done', build_now: false, approve_pending: false, commit: false, trip_ready: false, suggestions: [], facts: [], pending_questions: [], areas: null, flights: null, cards: [], ops: [], actions: [] };
const OP = { action: 'add', id: null, day_number: null, time_label: null, title: null, note: null, place_query: null, category: null, area: null, cost: null, cost_currency: null };

class Broken extends Error {}
// the promise itself: `ok` or this sentence, in the words the owner would use
const must = (ok, happened) => { if (!ok) throw new Broken(happened); };

async function open(page, trip, hash = '') {
  await page.goto('about:blank');
  await page.goto(`${BASE}/trip/${trip.share_code}${hash}`);
  await page.locator('.cal-day-list, .dv-list, .tp-body').first().waitFor({ state: 'attached', timeout: 20_000 });
  await page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => {});
}
// the route as a person reads it on a fresh load: each day's rows, "HH:MM title"
async function route(page, trip) {
  await open(page, trip);
  const days = await page.locator('.cds-btn').count();
  const out = {};
  for (let d = 1; d <= Math.max(days, 1); d++) {
    if (days) { await page.locator(`.cds-btn[data-day="${d}"]`).click(); await sleep(450); }
    out[d] = await page.locator('.cal-day-list .cal-devt[data-item]:not(.tm-leaving)').evaluateAll((els) => els.map((e) => e.innerText.replace(/\s+/g, ' ').trim()));
  }
  return out;
}
const has = (rows, ...words) => (rows || []).some((r) => words.every((w) => r.includes(w)));
const onDay = async (page, d) => { await page.locator(`.cds-btn[data-day="${d}"]`).click(); await sleep(500); };
async function ask(page, text) {
  await page.locator('#chat-input').fill(text);
  await page.locator('.cp-send').click();
}

async function keep(p) {
  const S = { noise: [], phones: [] };
  const t0 = Date.now();
  const res = { name: p.name, said: p.said, ok: true };
  try {
    const look = (page, tag) => (SHOTS ? page.screenshot({ path: path.join(OUT, 'shots', `${p.name}-${tag}.png`) }) : null);
    await p.run({ S, look, api, person, romeTrip, phone: (who, o) => phone(who, S, o), open, route, has, onDay, expired, hold, ask, says, must, sleep, plus, RECS, TURN, OP, BASE, db, pushes: () => fs.readFileSync(PUSHES, 'utf8').trim().split('\n').filter(Boolean), mails: (to) => fs.readFileSync(MAILS, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)).filter((m) => m.to[0] === to) });
  } catch (e) {
    res.ok = false;
    // a step that could not be taken is a broken promise too: a person would be stuck there
    res.happened = e instanceof Broken ? e.message : `נתקע באמצע: ${String(e.message).split('\n').slice(0, 2).join(' ').replace(/\u001b\[\d+m/g, '').slice(0, 240)}`;
    for (const [i, { page }] of S.phones.entries()) {
      const file = `${p.name}${i ? `-${i + 1}` : ''}.png`;
      if (await page.screenshot({ path: path.join(OUT, 'shots', file) }).then(() => true, () => false)) (res.shots = res.shots || []).push(file);
    }
  }
  res.noise = [...new Set(S.noise)].slice(0, 6);
  res.seconds = Math.round((Date.now() - t0) / 100) / 10;
  await Promise.all(S.phones.map(({ ctx }) => ctx.close().catch(() => {})));
  console.log(`${res.ok ? '✓' : '✗'} ${p.name} (${res.seconds}s)${res.ok ? '' : ` — ${res.happened}`}${res.noise.length ? `\n    ${res.noise.join('\n    ')}` : ''}`);
  return res;
}

function report(results) {
  const broken = results.filter((r) => !r.ok);
  const out = [`# הבטחות · ${results.length - broken.length} מתוך ${results.length} קוימו`, ''];
  for (const r of broken) out.push(`## ✗ ${r.name}`, `- מה הובטח: ${r.said}`, `- מה קרה: ${r.happened}`, ...(r.shots || []).map((s) => `- תמונה: shots/${s}`), ...r.noise.map((n) => `- ${n}`), '');
  for (const r of results.filter((x) => x.ok)) out.push(`- ✓ ${r.name}: ${r.said}${r.noise.length ? ` (רעש: ${r.noise.join('; ')})` : ''}`);
  return `${out.join('\n')}\n`;
}

// the server, the database and the browser, for as long as `work` takes
async function boot(work) {
  const server = await startServer();
  try {
    db = new Client({ connectionString: DB }); await db.connect();
    // no globe here (software WebGL takes the machine from the scene): the walk watches it
    browser = WEBKIT ? await pw.webkit.launch() : await pw.chromium.launch({ executablePath: process.env.QA_CHROME || undefined, args: ['--no-sandbox', '--disable-gpu', '--disable-3d-apis'] });
    return await work({ api, person, phone, plus, OUT, ONLY, BASE });
  } finally {
    if (browser) await browser.close().catch(() => {});
    if (db) await db.end().catch(() => {});
    server.kill();
  }
}
module.exports = { boot };

if (require.main === module) {
  boot(async () => {
    const todo = [...require('./promises'), ...require('./together'), ...require('./own'), ...require('./wait')].filter((p) => !ONLY.length || ONLY.some((o) => p.name.startsWith(o)));
    const done = [];
    // the slow ones first, and never more phones at once than the machine can draw
    const queue = [...todo].sort((a, b) => (b.slow || 0) - (a.slow || 0));
    await Promise.all(Array.from({ length: LANES }, async () => { while (queue.length) done.push(await keep(queue.shift())); }));
    const results = todo.map((p) => done.find((r) => r.name === p.name));
    fs.writeFileSync(path.join(OUT, 'promises.json'), JSON.stringify(results, null, 2));
    fs.writeFileSync(path.join(OUT, 'promises.md'), report(results));
    const broken = results.filter((r) => !r.ok).length;
    console.log(`promises: ${results.length - broken}/${results.length} kept`);
    process.exitCode = broken ? 1 : 0;
  }).catch((e) => { console.error(e); process.exitCode = 2; });
}
