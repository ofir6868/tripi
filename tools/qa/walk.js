#!/usr/bin/env node
// The nightly walk: the live site, on an iPhone-sized screen, the way the owner uses it.
//
// Why: in two days (Dec 13–14 2026) the owner found ~60 problems by opening the app on
// his phone — a gear over the title, a flash of the planning page before the trip, a
// seam under the globe, English stop names, a photo of the wrong place. Each one was
// visible on the first look; none was caught by a test, because the tests ran on a
// desktop-sized window, offline, with the globe masked out. This walk looks the way he
// looks: tripmaker.co.il itself, 390×844 at 3×, touch, WebGL on, real photos, real
// tiles, as the owner of a real trip. What it finds goes to a reviewer (docs/ux-rules.md),
// not to a pixel diff: the question is "is this right", not "did this change".
//
// What it does, per run:
//   - a guest account (POST /api/auth/guest — what any visitor gets when they start a
//     trip) and, under it, a copy of a curated public trip (no AI call: the stops are
//     copied, not generated), so every owner screen has a real trip with real stops;
//   - every scene in a fresh context with video, plus timed frames right after the tap
//     or load (a flash, a jump or a late photo lives in the first two seconds);
//   - automatic checks on each screen (checks.js): overlap, mixed controls in one row,
//     English on a Hebrew page, sideways scroll, broken images, quota talk, errors;
//   - at the end, the trip it created is deleted — only that one, by the id it got.
// Google's quota stays the travellers': the guest is minted as a test (lib/test-traffic.js),
// and its token says so on every request, the browser's included.
// Analytics stays clean: the browser carries the site's own opt-out flag.
//
// Run:  npm ci (here, once) && npx playwright install --with-deps chromium webkit
//       node tools/qa/walk.js --out qa-out [--engine chromium|webkit] [--base https://tripmaker.co.il] [--only trip]
const fs = require('fs');
const localAssets = require('./local-assets');
const path = require('path');
const pw = require('playwright');
const { runChecks } = require('./checks');
const { screens, makeTrips } = require('./screens');

const args = process.argv.slice(2);
const opt = (name, dflt) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : dflt; };
const BASE = opt('base', 'https://tripmaker.co.il').replace(/\/$/, '');
const OUT = path.resolve(opt('out', 'qa-out'));
const ENGINE = opt('engine', 'chromium');
const ONLY = opt('only', '');
const SOURCE_TRIP = opt('source', '731502'); // רומא בארבעה ימים, a curated public trip
const VISITOR_TRIP = opt('visitor', '590346'); // טוקיו, someone else's trip

const IPHONE_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
// the site's page inside the iPhone app's own window (ios/TripMaker/WebScreen.swift)
const APP_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) TripMakerApp/1';
const PHONE = {
  viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: ENGINE === 'chromium', hasTouch: true,
  userAgent: IPHONE_UA, locale: 'he-IL', timezoneId: 'Asia/Jerusalem', colorScheme: 'dark',
};
const LAUNCH = ENGINE === 'chromium'
  ? { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] }
  : {};

fs.mkdirSync(path.join(OUT, 'shots'), { recursive: true });
fs.mkdirSync(path.join(OUT, 'video'), { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const slug = (s) => s.replace(/[^a-z0-9-]+/gi, '-');

// ---- the account and the trip ----------------------------------------------------------
async function api(pathname, { method = 'GET', token, body } = {}) {
  const r = await fetch(BASE + pathname, {
    method,
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}), 'user-agent': 'tripmaker-qa-walk', 'x-tripmaker-test': '1' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await r.text();
  let json = null; try { json = JSON.parse(text); } catch { /* not json */ }
  if (!r.ok) throw new Error(`${method} ${pathname} → ${r.status} ${text.slice(0, 200)}`);
  // every trip the walk makes is remembered until its own DELETE, so a stopped job still
  // removes it (the signal handler below)
  if (method === 'POST' && pathname === '/api/trips' && json && json.id) LIVE.set(json.id, token);
  if (method === 'DELETE') { const m = pathname.match(/^\/api\/trips\/(\d+)$/); if (m) LIVE.delete(Number(m[1])); }
  return json;
}

// A job that hits its time limit gets SIGINT, then SIGTERM a few seconds later: delete the
// trips still alive first, so a stopped walk never leaves a test trip on the site (Dec 20:
// a timed-out chromium walk left one behind).
const LIVE = new Map();
let stopping = false;
for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, async () => {
    if (stopping) return; stopping = true;
    console.error(`${sig}: deleting ${LIVE.size} test trip(s) before stopping`);
    await Promise.all([...LIVE].map(([id, token]) => api(`/api/trips/${id}`, { method: 'DELETE', token }).catch((e) => console.error('delete failed:', e.message))));
    process.exit(130);
  });
}

let OWN = null; // the walk's own trip, for a step that changes it (rainDay)
async function makeOwnerTrip() {
  const guest = await api('/api/auth/guest', { method: 'POST' });
  const src = await api(`/api/trips/code/${SOURCE_TRIP}`);
  const t = src.trip;
  // a month out from today, the trip's own length: the "before the trip" state most
  // owners see, with a countdown and dates that read naturally
  const start = new Date(Date.now() + 30 * 86400e3);
  const end = new Date(start.getTime() + (Math.max(t.days || 1, 1) - 1) * 86400e3);
  const iso = (d) => d.toISOString().slice(0, 10);
  const created = await api('/api/trips', {
    method: 'POST', token: guest.token,
    body: {
      title: t.title, destination: t.destination, country: t.country, description: t.description,
      cover_image: t.cover_image, emoji: t.emoji, destinations: t.destinations, days: t.days,
      start_date: iso(start), end_date: iso(end), draft: true,
      items: [
        // a flight in, the way צפי writes one (a takeoff row, then its landing): the leg
        // sheet and the one-line route row have something to show on every walk
        ...((src.items || []).some((it) => it.category === 'נסיעה' && /טיסה/.test(it.title || '')) ? [] : [
          { day_number: 1, time_label: '06:10', title: `טיסה מתל אביב ל${t.destination || 'יעד'}`, category: 'נסיעה' },
          { day_number: 1, time_label: '09:20', title: `נחיתה ב${t.destination || 'יעד'}`, category: 'נסיעה' },
        ]),
        ...(src.items || []).map((it) => ({
          day_number: it.day_number, time_label: it.time_label, title: it.title, note: it.note,
          place_query: it.place_query, category: it.category, area: it.area, lat: it.lat, lon: it.lon,
          google_place_id: it.google_place_id, osm_type: it.osm_type, osm_id: it.osm_id,
        })),
      ],
    },
  });
  return { token: guest.token, user: guest.user, trip: created };
}

// They say no to the AI and still leave with a trip (public/js/plan-chat.js Q.ready). The
// guest is a test's and deletes itself with the trip.
const notNow = (name, country, cc, want) => async (page, shot) => {
  const { MODEL_ROUTES } = require('../../lib/model-routes');
  const model = [];
  page.on('request', (r) => { const p = new URL(r.url()).pathname; if (r.method() === 'POST' && MODEL_ROUTES.test(p)) model.push(p); });
  await page.route('**/api/auth/guest', (r) => r.continue({ headers: { ...r.request().headers(), 'x-tripmaker-test': '1' } }));
  await page.waitForFunction(() => window.PlanWizard);
  await page.evaluate((d) => PlanWizard.add(d), { name, country, cc });
  await page.locator('.pc-w #ai-full').waitFor({ timeout: 15000 });
  await sleep(1500);
  await page.locator('#ai-full').click();
  await page.locator('#ai-ask').waitFor({ timeout: 6000 }); await sleep(500); await shot('ask');
  await page.locator('#ai-ask .ask-no').click();
  await sleep(3500); await shot('offer', { check: true });
  const go = page.locator(`.pc-ready-go[data-do="${want}"]`);
  if (!(await go.count())) throw new Error(`after "לא עכשיו" for ${name} there is no way to a trip`);
  let token = null;
  try {
    await go.click();
    await page.waitForURL(/\/trip\/\d{6}/, { timeout: 20000 });
    token = await page.evaluate(() => localStorage.getItem('tripmaker_token'));
    await page.locator('.day-add-row').first().waitFor({ timeout: 20000 });
    await sleep(5000); await shot('trip', { check: true });
    const { items } = await api(`/api/trips/code/${new URL(page.url()).pathname.split('/')[2]}`, { token });
    console.log(`not now, ${name}: ${items.length} stops, asked of the model: ${model.length}`);
    if (want === 'route' ? items.length < 8 : items.length) throw new Error(`${items.length} stops in the trip that opened`);
    if (await page.locator('.ask-backdrop:visible').count()) throw new Error('the trip asks about the AI again');
    if (model.length) throw new Error(`the page asked the model: ${model.join(', ')}`);
  } finally {
    if (token) await api('/api/me/delete', { method: 'POST', token, body: { confirm: true } });
  }
};

// ---- the scenes ------------------------------------------------------------------------
// Each scene: where to go, as whom, and what to do. `frames` are viewport shots taken at
// those milliseconds after the page starts loading — the moments a flash or a jump shows.
const S = (name, p, extra = {}) => ({ name, path: p, ...extra });
// ---- the promises the App Store checks, on the live site (2026-12-23) ----
// In the iPhone app nothing goes to the AI before a yes. Asked of the real server, with no
// test mark: its own screens and the site's page in its window are refused, and the first AI
// tap there opens the question. (On the website nobody is asked, Dec 28 2026: `webBuilds`.)
async function aiQuestion(page, shot) {
  const bare = () => page.evaluate(() => fetch('/api/ai/plan-chat-read', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ message: 'שלום' }) }).then((r) => r.status));
  const as = (agent) => fetch(`${BASE}/api/ai/plan-chat-read`, { method: 'POST', headers: { 'content-type': 'application/json', 'user-agent': agent }, body: JSON.stringify({ message: 'שלום' }) }).then((r) => r.status);
  const web = await as(IPHONE_UA);
  console.log(`a stranger's words, unasked: the website answered ${web}`);
  if (web !== 200) throw new Error(`the website's AI answered a visitor ${web}`);
  const said = [await bare(), await as('TripMakerApp/1')];
  if (said.some((s) => s !== 428)) throw new Error(`the app's AI requests without a yes answered ${said.join(' and ')}, not 428`);
  await page.waitForFunction(() => window.PlanWizard);
  await page.evaluate(() => PlanWizard.add({ name: 'נאפולי', country: 'איטליה', cc: 'it' }));
  await page.locator('.pc-w #ai-full').waitFor({ timeout: 15000 }); await sleep(1500);
  await page.locator('#ai-full').click();
  await page.locator('#ai-ask').waitFor({ timeout: 6000 }); await sleep(500); await shot('question', { check: true });
  await page.locator('#ai-ask .ask-no').click();
  await page.locator('.pc-ready-go').waitFor({ timeout: 8000 });
}
// A guest made for this scene alone deletes themselves from the settings: the trip is gone,
// the key opens nothing, and this browser remembers nobody.
async function leaveForGood(page, shot) {
  const g = await api('/api/auth/guest', { method: 'POST' });
  const t = await api('/api/trips', { method: 'POST', token: g.token, body: { title: 'טיול למחיקה', destination: 'רומא', country: 'איטליה', destinations: [{ name: 'רומא', country: 'איטליה', lat: 41.9, lon: 12.49 }], days: 2, draft: true, items: [] } });
  await page.evaluate((a) => { localStorage.setItem('tripmaker_token', a.token); localStorage.setItem('tripmaker_user', JSON.stringify(a.user)); }, g);
  await page.goto(BASE + '/my'); await sleep(2500);
  await page.locator('#nav-menu-btn').click(); await page.locator('#nav-settings').click(); await sleep(900); await shot('settings', { check: true });
  await page.locator('#settings-delete').click(); await page.locator('#delete-account').waitFor({ timeout: 8000 }); await sleep(400); await shot('confirm', { check: true });
  await page.locator('#delete-account .auth-submit').click();
  await page.waitForURL((u) => u.pathname === '/', { timeout: 15000 }); await sleep(1500); await shot('after');
  if (await page.evaluate(() => localStorage.getItem('tripmaker_token'))) throw new Error('the browser still holds the deleted guest');
  const me = await fetch(BASE + '/api/me', { headers: { authorization: `Bearer ${g.token}` } });
  const trip = await fetch(`${BASE}/api/trips/code/${t.share_code}`, { headers: { 'x-tripmaker-test': '1' } });
  if (me.status !== 401 || trip.status !== 404) throw new Error(`after deleting: /api/me ${me.status}, the trip ${trip.status}`);
  LIVE.delete(t.id);
}
// The real model and the real map, asked which names are places (lib/real-place.js): in one
// refused trip, so nothing is made. Small and oddly written real places must not be refused.
async function realPlaces(page, shot) {
  const g = await api('/api/auth/guest', { method: 'POST' });
  try {
    const ask = async (names) => {
      const r = await fetch(BASE + '/api/trips', { method: 'POST', headers: { 'content-type': 'application/json', 'x-tripmaker-test': '1', authorization: `Bearer ${g.token}` },
        body: JSON.stringify({ title: 'בדיקת יעדים', days: 2, draft: true, items: [], destinations: names.map((name) => ({ name, country: null })) }) });
      const b = await r.json();
      console.log(`places: ${r.status}, refused: ${(b.unreal || []).join(', ')}`);
      return { status: r.status, unreal: (b.unreal || []).sort().join() };
    };
    for (const [fake, real] of [
      [['גיא כרמי', 'הוגוורטס'], ['נאפליו', 'צ׳ינקווה טרה', 'הכפרים של טוסקנה', 'סן חוסה', 'ברצלונהה', 'הרי הטטרה', 'טרק האנפורנה', 'מרכז נורבגיה']],
      [['דני כהן', 'וואקנדה'], ['אלברובלו', 'גיאורגיה', 'קו ליפה', 'יערות הגשם של בורנאו', 'סלצבורג והאגמים', 'חבל אלזס', 'Hallstatt', 'קאמינו דה סנטיאגו']],
    ]) {
      const r = await ask([...fake, ...real]);
      if (r.status !== 422 || r.unreal !== [...fake].sort().join()) throw new Error(`refused ${r.unreal || 'nothing'} (${r.status}), expected ${fake.join()}`);
    }
    await page.waitForFunction(() => window.PlanWizard); await sleep(800);
    await page.locator('#f-dest-search').fill('אני רוצה לעשות טיול לגיא כרמי מתכנן שבוע וחצי עד 13 ימים');
    await page.keyboard.press('Enter');
    await page.locator('.pc-b', { hasText: 'לא מצאתי מקום בשם' }).waitFor({ timeout: 15000 });
    await sleep(1200); await shot('said');
  } finally {
    await api('/api/me/delete', { method: 'POST', token: g.token, body: { confirm: true } });
  }
}
// The planning chat opened four times in the same instant (two tabs, a co-planner, a reload)
// is one opening: until 2026-12-27 one of them could answer "שגיאת שרת" (lib/trip-lock.js).
// And saves of different kinds beside each other all land.
async function chatOpenedTwice(page, shot) {
  const intake = Array.from({ length: 10 }, (_, i) => ({ role: i % 2 ? 'user' : 'ai', text: `שורה ${i + 1}` }));
  for (const plan_state of [{}, { autobuild: true, intake }]) {
    const t = await api('/api/trips', { method: 'POST', token: OWN.token, body: { title: 'פתיחה כפולה', destination: 'רומא', country: 'איטליה', destinations: [{ name: 'רומא', country: 'איטליה', lat: 41.9, lon: 12.49 }], days: 4, draft: true, items: [], plan_state } });
    const at = `/api/trips/code/${t.share_code}`;
    try {
      const four = await Promise.all([1, 2, 3, 4].map(() => api(`${at}/plan`, { token: OWN.token })));
      const kept = (await api(`${at}/plan`, { token: OWN.token })).messages.length;
      const want = plan_state.autobuild ? 11 : 1;
      if (kept !== want || four.some((r) => r.messages.length !== want)) throw new Error(`the chat holds ${kept} messages and answered ${four.map((r) => r.messages.length).join(' ')}, not ${want}`);
      if (plan_state.autobuild) continue; // its page would start a build
      const put = (method, p, body) => api(at + p, { method, token: OWN.token, body });
      await Promise.all([put('PUT', '/length', { days: 5 }), put('PUT', '/budget', { total: 3000, currency: 'ILS', travelers: 2 }), put('POST', '/plan/flights', { skip: true }),
        put('POST', '/recs/apply', { ops: [{ action: 'add', day_number: 2, time_label: '11:00', title: 'קולוסיאום', category: 'היסטוריה' }], actions: [] })]);
      const now = await api(at, { token: OWN.token });
      if (now.trip.days !== 5 || !now.items.some((i) => i.title === 'קולוסיאום')) throw new Error(`after four saves at once: ${now.trip.days} days, ${now.items.length} stops`);
      await page.evaluate((a) => { localStorage.setItem('tripmaker_token', a.token); localStorage.setItem('tripmaker_user', JSON.stringify(a.user)); }, OWN);
      await page.goto(`${BASE}/trip/${t.share_code}#plan`);
      await page.getByText('היי, זה צפי').first().waitFor({ timeout: 20000 }); await sleep(800); await shot('chat');
      const hellos = await page.getByText('היי, זה צפי').count();
      if (hellos !== 1) throw new Error(`צפי says hello ${hellos} times`);
    } finally { await api(`/api/trips/${t.id}`, { method: 'DELETE', token: OWN.token }); }
  }
}
// Safari emptied the site's storage (a week without a visit): the guest is recognized by the
// server's cookie (lib/way-back.js), sees the trip and can edit it, and on another device its
// link shows the whole route. The guest is made here, marked as a test, and deletes itself.
// The pictures: what a returning guest sees, a moment after the page starts and once it stands.
async function longAway(page, shot) {
  const g = await page.evaluate(() => fetch('/api/auth/guest', { method: 'POST', headers: { 'x-tripmaker-test': '1' } }).then((r) => r.json()));
  const t = await api('/api/trips', { method: 'POST', token: g.token, body: { title: 'טיול שחיכה', destination: 'רומא', country: 'איטליה', destinations: [{ name: 'רומא', country: 'איטליה', lat: 41.9, lon: 12.49 }], days: 2, draft: true, start_date: new Date(Date.now() + 120 * 86400e3).toISOString().slice(0, 10), items: [{ day_number: 1, time_label: '10:00', title: 'קולוסיאום', category: 'היסטוריה', lat: 41.8902, lon: 12.4922 }] } });
  const empty = () => page.evaluate(async () => { localStorage.clear(); sessionStorage.clear(); for (const k of await caches.keys()) await caches.delete(k); });
  try {
    const key = (await page.context().cookies(BASE + '/api/me')).find((c) => c.name === 'tm_key');
    if (!key || !key.httpOnly || !key.secure || key.expires - Date.now() / 1000 < 360 * 86400) throw new Error(`the server's cookie is not there for a year: ${key ? `${key.httpOnly} ${key.secure} ${Math.round((key.expires - Date.now() / 1000) / 86400)}d` : 'none'}`);
    await empty();
    await page.goto(BASE + '/my', { waitUntil: 'commit' }); await sleep(350); await shot('first-moment');
    await page.locator('#my-wrap a[href*="/trip/"]').first().waitFor({ timeout: 12000 }); await sleep(600); await shot('my', { check: true });
    if (!(await page.locator('#my-wrap').innerText()).includes('טיול שחיכה')) throw new Error('the returning guest does not see the trip');
    await empty();
    await page.goto(`${BASE}/trip/${t.share_code}`); await page.locator('.day-add-stop').first().waitFor({ state: 'attached', timeout: 20000 }); await sleep(1500); await shot('trip', { check: true });
    await empty();
    await page.goto(BASE + '/'); await page.locator('#home-trips a[href*="/trip/"]').first().waitFor({ timeout: 12000 }); await sleep(600); await shot('home');
    const other = await page.context().browser().newContext(PHONE);
    try {
      const p2 = await other.newPage(); await p2.addInitScript(() => localStorage.setItem('tm_analytics_optout', '1'));
      await p2.goto(`${BASE}/trip/${t.share_code}`); await p2.getByText('קולוסיאום').first().waitFor({ timeout: 20000 });
      if (await p2.locator('.day-add-stop').count()) throw new Error('a stranger with the link can edit the guest\'s trip');
    } finally { await other.close(); }
  } finally {
    await api('/api/me/delete', { method: 'POST', token: g.token, body: { confirm: true } }); LIVE.delete(t.id);
  }
  // deleted: the cookie opens nothing any more, and goes
  await empty(); await page.goto(BASE + '/my'); await sleep(2500);
  if (await page.evaluate(() => localStorage.getItem('tripmaker_token')) || (await page.context().cookies(BASE + '/api/me')).some((c) => c.name === 'tm_key')) throw new Error('the browser still knows a guest who was deleted');
}
// The maker sends the trip to themselves (lib/own-link.js) and opens it on another phone:
// theirs to edit, and the first one shows it. The friends' link still only reads, and the key is
// nowhere but in the message. No message is sent: the scene reads the address WhatsApp would get.
async function ownLink(page, shot) {
  const g = await api('/api/auth/guest', { method: 'POST' });
  const I = (day_number, time_label, title, lat, lon) => ({ day_number, time_label, title, category: 'היסטוריה', lat, lon });
  const t = await api('/api/trips', { method: 'POST', token: g.token, body: { title: 'רומא בשניים', destination: 'רומא', country: 'איטליה', emoji: '🇮🇹', destinations: [{ name: 'רומא', country: 'איטליה', lat: 41.9, lon: 12.49 }], days: 2, draft: true, plan_state: { stage: 'done', opened: true }, items: [I(1, '10:00', 'קולוסיאום', 41.8902, 12.4922), I(2, '10:00', 'הפנתאון', 41.8986, 12.4769)] } });
  const phones = []; let two = null;
  const phone = async () => {
    const ctx = await page.context().browser().newContext({ ...PHONE, extraHTTPHeaders: { 'x-tripmaker-test': '1' } }); phones.push(ctx);
    const p = await ctx.newPage(); await p.addInitScript(() => localStorage.setItem('tm_analytics_optout', '1'));
    return p;
  };
  const ready = (p) => p.locator('.cal-day-list, .dv-list').first().waitFor({ state: 'attached', timeout: 25000 });
  const editable = (p) => p.locator('.day-add-stop').first().waitFor({ state: 'attached', timeout: 5000 }).then(() => true, () => false);
  try {
    await page.addInitScript(() => { window.sentTo = []; window.open = (u) => { window.sentTo.push(String(u)); return null; }; });
    await page.goto(BASE + '/my');
    await page.evaluate(([a, c]) => { localStorage.setItem('tripmaker_token', a.token); localStorage.setItem('tripmaker_user', JSON.stringify(a.user)); sessionStorage.setItem('tm_land_route', c); }, [g, t.share_code]);
    await page.goto(`${BASE}/trip/${t.share_code}`);
    await page.locator('.share-ask.in').waitFor({ timeout: 30000 }); await sleep(1500); await shot('sheet', { check: true });
    await page.locator('.sa-send').click();
    await page.waitForFunction(() => window.sentTo.length, null, { timeout: 8000 });
    const link = (decodeURIComponent((await page.evaluate(() => window.sentTo[0])).split('text=')[1]).match(/https?:\/\/\S+/) || [''])[0];
    const key = link.split('#mine=')[1] || '';
    if (key.length !== 43) throw new Error('the message carries no link of the maker\'s own');

    two = await phone(); const out = [];
    two.on('request', (r) => { if ([r.url(), r.headers().referer || ''].some((u) => u.includes(key))) out.push(new URL(r.url()).pathname); });
    await two.goto(link, { waitUntil: 'commit' }); await ready(two);
    if (!(await editable(two))) throw new Error('the maker\'s own link opens a trip they cannot edit');
    if (two.url().includes('mine') || out.length) throw new Error(`the key is still in the address, or left in one: ${out.join(' ')}`);
    await sleep(3000); await shot('second-phone', { on: two });
    const kept = await two.evaluate(async (k) => {
      const names = []; for (const n of await caches.keys()) for (const r of await (await caches.open(n)).keys()) names.push(r.url);
      return { cache: names.some((u) => u.includes(k)), store: [localStorage, sessionStorage].some((s) => Object.keys(s).some((n) => String(s.getItem(n)).includes(k))), timing: performance.getEntries().some((e) => e.name.includes(k)) };
    }, key);
    console.log(`own link: what this browser still holds of the key: ${JSON.stringify(kept)}`);
    if (kept.cache || kept.store || kept.timing) throw new Error('the key stayed in the browser');
    await two.locator('.cds-btn[data-day="2"]').click(); await sleep(700);
    await two.locator('.cal-devt[data-item]', { hasText: 'הפנתאון' }).first().click();
    await two.locator('.sm-edit').click(); await two.locator('.se-save').waitFor();
    await two.locator('#se-title').fill('הפנתאון בזריחה'); await two.locator('.se-save').click(); await sleep(2000);
    await page.goto('about:blank'); await page.goto(`${BASE}/trip/${t.share_code}`); await ready(page);
    await page.locator('.cds-btn[data-day="2"]').click();
    await page.locator('.cal-devt[data-item]', { hasText: 'הפנתאון בזריחה' }).first().waitFor({ timeout: 10000 }); await sleep(1200); await shot('first-phone');

    const friend = await phone();
    await friend.goto(`${BASE}/trip/${t.share_code}?utm_source=trip_share`); await ready(friend);
    if (await editable(friend)) throw new Error('the friends\' link can edit');
  } finally {
    const token = two && await two.evaluate(() => localStorage.getItem('tripmaker_token')).catch(() => null);
    if (token) await api('/api/me/delete', { method: 'POST', token, body: { confirm: true } }).catch((e) => console.error('the second phone\'s guest was not deleted:', e.message));
    await api('/api/me/delete', { method: 'POST', token: g.token, body: { confirm: true } }); LIVE.delete(t.id);
    await Promise.all(phones.map((c) => c.close()));
  }
  const after = await fetch(`${BASE}/api/trips/code/${t.share_code}`, { headers: { 'x-tripmaker-test': '1' } });
  if (after.status !== 404) throw new Error(`the test trip is still there (${after.status})`);
}
// A stranger presses "לבנות את הטיול" and presses it again a second later,
// as a visitor from Instagram did on 2026-12-27: one guest, one trip, theirs, and the build
// starts. The guest is minted as a test and deleted with its trip. Asked for by name the build
// is a real one; in the nightly walk it is stopped at the door, where nothing is spent.
async function pressedTwice(page, shot) {
  const sent = []; const made = [];
  page.on('request', (r) => { if (r.method() === 'POST') sent.push(new URL(r.url()).pathname); });
  page.on('response', async (r) => { if (r.request().method() === 'POST' && new URL(r.url()).pathname === '/api/trips' && r.ok()) { const t = await r.json().catch(() => null); if (t) made.push(t); } });
  const count = (p) => sent.filter((x) => x === p).length;
  await page.route('**/api/auth/guest', (r) => r.continue({ headers: { ...r.request().headers(), 'x-tripmaker-test': '1' } }));
  if (!ONLY) await page.route('**/plan/build', (r) => r.abort());
  await page.waitForFunction(() => window.PlanWizard);
  await page.evaluate(() => { PlanWizard.add({ name: 'נאפליו', country: 'יוון', cc: 'gr', lat: 37.5673, lon: 22.8016 }); PlanWizard.setDays(2); });
  // one who said "לא עכשיו" here while the website still asked: it holds them back no more
  const held = await page.evaluate(() => localStorage.getItem('tm_ai_no'));
  if (held) throw new Error('an old "not now" is still kept on this browser');
  await page.locator('.pc-w #ai-full').waitFor({ timeout: 15000 }); await sleep(1500);
  await shot('before', { check: true });
  let token = null;
  try {
    // three quick presses: at once, a tenth of a second later, a second later
    await page.evaluate(async () => {
      const b = document.getElementById('ai-full');
      b.click(); await new Promise((r) => setTimeout(r, 110)); b.click();
      window.__boot = getComputedStyle(document.getElementById('build-boot')).display;
    }).then(() => page.evaluate(() => window.__boot)).then((d) => { if (d === 'none') throw new Error('a tenth of a second after the press nothing shows'); });
    if (await page.locator('#ai-ask').count()) throw new Error('the website asked about the AI');
    await shot('pressed');
    await page.evaluate(() => new Promise((r) => setTimeout(r, 700)).then(() => document.getElementById('ai-full')?.click())).catch(() => { /* already on the trip page */ });
    await page.waitForURL(/\/trip\//, { timeout: 20000 });
    const me = await page.evaluate(() => ({ token: localStorage.getItem('tripmaker_token'), id: JSON.parse(localStorage.getItem('tripmaker_user')).id }));
    token = me.token;
    for (const t of made) LIVE.set(t.id, token);
    for (let i = 0; i < 40 && !sent.some((x) => x.endsWith('/plan/build')); i++) await sleep(250);
    await sleep(1500); await shot('building');
    if (count('/api/auth/guest') !== 1 || count('/api/trips') !== 1) throw new Error(`the presses made ${count('/api/auth/guest')} guests and ${count('/api/trips')} trips`);
    if (!sent.some((x) => x.endsWith('/plan/build'))) throw new Error('the trip opened and its build never started');
    const code = new URL(page.url()).pathname.split('/')[2];
    const at = `/api/trips/code/${code}`;
    let stops = 0;
    if (ONLY) {
      for (let i = 0; i < 30 && !stops; i++) { await sleep(3000); stops = (await api(at, { token })).items.length; }
      if (!stops) throw new Error('a minute and a half later the trip is still empty');
      await shot('built');
    }
    const mine = (await api('/api/trips/mine', { token }).catch(() => null));
    console.log(`one press: ${count('/api/auth/guest')} guest, ${count('/api/trips')} trip, build asked ${sent.filter((x) => x.endsWith('/plan/build')).length}×, ${stops} stops${Array.isArray(mine) ? `, ${mine.length} in their list` : ''}`);
  } finally {
    token = token || await page.evaluate(() => localStorage.getItem('tripmaker_token')).catch(() => null);
    if (token) { await api('/api/me/delete', { method: 'POST', token, body: { confirm: true } }); for (const t of made) LIVE.delete(t.id); }
    for (const t of made) { const r = await fetch(`${BASE}/api/trips/code/${t.share_code}`, { headers: { 'x-tripmaker-test': '1' } }); console.log(`the test trip after deleting: ${r.status}`); if (r.status !== 404) throw new Error(`the test trip is still there (${r.status})`); }
  }
}
// The password is changed in the settings of one phone while the same person is signed in on
// another: this one stays in, the other is out, its cookie included. The account is made for
// this scene, marked as a test, and deleted with the same request a person makes. Every
// server instance knows within half a minute (lib/auth.js), so the other one is asked until then.
// Only when named: every night the same thing is checked off the site (promises, change-password).
async function passwordChanged(page, shot) {
  const email = `qa-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}@example.test`;
  const [before, after] = [0, 1].map(() => `qa-${require('crypto').randomBytes(9).toString('base64url')}`);
  const signIn = (password) => api('/api/auth/login', { method: 'POST', body: { email, password } });
  await api('/api/auth/register', { method: 'POST', body: { name: 'בדיקת סיסמה', email, password: before } });
  const other = await page.context().browser().newContext(PHONE);
  try {
    await other.addInitScript(() => localStorage.setItem('tm_analytics_optout', '1'));
    const p2 = await other.newPage(); await p2.goto(BASE + '/');
    // each phone signs in for itself, so each has a key and a cookie of its own
    for (const p of [page, p2]) {
      await p.evaluate(async (b) => {
        const d = await (await fetch('/api/auth/login', { method: 'POST', headers: { 'content-type': 'application/json', 'x-tripmaker-test': '1' }, body: JSON.stringify(b) })).json();
        localStorage.setItem('tripmaker_token', d.token); localStorage.setItem('tripmaker_user', JSON.stringify(d.user));
      }, { email, password: before });
    }
    const status = (p) => p.evaluate(() => fetch('/api/me', { headers: { authorization: `Bearer ${localStorage.getItem('tripmaker_token')}`, 'x-tripmaker-test': '1' } }).then((r) => r.status));
    const was = [await status(page), await status(p2)];
    if (was.some((s) => s !== 200)) throw new Error(`before the change the two phones answered ${was.join(' and ')}`);
    await page.goto(BASE + '/my'); await sleep(2500);
    await page.locator('#nav-menu-btn').click(); await page.locator('#nav-settings').click(); await sleep(900);
    await page.locator('#settings-current').fill(before); await page.locator('#settings-new').fill(after); await page.locator('#settings-new2').fill(after);
    await page.locator('#settings-pass-submit').click();
    await page.locator('#settings-pass-success', { hasText: 'במכשירים אחרים' }).waitFor({ timeout: 15000 });
    await page.locator('#settings-pass-success').scrollIntoViewIfNeeded(); await shot('changed', { check: true });
    const t0 = Date.now(); let out = 0;
    while ((out = await status(p2)) !== 401 && Date.now() - t0 < 45000) await sleep(2000);
    const secs = Math.round((Date.now() - t0) / 1000);
    const back = await p2.evaluate(() => fetch('/api/auth/back', { method: 'POST' }).then((r) => r.status));
    await page.goto(BASE + '/my'); await sleep(2500); await shot('still-in');
    const mine = await status(page);
    console.log(`password changed: this phone ${mine}; the other ${out} after ${secs}s, its cookie ${back}`);
    if (mine !== 200) throw new Error(`the phone it was changed on answered ${mine}`);
    if (out !== 401 || back !== 401) throw new Error(`the other phone still gets in: ${out}, by its cookie ${back}`);
  } finally {
    await other.close();
    const [who, password] = await signIn(after).then((d) => [d, after], async () => [await signIn(before), before]);
    await api('/api/me/delete', { method: 'POST', token: who.token, body: { confirm: true, password } });
    const gone = await signIn(password).then(() => false, () => true);
    console.log(`the test account: ${gone ? 'deleted' : 'STILL THERE'}`);
    if (!gone) throw new Error('the test account is still there');
  }
}
// the report button on a published trip, up to the question itself (nothing is sent)
async function reportQuestion(page, shot) {
  const b = page.locator('.te-report'); await b.waitFor({ timeout: 10000 });
  await b.scrollIntoViewIfNeeded(); await b.click(); await page.locator('#report-trip').waitFor({ timeout: 4000 });
  await sleep(400); await shot('reasons', { check: true });
  await page.locator('#report-trip .ask-no').click();
}

function scenes(own) {
  const T = `/trip/${own.trip.share_code}`;
  return [
    // one picture per screen, the ones the taste test is answered from (docs/ux-rules.md)
    S('screens', '/my', { owner: true, steps: [everyScreen] }),
    S('home', '/', { frames: [300, 900, 2000], full: true }),
    S('asks-ai', '/plan', { fresh: true, app: true, steps: [aiQuestion] }),
    S('asks-leave', '/', { fresh: true, steps: [leaveForGood] }),
    S('long-away', '/', { fresh: true, steps: [longAway] }),
    S('own-link', '/', { fresh: true, steps: [ownLink] }),
    S('password-change', '/', { fresh: true, named: true, steps: [passwordChanged] }),
    S('real-places', '/plan', { fresh: true, steps: [realPlaces] }),
    S('chat-open-twice', '/', { steps: [chatOpenedTwice] }),
    S('asks-report', `/trip/${SOURCE_TRIP}`, { fresh: true, steps: [reportQuestion] }),
    // /plan glides down to Tzafi's question ~1.8s after the globe shows: on purpose (Ofir, Dec 14)
    S('plan', '/plan', { frames: [300, 900, 2000, 4000, 7000], full: true, glides: true }),
    S('plan-weak-gpu', '/plan', { steps: [weakGpu] }),
    S('plan-build-watched', '/plan', { fresh: true, steps: [watchBuild] }),
    S('plan-long', '/plan', { fresh: true, steps: [longTrip(Object.keys(LONG).filter((k) => k !== 'closed'))] }),
    ...Object.keys(LONG).map((k) => S(`long-${k}`, '/plan', { fresh: true, steps: [longTrip([k])] })),
    S('plan-pressed-twice', '/plan', { fresh: true, saidNo: true, steps: [pressedTwice] }),
    // "לא עכשיו" to the AI in the iPhone app's planner, on two new phones: a place with a guide opens its route, a place
    // without one an empty trip, and nothing of either is sent to the model
    S('plan-no-ai', '/plan', { fresh: true, app: true, steps: [notNow('פריז', 'צרפת', 'fr', 'route')] }),
    S('plan-no-ai-empty', '/plan', { fresh: true, app: true, steps: [notNow('נאפולי', 'איטליה', 'it', 'empty')] }),
    S('plan-type-dest', '/plan', { steps: [typeInPlan('רומא')], full: false }),
    S('trip-owner', T, { owner: true, globe: true, frames: [300, 900, 2000, 4000, 7000], full: true, scrollShots: true }),
    S('trip-owner-tabs', T, { owner: true, steps: [eachTab] }),
    // the English trip page (tm_lang=en): the same page mirrored, never a half-styled one —
    // a flip of trip.css once cut it at rule 204 and the dock fell apart (Ofir, Dec 15)
    S('en-trip-owner', T, { owner: true, lang: 'en', frames: [900, 4000], full: true, steps: [ltrWhole] }),
    S('en-trip-owner-tabs', T, { owner: true, lang: 'en', steps: [ltrWhole, eachTab] }),
    // a trip just built: the page lands on the days while the server is still looking up the
    // stops' photos (held here 3.5s) — every card must hold its photo's room from the first
    // frame and the photos fade into it, never small stamps on the side (Ofir, Dec 15)
    S('trip-owner-fresh-photos', T, { owner: true, land: true, glides: true, slowPhotos: 3500, frames: [300, 1200, 2500, 4500, 7000] }),
    // a double tap goes in to the route's region, a second one back out to the whole globe
    S('trip-owner-globe-zoom', T, { owner: true, globe: true, steps: [globeZoom] }),
    // a flight opens its own sheet (two ends, the clock, the ticket); saved, its row reads as the route
    S('trip-owner-transit', T, { owner: true, steps: [openLeg] }),
    // a wet day with a park on it (the forecast is the walker's own, rain on day 2):
    // "צפוי גשם · להחליף עם יום N", the swap, and its undo (public/js/trip-rain.js)
    S('trip-owner-rain', T, { owner: true, steps: [rainDay] }),
    // each day wears the forecast of the town it is spent in: the real forecast, on trips of the
    // walk's own from tomorrow (Palermo → Rome → Milan, as one destination and as three)
    S('weather-towns', '/my', { owner: true, steps: [weatherTowns] }),
    // a trip through three countries: every list of days says which day is where
    S('lands', '/my', { owner: true, steps: [landsWalk] }),
    S('trip-owner-add-stop', T, { owner: true, steps: [openAddStop] }),
    // how the day moves under a finger (public/js/motion.js): a stop opening out of its card,
    // the sheet pulled down, a delete and its undo, a later day tapped, a day swiped
    S('trip-owner-motion', T, { owner: true, steps: [motionWalk] }),
    // quick swipes both ways (taps on WebKit): one chip lit, the day on screen, inside the row
    S('trip-owner-strip', T, { owner: true, steps: [stripWalk] }),
    S('trip-owner-days', T, { owner: true, steps: [daysWalk] }),
    S('trip-owner-build', '/', { owner: true, ai: true, steps: [buildWalk] }),
    S('trip-owner-ready', '/', { owner: true, steps: [readyWalk] }),
    S('trip-owner-dayask', T, { owner: true, steps: [dayAskWalk] }),
    S('trip-owner-rename', T, { owner: true, ai: true, steps: [renameWalk] }),
    S('trip-owner-toggle', T, { owner: true, steps: [toggleWalk] }),
    // the map as a view of the itinerary: one tap from the switch, on the day being read, and
    // back to the same day at the same place (Ofir, Dec 23: "צריך אולי מסך מפה")
    S('trip-owner-map', T, { owner: true, steps: [mapWalk] }),
    S('web-map', T, { owner: true, notch: 'web', steps: [mapLook] }),
    S('map-visitor', `/trip/${VISITOR_TRIP}`, { steps: [mapLook] }),
    S('map-wide', T, { owner: true, steps: [mapWide] }), // a computer: only that it holds together
    S('map-odd', '/my', { owner: true, steps: [mapOdd] }),
    S('trip-owner-share', T, { owner: true, steps: [openShare] }),
    // taps the moment the itinerary shows, before the tab screens' code has loaded (trip.html TripLate)
    S('trip-owner-fast-recs', T, { owner: true, early: true, steps: [fastTab(/✨|צפי|המלצ|תכנון/)] }),
    S('trip-owner-fast-add', T, { owner: true, early: true, steps: [fastAddStop] }),
    S('trip-owner-hash-recs', T + '#recs', { owner: true, frames: [300, 1000, 3000] }),
    S('trip-visitor', `/trip/${VISITOR_TRIP}`, { globe: true, frames: [300, 1000, 3000], full: true }),
    // frame by frame from the tap: once from a blank tab, once from a phone-width page
    // (what a person taps from), since a blank tab starts at the 980px desktop zoom
    S('trip-visitor-film', `/trip/${VISITOR_TRIP}`, { frames: [100, 200, 300, 450, 600, 800, 1100, 1500, 2200, 3000] }),
    S('trip-visitor-film-warm', `/trip/${VISITOR_TRIP}`, { warm: true, frames: [100, 200, 300, 450, 600, 800, 1100, 1500, 2200, 3000] }),
    S('my-trips', '/my', { owner: true, frames: [300, 1500], full: true }),
    S('where-to-fly', '/where-to-fly', { full: true }),
    // installed on an iPhone's Home Screen: drawn under the clock and over the home bar (notch())
    S('app-home', '/', { owner: true, notch: true, frames: [1500] }),
    S('app-trip', T, { owner: true, notch: true, frames: [3000] }),
    S('app-my', '/my', { owner: true, notch: true, frames: [1500] }),
    S('app-plan', '/plan', { notch: true, frames: [1500] }),
    S('app-destinations', '/destinations', { notch: true, frames: [1500] }),
    // the same phone in Safari, not installed (the address bar floats over the page's bottom):
    // nothing of the page shows above the header or below the dock, also scrolled
    S('web-home', '/', { owner: true, notch: 'web', frames: [1500] }),
    S('web-trip', T, { owner: true, notch: 'web', frames: [3000], scrollShots: true }),
    S('web-my', '/my', { owner: true, notch: 'web', frames: [1500] }),
    // every tab and the all-days view in plain Safari: nothing may show under or behind the dock
    S('web-tabs', T, { owner: true, notch: 'web', steps: [eachTab, webDays] }),
    // the ear: the light along its edge, and at the very end of a long page
    S('web-glow', T, { owner: true, notch: 'web', steps: [askGlow] }),
    // the ask-צפי bubble out of the תכנון tab, and the shapes it was chosen from (?ask=)
    ...['flag', 'ear', 'tail', 'old'].map((k) => S(`ask-${k}`, `${T}${T.includes('?') ? '&' : '?'}ask=${k}`, { owner: true, notch: 'web', steps: [askBubble] })),
    S('destinations', '/destinations', { frames: [300, 1500], full: true, scrollShots: true }),
    // the photo deck shown while a trip builds, dragged by a finger, frame times measured
    // on a 4× slower CPU in Chromium (Ofir, Dec 15: "באייפון זה טיפה תקוע כאילו fps נמוך")
    S('swipe-drag', T, { owner: true, steps: [swipeDrag(own.trip.share_code)] }),
    // the same drag on the deck as it was before Dec 15 (fixtures/), for a before/after
    // the build screen as it was before its loading text came off (2026-12-15), for a before/after
    S('swipe-drag-textbefore', T, { owner: true, oldUi: true, steps: [swipeDrag(own.trip.share_code)] }),
    S('swipe-drag-old', T, { owner: true, oldSwipe: true, steps: [swipeDrag(own.trip.share_code, true)] }),
  ];
}

function typeInPlan(text) {
  return async function typeDest(page, shot) {
    const box = page.locator('#f-dest-search:visible, input[aria-label="הודעה לצפי"]:visible').first();
    await box.click({ timeout: 6000 });
    await box.fill(text);
    await sleep(1500);
    await shot('typed');
    const sug = page.locator('#dest-suggestions > *:visible').first();
    if (await sug.count()) { await sug.click({ timeout: 4000 }); await sleep(600); await shot('picked-0.6s'); await sleep(2500); await shot('picked-3s'); }
  };
}

// an English page loads /ltr/css/<file> for every /css/<file>: each mirrored sheet must hold as
// many rules as its Hebrew original once the browser has parsed both (tools/ltr-check.js
// checks the text; this checks what a real engine makes of it), and the trip dock must be on
async function ltrWhole(page) {
  await page.waitForFunction(() => document.body && document.body.classList.contains('tt-on'), null, { timeout: 15_000 }).catch(() => {});
  const r = await page.evaluate(async () => {
    const out = { ttOn: document.body.classList.contains('tt-on'), lang: document.documentElement.lang, dir: document.documentElement.dir, sheets: [] };
    for (const sh of [...document.styleSheets]) {
      if (!sh.href || !/\/ltr\/css\//.test(sh.href)) continue;
      let en = -1; try { en = sh.cssRules.length; } catch { /* */ }
      const he = new CSSStyleSheet();
      try { he.replaceSync(await (await fetch(sh.href.replace('/ltr/css/', '/css/'))).text()); } catch { /* */ }
      out.sheets.push({ file: sh.href.split('/').pop().split('?')[0], en, he: he.cssRules.length });
    }
    out.heSheets = [...document.styleSheets].filter((x) => x.href && /\/css\//.test(x.href) && !/\/ltr\//.test(x.href)).map((x) => x.href.split('/').pop());
    return out;
  });
  const bad = [];
  if (r.lang !== 'en' || r.dir !== 'ltr') bad.push(`html lang=${r.lang} dir=${r.dir}`);
  if (!r.ttOn) bad.push('the tab dock never came on (body.tt-on)');
  if (!r.sheets.length) bad.push('no /ltr/css/ stylesheet loaded');
  for (const x of r.sheets) if (x.en !== x.he) bad.push(`${x.file}: ${x.en} rules mirrored vs ${x.he} in Hebrew`);
  if (r.heSheets.length) bad.push(`Hebrew stylesheets on the English page: ${r.heSheets.join(', ')}`);
  if (bad.length) throw new Error('LTR: ' + bad.join('; '));
}

async function eachTab(page, shot) {
  // the whole dock (מסלול · חברים · מלונות · תחבורה · ✨), each tab tapped in turn
  const tabs = page.locator('#action-row .tab-btn:visible, #action-row .tt-tab:visible');
  const n = Math.min(await tabs.count(), 8);
  for (let i = 0; i < n; i++) {
    const t = tabs.nth(i);
    const label = ((await t.innerText().catch(() => '')) || `tab${i}`).trim().split('\n')[0].slice(0, 20);
    await t.click({ timeout: 4000 }).catch(() => {});
    await sleep(250); await shot(`tab${i}-0.25s`, { label });
    await sleep(1500); await shot(`tab${i}-1.8s`, { label, check: true });
  }
}

// Frames a few tens of milliseconds apart: motion is judged by its in-between, not its end.
// Touch is driven through CDP where there is one (Chromium); WebKit gets the taps only.
async function motionWalk(page, shot) {
  // a plain stop (a flight or a train opens its own sheet, walked at the end)
  const card = page.locator('.cal-devt[data-item]:not([data-ticon]):visible').first();
  await card.waitFor({ timeout: 20_000 });
  await card.scrollIntoViewIfNeeded();
  await sleep(800);
  await shot('day');
  const cdp = ENGINE === 'chromium' ? await page.context().newCDPSession(page).catch(() => null) : null;
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  // 1. a stop opens out of its own card
  await card.click();
  await sleep(60); await shot('open-60ms');
  await sleep(110); await shot('open-170ms');
  await sleep(500); await shot('open', { check: true });
  // 2. pulled down from its grab bar, it goes away (WebKit: the ✕, closing back into the card)
  if (cdp) {
    const g = await page.locator('#stop-modal.open .sheet-grab').boundingBox();
    const x = g.x + g.width / 2, y = g.y + g.height / 2;
    await touch('touchStart', x, y);
    for (let i = 1; i <= 26; i++) { await touch('touchMove', x, y + i * 20); await sleep(16); }
    await shot('pulled');
    await touch('touchEnd');
    await sleep(90); await shot('pull-let-go-90ms');
  } else {
    await page.locator('#stop-modal.open .modal-close').click();
    await sleep(120); await shot('close-120ms');
  }
  await sleep(600); await shot('closed');
  // 3. a stop deleted with its ✕ leaves, and ביטול brings it back
  const del = page.locator('.cal-devt .item-del:visible').first();
  if (await del.count()) {
    await del.click();
    await sleep(120); await shot('deleted-120ms', { check: true });
    // the undo lasts 5s, and a WebKit frame on the runner can take two: tap it now
    await page.locator('.tm-undo.in .tu-act').click({ timeout: 4000 });
    await sleep(150); await shot('put-back-150ms');
    await sleep(600); await shot('put-back');
  } else res('no ✕ on the stops');
  // 4. a later day, tapped on the strip, comes in from the left
  const d2 = page.locator('.cds-btn[data-day="2"]');
  if (await d2.count()) {
    await d2.click();
    await sleep(70); await shot('day2-70ms');
    await sleep(150); await shot('day2-220ms');
    await sleep(500); await shot('day2');
  }
  // 5. a swipe: the day follows the finger, then the next one comes in
  if (cdp) {
    const l = await page.locator('.cal-day-list').boundingBox();
    const x0 = 110, y = Math.min(l.y + 60, 700);
    await touch('touchStart', x0, y);
    for (let i = 1; i <= 15; i++) { await touch('touchMove', x0 + i * 11, y + i); await sleep(16); }
    await shot('swipe-held');
    await touch('touchEnd');
    await sleep(100); await shot('swipe-100ms');
    await sleep(500); await shot('swiped', { check: true });
  }
  // 6. a flight opens out of its card too, and goes back into it (it is on day 1)
  const d1 = page.locator('.cds-btn[data-day="1"]');
  if (await d1.count()) { await d1.click(); await sleep(1200); await shot('day1-back'); }
  const leg = page.locator('.cal-devt[data-ticon]:not(.tm-leaving):visible').first();
  if (await leg.count()) {
    await leg.scrollIntoViewIfNeeded({ timeout: 8000 });
    await sleep(500);
    await leg.click();
    await sleep(60); await shot('leg-60ms');
    await sleep(500); await shot('leg', { check: true });
    await page.locator('#transit-modal.open .modal-close').click();
    await sleep(120); await shot('leg-close-120ms');
    await sleep(600); await shot('leg-closed');
  }
  function res(m) { throw new Error(m); }
}

// the day strip through a run of quick day changes (Ofir, Dec 15: "משהו קורה לימים
// כשמחליקים ימינה ושמאלה הם כזה עושים גליץ׳"): after each one, exactly one chip is lit,
// it is the day on screen, it sits wholly inside the row, and the row is inside its range
async function stripWalk(page, shot) {
  await page.locator('.cal-day-list').first().waitFor({ timeout: 20_000 });
  await page.locator('.cal-day-strip').scrollIntoViewIfNeeded();
  await sleep(600);
  const cdp = ENGINE === 'chromium' ? await page.context().newCDPSession(page).catch(() => null) : null;
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const days = await page.locator('.cds-btn').count();
  const state = () => page.evaluate(() => {
    const strip = document.querySelector('.cal-day-strip');
    const lit = [...document.querySelectorAll('.cds-btn.active')].map((b) => +b.dataset.day);
    const head = +(document.querySelector('.cal-day-head .day-badge')?.textContent.match(/\d+/) || [0])[0];
    const a = document.querySelector('.cds-btn.active')?.getBoundingClientRect();
    const st = strip.getBoundingClientRect();
    const max = strip.scrollWidth - strip.clientWidth;
    return { lit, head, inside: !!a && a.left >= st.left - 1 && a.right <= st.right + 1,
      scroll: Math.round(strip.scrollLeft), max };
  });
  const check = async (label) => {
    await sleep(500);
    const s = await state();
    const ok = s.lit.length === 1 && s.lit[0] === s.head && s.inside && Math.abs(s.scroll) <= s.max + 1;
    await shot(label, { check: true });
    if (!ok) throw new Error(`${label}: ${JSON.stringify(s)}`);
  };
  const swipe = async (dir) => { // dir +1: a finger moving right, the next day (RTL)
    const l = await page.locator('.cal-day-list').boundingBox();
    const x0 = dir > 0 ? 80 : 300, y = Math.min(l.y + 60, 700);
    await touch('touchStart', x0, y);
    for (let i = 1; i <= 8; i++) { await touch('touchMove', x0 + dir * i * 22, y + i); await sleep(12); }
    await touch('touchEnd');
    await sleep(420); // quick, before the last one has settled
  };
  const go = Math.min(days - 1, 9);
  const bad = [];
  const look = async (label, keep) => { // every stop, quick; a picture at the marked ones
    await sleep(keep ? 500 : 260);
    const s = await state();
    if (!(s.lit.length === 1 && s.lit[0] === s.head && s.inside && Math.abs(s.scroll) <= s.max + 1)) bad.push(`${label} ${JSON.stringify(s)}`);
    if (keep) await shot(label, { check: true });
  };
  if (cdp) {
    for (let i = 1; i <= go; i++) { await swipe(1); await look(`f${i}`, i === 2 || i === go); }
    for (let i = 1; i <= go; i++) { await swipe(-1); await look(`b${i}`, i === go - 1 || i === go); }
  } else {
    for (let n = 2; n <= go + 1; n++) { await page.locator(`.cds-btn[data-day="${n}"]`).click(); await look(`f${n - 1}`, n === 3 || n === go + 1); }
    for (let n = go; n >= 1; n--) { await page.locator(`.cds-btn[data-day="${n}"]`).click(); await look(`b${go + 1 - n}`, n <= 2); }
  }
  if (bad.length) throw new Error(`strip: ${bad.length}/${go * 2} stops wrong: ${bad.slice(0, 4).join(' | ')}`);
}

// How long from the route being written to the traveller standing on it (Ofir, Dec 15:
// "אין מה לחכות להמלצות"). A 14-day trip built by the real build screen: the first days
// are written, the rest are free, so the free days' picks are started — the case that
// used to hold the screen 15–20 s. The shot labels carry the seconds.
async function buildWalk(page, shot) {
  if (ENGINE !== 'chromium') return; // one real build per run is enough
  const src = await api(`/api/trips/code/${SOURCE_TRIP}`);
  const t = src.trip;
  const start = new Date(Date.now() + 30 * 86400e3);
  const iso = (d) => d.toISOString().slice(0, 10);
  const days = 14;
  const trip = await api('/api/trips', {
    method: 'POST', token: OWN.token,
    body: {
      title: t.title, destination: t.destination, country: t.country, cover_image: t.cover_image, emoji: t.emoji,
      destinations: t.destinations, days, start_date: iso(start), end_date: iso(new Date(start.getTime() + (days - 1) * 86400e3)),
      draft: true, items: [], plan_state: { interests: [], notes: '', mode: 'manual', autobuild: true, quick: true },
    },
  });
  let tResp = 0, tLand = 0;
  // builds still running on the server for this trip — the landing page asks for the
  // next week by itself, and deleting the trip under it made the server's write fail
  // against a trip that no longer exists (the failures review, Dec 15–20)
  let building = 0;
  const isBuild = (q) => /\/plan\/build$/.test(q.url()) && q.method() === 'POST';
  page.on('request', (q) => { if (isBuild(q)) building++; });
  page.on('requestfailed', (q) => { if (isBuild(q)) building--; });
  page.on('requestfinished', (q) => { if (isBuild(q)) building--; });
  page.on('requestfinished', (q) => { if (!tResp && /\/plan\/build$/.test(q.url()) && q.method() === 'POST') tResp = Date.now(); });
  page.on('framenavigated', (f) => { if (f === page.mainFrame() && tResp && !tLand && new URL(f.url()).pathname === `/trip/${trip.share_code}` && !new URL(f.url()).hash) tLand = Date.now(); });
  try {
    await page.evaluate((c) => { try { sessionStorage.setItem('tm_build_curtain', c); } catch {} }, trip.share_code);
    const t0 = Date.now();
    await page.goto(`${BASE}/trip/${trip.share_code}#plan`);
    const until = Date.now() + 150_000;
    let tReady = 0;
    while (Date.now() < until && !tLand) {
      if (tResp && !tReady && await page.locator('.bs-exit.ready').count().catch(() => 0)) {
        tReady = Date.now();
        await page.locator('.bs-exit.ready').click({ timeout: 2000 }).catch(() => {});
      }
      // the days can also land on a page that was left for already (trip.js showFirstBuild)
      if (tResp && !tLand && !(await page.locator('.ai-overlay').count().catch(() => 1)) && await page.locator('.cal-devt[data-item]').count().catch(() => 0)) tLand = Date.now();
      await sleep(100);
    }
    if (!tResp) throw new Error('build: no answer from the build in 150 s');
    await page.locator('.cal-day-list').first().waitFor({ timeout: 20_000 }).catch(() => {});
    const s = (x) => ((x - tResp) / 1000).toFixed(1);
    await shot(`built-${((tResp - t0) / 1000).toFixed(0)}s_ready-${tReady ? s(tReady) : 'none'}s_landed-${tLand ? s(tLand) : 'none'}s`, { check: true });
    console.log(`build timing: build ${((tResp - t0) / 1000).toFixed(1)}s, then ready +${tReady ? s(tReady) : '-'}s, landed +${tLand ? s(tLand) : '-'}s`);
  } finally {
    // let a build the page already asked for land (leaving the page would only cut the
    // browser's side of it — the server keeps building), wait out a quiet moment so the
    // page does not start the next week right after, then leave and delete
    for (let quiet = 0, until = Date.now() + 120_000; quiet < 6 && Date.now() < until;) {
      await sleep(500);
      quiet = building > 0 ? 0 : quiet + 1;
    }
    await page.goto('about:blank').catch(() => {});
    await api(`/api/trips/${trip.id}`, { method: 'DELETE', token: OWN.token }).catch((e) => console.error('build trip delete failed:', e.message));
  }
}

// "מוכנים לטיול" (js/ui trip ready, Dec 19): a saved three-city trip two months out, the
// flight out already on it with its number and the first city's nights booked — the next
// thing to close is the second city's stay. The card on the first screen, its parts opened,
// its button (the hotels page on that night), and the transport tab's moves between cities.
// Its own trip, deleted at the end like the build walk's.
async function readyWalk(page, shot) {
  const start = new Date(Date.now() + 60 * 86400e3);
  const iso = (d) => d.toISOString().slice(0, 10);
  const days = 8;
  const I = (d, t, title, category, area, note) => ({ day_number: d, time_label: t, title, category, area, note });
  const trip = await api('/api/trips', {
    method: 'POST', token: OWN.token,
    body: {
      title: 'טיול ליפן: טוקיו · קיוטו · אוסקה', destination: 'טוקיו · קיוטו · אוסקה', country: 'יפן', emoji: '🇯🇵', days, draft: false,
      start_date: iso(start), end_date: iso(new Date(start.getTime() + (days - 1) * 86400e3)),
      destinations: [
        { name: 'טוקיו', country: 'יפן', query: 'Tokyo, Japan', lat: 35.6762, lon: 139.6503 },
        { name: 'קיוטו', country: 'יפן', query: 'Kyoto, Japan', lat: 35.0116, lon: 135.7681 },
        { name: 'אוסקה', country: 'יפן', query: 'Osaka, Japan', lat: 34.6937, lon: 135.5023 },
      ],
      items: [
        I(1, '06:10', 'טיסה מתל אביב לטוקיו', 'נסיעה', 'טוקיו', 'אל על LY 91 · TLV 06:10 → NRT 23:40'),
        I(2, '10:00', 'מקדש סנסו-ג׳י', 'היסטוריה', 'טוקיו'), I(3, '10:00', 'צומת שיבויה', 'עיר', 'טוקיו'),
        I(4, '09:00', 'רכבת שינקנסן מטוקיו לקיוטו', 'נסיעה', 'קיוטו'), I(4, '14:00', 'פושימי אינארי', 'היסטוריה', 'קיוטו'),
        I(5, '10:00', 'ארשיאמה', 'טבע', 'קיוטו'), I(6, '12:00', 'דוטונבורי', 'עיר', 'אוסקה'),
        I(7, '10:00', 'טירת אוסקה', 'היסטוריה', 'אוסקה'), I(8, '10:00', 'שוק קורומון', 'אוכל', 'אוסקה'),
      ],
    },
  });
  try {
    await api(`/api/trips/code/${trip.share_code}/hotels`, { method: 'POST', token: OWN.token, body: { name: 'Hotel Gracery Shinjuku', night_start: 1, night_end: 3, status: 'booked' } });
    await page.goto(`${BASE}/trip/${trip.share_code}`, { waitUntil: 'load' });
    await page.waitForLoadState('networkidle', { timeout: 12_000 }).catch(() => {});
    await sleep(2500);
    const card = page.locator('#tt-ready .rd');
    const has = await card.count();
    if (has) { await card.scrollIntoViewIfNeeded(); await page.evaluate(() => window.scrollBy(0, -120)); }
    else await page.evaluate(() => { const r = document.querySelector('.tt-tabset'); if (r) window.scrollTo(0, r.getBoundingClientRect().top + window.scrollY - 360); });
    await sleep(600);
    await shot('first-screen', { check: true });
    await page.evaluate(() => window.scrollTo(0, 0)); await sleep(500);
    await shot('top');
    if (has) {
      await card.scrollIntoViewIfNeeded(); await page.evaluate(() => window.scrollBy(0, -120));
      await page.locator('#tt-ready .rd-sum').click();
      await sleep(700); await shot('parts-open', { check: true });
      await page.locator('#tt-ready .rd-go').click();
      await sleep(2500); await shot('next-tapped', { check: true });
      await page.goBack().catch(() => {}); await sleep(800);
    }
    await page.locator('#tt-transport-btn').click({ timeout: 4000 }).catch(() => {});
    await sleep(1800); await shot('transport', { check: true });
    const moves = page.locator('.tt-panel[data-panel="moves"]');
    if (await moves.count()) { await moves.scrollIntoViewIfNeeded(); await sleep(500); await shot('transport-moves', { check: true }); }
  } finally {
    await api(`/api/trips/${trip.id}`, { method: 'DELETE', token: OWN.token }).catch((e) => console.error('ready trip delete failed:', e.message));
  }
}

// "כל הימים": one line per day; a typed title saves and shows on the day; a day dragged
// by its grip takes its stops with it, and the toast offers to undo (Dec 15)
async function daysWalk(page, shot) {
  await page.locator('.cal-day-list').first().waitFor({ timeout: 20_000 });
  await page.locator('#view-toggle button[data-v="days"]').click();
  await page.locator('.dv-row').first().waitFor({ timeout: 8000 });
  await sleep(2500); // the model's names land a moment after
  await page.locator('.dv-list').scrollIntoViewIfNeeded();
  await shot('overview', { check: true });
  const rows = await page.locator('.dv-row').count();
  const days = await page.evaluate(() => (window.TRIP_DATA && TRIP_DATA.days) || 0).catch(() => 0);
  const names = await page.$$eval('.dv-row', (rs) => rs.map((r) => (r.querySelector('.dv-name')?.value || r.querySelector('.dv-name')?.textContent || '').trim()));
  if (!rows || names.some((n) => !n)) throw new Error(`overview: rows ${rows} days ${days} names ${JSON.stringify(names)}`);
  const input = page.locator('.dv-row[data-day="2"] input.dv-name');
  if (await input.count()) {
    await input.click();
    await input.fill('בדיקת כותרת');
    await page.keyboard.press('Enter');
    await sleep(1200);
    await shot('title-typed');
  }
  // the list's top in view below the floating header, so the grip is under the finger; at
  // once: the page scrolls smoothly, and a press while it still glides lands on another day
  await page.evaluate(() => { const l = document.querySelector('.dv-list'); if (l) scrollBy({ top: l.getBoundingClientRect().top - 140, behavior: 'instant' }); });
  await sleep(500);
  let dragMiss = '';
  const g1 = page.locator('.dv-row[data-day="1"] .dv-grip');
  const r2 = await page.locator('.dv-row[data-day="2"]').boundingBox();
  if (await g1.count() && r2) {
    const b = await g1.boundingBox();
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
    await page.mouse.down();
    // held a moment first: Chromium's phone emulation hands the page this "mouse" as a
    // finger, and a finger lifts a day only after a still hold (Dec 16)
    // …and until the day is in the hand: on a loaded machine the page's own clock lags this one
    const t0 = Date.now();
    const lifted = await page.waitForFunction(() => document.querySelector('.dv-row.dv-dragging'), null, { timeout: 4000 }).then(() => Date.now() - t0, () => 0);
    console.log(`  drag: ${lifted ? `lifted after ${lifted}ms` : `never lifted; under the finger: ${await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.outerHTML.slice(0, 120), [b.x + b.width / 2, b.y + b.height / 2])}`}`);
    for (let i = 1; i <= 10; i++) { await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2 + (r2.height + 8) * i / 10); await sleep(20); }
    const said = [];
    const heard = async (r) => { if (/days\/order/.test(r.url())) said.push(`${r.request().method()} ${r.status()}${r.ok() ? '' : ` ${(await r.text().catch(() => '')).slice(0, 160)}`}`); };
    page.on('response', heard);
    const line = () => page.$$eval('.dv-row', (rs) => rs.map((r) => `${r.dataset.day}${r.style.transform ? `(${r.style.transform})` : ''}`).join(' '));
    const inHand = await line();
    await page.mouse.up();
    await sleep(60);
    const dropped = await line();
    await sleep(840);
    await shot('day-moved', { check: true });
    page.off('response', heard);
    console.log(`  drag: in hand ${inHand} → ${dropped}; the server: ${said.join(', ') || 'not asked'}; step ${Math.round(r2.height)}`);
    const first = await page.$$eval('.dv-row .dv-name', (n) => n.map((x) => (x.value || x.textContent || '').trim()).slice(0, 2));
    // said after the finger checks below, so a mouse that misses doesn't hide them
    if (first[0] !== 'בדיקת כותרת') dragMiss = `drag: ${JSON.stringify(first)} (expected the typed title first)`;
  }
  // a finger (Chromium only: the touch comes in through the devtools protocol): a scroll
  // that starts on a grip scrolls the page and moves no day; a still hold lifts the day
  // (Ofir, Dec 16: "הגרירה גם קורת בגלילה ללא רצון ומחליפה")
  if (ENGINE === 'chromium' && await g1.count()) {
    const cdp = await page.context().newCDPSession(page);
    const order = () => page.$$eval('.dv-row .dv-name', (n) => n.map((x) => (x.value || x.textContent || '').trim()));
    const before = await order();
    await page.evaluate(() => { const l = document.querySelector('.dv-list'); if (l) scrollBy({ top: l.getBoundingClientRect().top - 140, behavior: 'instant' }); });
    await sleep(400);
    const y0 = await page.evaluate(() => scrollY);
    const gb = await page.locator('.dv-row[data-day="2"] .dv-grip').boundingBox();
    // the finger goes down the screen (the page scrolls up): the way a drag would go, and
    // there is always room above the list
    await cdp.send('Input.synthesizeScrollGesture', { x: Math.round(gb.x + gb.width / 2), y: Math.round(gb.y + gb.height / 2), yDistance: 260, gestureSourceType: 'touch', speed: 900 });
    await sleep(900);
    const y1 = await page.evaluate(() => scrollY);
    const afterScroll = await order();
    if (JSON.stringify(afterScroll) !== JSON.stringify(before)) throw new Error(`a scroll from a grip moved a day: ${JSON.stringify(afterScroll.slice(0, 3))}`);
    if (Math.abs(y1 - y0) < 60) {
      // the same gesture from a day's text: when that doesn't scroll either, it is this
      // headless engine's gesture that does nothing, not the grip that holds the page
      const mb = await page.locator('.dv-row[data-day="2"] .dv-meta').boundingBox();
      await cdp.send('Input.synthesizeScrollGesture', { x: Math.round(mb.x + mb.width / 2), y: Math.round(mb.y + mb.height / 2), yDistance: 260, gestureSourceType: 'touch', speed: 900 });
      await sleep(900);
      const y2 = await page.evaluate(() => scrollY);
      if (Math.abs(y2 - y1) >= 60) throw new Error(`a scroll from a grip did not scroll the page (${y0} → ${y1}), from the text it did (→ ${y2})`);
      console.log(`days touch: no scroll gesture takes here (${y0} → ${y1} → ${y2})`);
    }
    await page.evaluate(() => { const l = document.querySelector('.dv-list'); if (l) scrollBy({ top: l.getBoundingClientRect().top - 140, behavior: 'instant' }); });
    await sleep(400);
    const hb = await page.locator('.dv-row[data-day="1"] .dv-grip').boundingBox();
    const rb = await page.locator('.dv-row[data-day="2"]').boundingBox();
    const tx = hb.x + hb.width / 2, ty = hb.y + hb.height / 2;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: tx, y: ty }] });
    await sleep(450);
    for (let i = 1; i <= 10; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: tx, y: ty + (rb.height + 8) * i / 10 }] }); await sleep(24); }
    await shot('touch-lifted');
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await sleep(1000);
    const afterHold = await order();
    if (afterHold[0] === before[0]) throw new Error(`a held day did not move: ${JSON.stringify(afterHold.slice(0, 3))}`);
    console.log(`days touch: scroll from a grip ${y0} → ${y1}, order kept; a held day moved`);
  }
  if (dragMiss) throw new Error(dragMiss);
  // every line wears a picture or its day's sign, never an empty box (Dec 16)
  const bare = await page.$$eval('.dv-row .dv-media', (ms) => ms.filter((m) => !m.querySelector('img.on') && !m.classList.contains('ph-none')).length);
  if (bare) await sleep(4000);
  const still = await page.$$eval('.dv-row .dv-media', (ms) => ms.filter((m) => !m.querySelector('img.on') && !m.classList.contains('ph-none')).length);
  if (still) throw new Error(`${still} day pictures still empty`);
  // a tap on a day opens it in place: its stops, one picture each, and the page stays on the list (Dec 16)
  await page.locator('.dv-row[data-day="1"]').scrollIntoViewIfNeeded();
  await page.locator('.dv-row[data-day="1"] .dv-meta').tap().catch(() => page.locator('.dv-row[data-day="1"] .dv-meta').click());
  await page.locator('.dv-row[data-day="1"] .dv-more .dv-stop, .dv-row[data-day="1"] .dv-more .dv-empty').first().waitFor({ timeout: 4000 });
  if (!(await page.locator('#view-toggle button[data-v="days"].active').count())) throw new Error('a tap on a day left the list');
  await sleep(1500);
  await shot('day-open-in-place', { check: true });
  // another day: the first one closes, one open day at a time
  await page.locator('.dv-row[data-day="2"] .dv-meta').click();
  await sleep(600);
  const open = await page.$$eval('.dv-row.open', (rs) => rs.map((r) => r.dataset.day));
  if (open.join() !== '2') throw new Error(`open days after a second tap: ${JSON.stringify(open)}`);
  // a stop's picture opens that stop over the list; closing it leaves the list as it was
  // (a ride opens a sheet of its own; which day is second depends on the drags above)
  const tile = page.locator('.dv-row[data-day="2"] .dv-stop').filter({ hasNotText: /טיסה|נחיתה|רכבת|נסיעה|אוטובוס|מעבורת|העברה/ }).first();
  if (await tile.count()) {
    // clear of the undo line and the bottom bar: a covered tile makes the clicker itself scroll
    await tile.evaluate((t) => t.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await page.evaluate(() => scrollBy({ top: 120, behavior: 'instant' }));
    await sleep(500);
    // where the page is when the finger lands: a clicker that finds the tile covered for a
    // moment scrolls the page itself before it presses, and that is not the page's doing
    await page.evaluate(() => {
      addEventListener('pointerdown', () => { window.qaY = scrollY; }, { once: true, capture: true });
      window.qaHit = [];
      for (const k of ['pointerdown', 'pointerup', 'click']) addEventListener(k, (e) => window.qaHit.push(`${k} ${e.target.tagName}.${e.target.className}`), { once: true, capture: true });
    });
    const y0 = await page.evaluate(() => scrollY);
    await tile.click();
    const y = await page.evaluate(() => window.qaY ?? scrollY);
    if (y !== y0) console.log(`  the clicker scrolled ${y0} → ${y} before the press`);
    await page.locator('#stop-modal.open').waitFor({ timeout: 5000 }).catch(async () => {
      await shot('stop-not-opened');
      const seen = await page.evaluate(() => {
        const t = document.querySelector('.dv-row[data-day="2"] .dv-stop'), r = t && t.getBoundingClientRect();
        const e = r && document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        return { tile: r && [r.x, r.y, r.width, r.height].map(Math.round), over: e && `${e.tagName}.${e.className}`, open: [...document.querySelectorAll('.dv-row.open')].map((x) => x.dataset.day), sheets: [...document.querySelectorAll('.open')].map((x) => `${x.id}.${x.className}`), pressed: window.qaHit };
      });
      throw new Error(`a stop's picture did not open its stop: ${JSON.stringify(seen)}`);
    });
    await sleep(700);
    await shot('stop-over-list', { check: true });
    const y1 = await page.evaluate(() => { addEventListener('pointerdown', () => { window.qaY = scrollY; }, { once: true, capture: true }); return scrollY; });
    await page.locator('#stop-modal.open .modal-close').click();
    const yc = await page.evaluate(() => window.qaY ?? scrollY);
    if (yc !== y1) console.log(`  the clicker scrolled ${y1} → ${yc} before the ✕`);
    await page.waitForFunction(() => !document.querySelector('#stop-modal.open'), null, { timeout: 3000 }).catch(() => {});
    await sleep(600);
    const y2 = await page.evaluate(() => scrollY);
    if (!(await page.locator('.dv-row[data-day="2"].open').count())) throw new Error('the day closed behind its stop');
    if (Math.abs(y1 - y) > 40 || Math.abs(y2 - yc) > 40) throw new Error(`the list moved behind a stop's sheet: ${y} → ${y1}, closed at ${yc} → ${y2}`);
  }
}

// a day opened from "כל הימים" has its way back: the line at its top, and the phone's back,
// both return to the list where it was (Ofir, Dec 16: "אי אפשר לחזור אחורה")
async function dayAskWalk(page, shot) {
  await page.locator('.cal-day-list').first().waitFor({ timeout: 20_000 });
  await page.locator('#view-toggle button[data-v="days"]').click();
  await page.locator('.dv-row').first().waitFor({ timeout: 8000 });
  await page.locator('.dv-row[data-day="2"]').scrollIntoViewIfNeeded();
  await page.locator('.dv-row[data-day="2"] .dv-open').click();
  await page.locator('.dv-row[data-day="2"] .dv-full').click();
  await page.locator('.cal-back').first().waitFor({ timeout: 8000 });
  await sleep(700);
  await shot('opened-from-list', { check: true });
  await page.locator('.cal-back').first().click();
  await page.locator('.dv-row').first().waitFor({ timeout: 8000 });
  // the day that was open is still open in the list; another opens and goes to its whole day
  if (!(await page.locator('.dv-row[data-day="2"].open').count())) throw new Error('back from a day, its card was closed');
  await page.locator('.dv-row[data-day="3"] .dv-open').click();
  await page.locator('.dv-row[data-day="3"] .dv-full').click();
  await page.locator('.cal-back').first().waitFor({ timeout: 8000 });
  await page.goBack();
  await page.locator('.dv-row').first().waitFor({ timeout: 8000 });
  await sleep(700);
  await shot('back-to-list', { check: true });
  await page.locator('#view-toggle button[data-v="day"]').click();
  const add = page.locator('.day-add-stop:visible').first();
  if (await add.count()) {
    await add.scrollIntoViewIfNeeded();
    await add.click();
    await page.locator('.day-add-card').first().waitFor({ timeout: 15_000 });
    await sleep(900);
    await shot('add-sheet', { check: true });
  }
}

// a day's name read for what it means: one that still says the same day changes nothing;
// one about another place brings צפי's proposal under the line, applied only on a tap,
// with the undo after it (Ofir, Dec 15)
async function renameWalk(page, shot) {
  await page.locator('.cal-day-list').first().waitFor({ timeout: 20_000 });
  await page.locator('#view-toggle button[data-v="days"]').click();
  await page.locator('.dv-row input.dv-name').first().waitFor({ timeout: 8000 });
  await sleep(2500);
  await shot('hint', { check: true });
  const note = page.locator('.dv-note');
  if (await note.count()) { await note.scrollIntoViewIfNeeded(); await sleep(400); await shot('note', { check: true }); await page.evaluate(() => scrollTo(0, 0)); await sleep(300); }
  // same meaning: day 2's own name with a few words around it (the model reads it)
  const in2 = page.locator('.dv-row[data-day="2"] input.dv-name');
  const own = `${(await in2.inputValue()).trim()} והסביבה`;
  await in2.click(); await in2.fill(own.slice(0, 40)); await page.keyboard.press('Enter');
  // every saved name answers at once (Ofir, Dec 15: "לפעמים משנים שם וזה פשוט לא עושה כלום")
  const tick = await page.locator('.dv-row[data-day="2"] .dv-namebox.saved').waitFor({ timeout: 3000 }).then(() => true, () => false);
  await shot(`saved-${tick ? 'tick' : 'NO-TICK'}`, { check: true });
  if (!tick) throw new Error('a saved name showed no ✓');
  await sleep(7000);
  const p2 = await page.locator('.dv-row[data-day="2"] .dv-prop').count();
  await shot(`same-meaning-${p2 ? 'PROPOSAL' : 'nothing'}`, { check: true });
  if (p2) throw new Error(`a name that is one of the day's own stops ("${own}") brought a proposal`);
  // a place nowhere near the trip is said plainly, and no other day is offered in its place
  // (Ofir's screenshot, Dec 15: "דיסנילנד" in Athens came back as a day "סביב אתונה העתיקה")
  const in4 = page.locator('.dv-row[data-day="4"] input.dv-name');
  await in4.click(); await in4.fill('מגדל אייפל'); await page.keyboard.press('Enter');
  const far = await page.locator('.dv-row[data-day="4"] .dv-prop', { hasText: 'רחוק' }).waitFor({ timeout: 25_000 }).then(() => true, () => false);
  await page.locator('.dv-row[data-day="4"]').scrollIntoViewIfNeeded();
  await sleep(400);
  await shot(`far-${far ? 'said' : 'NOT-SAID'}`, { check: true });
  if (await page.locator('.dv-row[data-day="4"] .dv-prop-go').count()) throw new Error('a far place brought a rebuilt day');
  if (!far) console.log('rename far: no "far" answer for מגדל אייפל in this trip');
  await page.locator('.dv-row[data-day="4"] .dv-prop-no').click().catch(() => {});
  // a day named after another day: צפי sees the whole route, so it splits that place
  // between the two days or warns, rather than copying the other day's stops
  // (Ofir, Dec 15: "הוא פשוט שם כמעט את אותם דברים")
  const last = await page.locator('.dv-row').last().getAttribute('data-day');
  const name1 = (await page.locator('.dv-row[data-day="1"] input.dv-name').inputValue()).trim();
  const in6 = page.locator(`.dv-row[data-day="${last}"] input.dv-name`);
  await in6.click(); await in6.fill(name1); await page.keyboard.press('Enter');
  const got6 = await Promise.race([
    page.locator(`.dv-row[data-day="${last}"] .dv-prop-go`).waitFor({ timeout: 90_000 }).then(() => 'proposal'),
    sleep(20_000).then(async () => (await page.locator(`.dv-row[data-day="${last}"] .dv-prop`).count()) ? 'wait' : 'none'),
  ]).catch(() => 'none');
  if (got6 === 'wait') await page.locator(`.dv-row[data-day="${last}"] .dv-prop-go`).waitFor({ timeout: 80_000 }).catch(() => {});
  await page.locator(`.dv-row[data-day="${last}"]`).scrollIntoViewIfNeeded();
  await sleep(500);
  const q6 = (await page.locator(`.dv-row[data-day="${last}"] .dv-prop-q`).innerText().catch(() => '')).trim();
  const w6 = await page.$$eval(`.dv-row[data-day="${last}"] .dv-prop-warn`, (n) => n.map((x) => x.textContent.trim()));
  const s6 = (await page.locator(`.dv-row[data-day="${last}"] .dv-prop-sum`).innerText().catch(() => '')).replace(/\s+/g, ' ');
  await shot(`other-day-${q6.includes('לחלק') ? 'split' : w6.length ? 'warned' : q6 ? 'PLAIN' : 'none'}`, { check: true });
  console.log(`rename other-day: "${name1}" on day ${last} → q "${q6}" · ${s6} · warns ${JSON.stringify(w6)}`);
  if (q6 && !q6.includes('לחלק') && !w6.length) throw new Error(`a day named after day 1 got a plain proposal: "${q6}"`);
  await page.locator(`.dv-row[data-day="${last}"] .dv-prop-no`).click().catch(() => {});
  // another place within reach: day 3 becomes Ostia Antica (the walk's own trip is in Rome;
  // Disneyland, from the Paris days of this scene, is rightly answered with "far")
  const stops3 = await page.locator('.dv-row[data-day="3"] .dv-meta').innerText();
  const in3 = page.locator('.dv-row[data-day="3"] input.dv-name');
  await in3.click(); await in3.fill('אוסטיה אנטיקה'); await page.keyboard.press('Enter');
  await page.locator('.dv-row[data-day="3"] .dv-prop').waitFor({ timeout: 15_000 });
  await sleep(400);
  await shot('thinking');
  await page.locator('.dv-row[data-day="3"] .dv-prop-go').waitFor({ timeout: 90_000 });
  await page.locator('.dv-row[data-day="3"]').scrollIntoViewIfNeeded();
  await sleep(500);
  const q3 = await page.locator('.dv-row[data-day="3"] .dv-prop-q').innerText();
  await shot('proposal', { check: true });
  if (!q3.includes('אוסטיה')) throw new Error(`the proposal is not about the name typed: "${q3}"`);
  await page.locator('.dv-row[data-day="3"] .dv-prop-go').click();
  await page.locator('.tm-undo').waitFor({ timeout: 20_000 });
  await sleep(600);
  const after3 = await page.locator('.dv-row[data-day="3"] .dv-meta').innerText();
  await shot('updated', { check: true });
  console.log(`rename: day 3 "${stops3}" → "${after3}"`);
  await page.locator('.tm-undo .tu-act').click();
  await sleep(2500);
  const back3 = await page.locator('.dv-row[data-day="3"] .dv-meta').innerText();
  await shot('undone', { check: true });
  console.log(`rename undo: day 3 → "${back3}"`);
}

// the view toggle: how long the tap holds the page, and how soon the highlight and the
// new view show (Ofir, Dec 15: "יש דיליי כשמחליפים ביניהם")
async function askBubble(page, shot) {
  await page.locator('.cal-day-list').first().waitFor({ timeout: 20_000 });
  await page.evaluate(() => scrollBy(0, 900));
  await sleep(1200);
  const st = await page.evaluate(() => {
    const a = document.getElementById('ai-ask-cta'); const d = document.getElementById('action-bar');
    return a ? `tucked=${a.classList.contains('is-tucked')} shaped=${a.classList.contains('ask-shaped')} dock=${d && d.className}` : 'no pill';
  });
  console.log('ask bubble: ' + st);
  await shot('bubble', { check: true });
  await page.evaluate(() => scrollBy(0, 600));
  await sleep(900);
  await shot('bubble-scrolled');
}

async function webDays(page, shot) {
  // back to the trip, then "כל הימים" and the day sheet, each looked at where the dock sits
  await page.keyboard.press('Escape').catch(() => {});
  await page.evaluate(() => document.querySelector('.trip-page .tp-close, .trip-page [data-close]')?.click());
  await sleep(600);
  // the tab walk ends on תכנון, which Escape doesn't close: back to the route tab first,
  // or "כל הימים" and the day sheet are shot over the chat (QA walk, 2026-12-16)
  await page.locator('#itinerary-btn:visible').first().click({ timeout: 3000 }).catch(() => {});
  await sleep(700);
  const b = page.locator('#view-toggle button[data-v="days"]');
  if (await b.count()) {
    await b.click().catch(() => {}); await sleep(1200);
    await shot('all-days', { check: true });
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight)); await sleep(900);
    await shot('all-days-end', { check: true });
    await page.locator('#view-toggle button[data-v="day"]').click().catch(() => {}); await sleep(900);
  }
  const card = page.locator('.cal-devt[data-item]:not([data-ticon]):visible').first();
  if (await card.count()) {
    await card.click().catch(() => {}); await sleep(900);
    await shot('day-sheet', { check: true });
    await page.keyboard.press('Escape').catch(() => {}); await sleep(500);
  }
}

async function askGlow(page, shot) {
  await page.locator('.cal-day-list').first().waitFor({ timeout: 20_000 });
  await sleep(1500);
  for (let i = 0; i < 4; i++) { await shot(`glow-${i}`, { check: i === 0 }); await sleep(450); }
  await page.evaluate(() => scrollBy(0, 700)); await sleep(150);
  await shot('scrolling'); await sleep(900);
  await shot('scrolled', { check: true });
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight)); await sleep(1200);
  const st = await page.evaluate(() => {
    const a = document.getElementById('ai-ask-cta'); const d = document.getElementById('action-bar');
    if (!a || !d) return 'missing';
    const ar = a.getBoundingClientRect(), dr = d.getBoundingClientRect();
    return `in-dock=${a.parentElement === d} ear-bottom=${Math.round(ar.bottom)} dock-bottom=${Math.round(dr.bottom)}`;
  });
  console.log('ask at page end: ' + st);
  await shot('page-end', { check: true });
}

async function toggleWalk(page, shot) {
  await page.locator('.cal-day-list').first().waitFor({ timeout: 20_000 });
  await sleep(1500);
  const out = [];
  for (const v of ['days', 'month', 'day', 'days', 'day']) {
    const r = await page.evaluate((v) => new Promise((done) => {
      const b = document.querySelector(`#view-toggle button[data-v="${v}"]`);
      const t0 = performance.now();
      b.click();
      const tap = performance.now() - t0;
      const lit = b.classList.contains('active');
      // the old view is held as a copy on the tap's own frame, and slides out as the new one
      // comes in (Dec 16: no blank page between them)
      const ghost = document.querySelector('.view-ghost');
      const moving = !!ghost;
      // the thumb under the choices slides on the tap (Dec 16), not a frame later
      const th = document.querySelector('#view-toggle .seg-thumb');
      const glide = !!(th && th.getAnimations().length);
      const want = { days: '.dv-row', month: '.cal-grid', day: '.cal-day-list' }[v];
      const look = () => {
        if (document.querySelector(`#days-container ${want}`)) return done({ v, tap: Math.round(tap), lit, moving, glide, shown: Math.round(performance.now() - t0) });
        if (performance.now() - t0 > 5000) return done({ v, tap: Math.round(tap), lit, moving, shown: -1 });
        requestAnimationFrame(look);
      };
      requestAnimationFrame(look);
    }), v);
    out.push(r);
    await sleep(700);
  }
  console.log('toggle timing: ' + JSON.stringify(out));
  const worst = Math.max(...out.map((x) => x.tap));
  await shot(`toggle-tap-max-${worst}ms_lit-${out.every((x) => x.lit) ? 'at-once' : 'late'}`, { check: true });
  // the slide itself, frame by frame: from כל הימים back to לפי יום
  await page.evaluate(() => document.querySelector('#view-toggle button[data-v="days"]').click());
  await sleep(900);
  // frame by frame from the tap, what shows under the switch: the old view's copy, the new
  // view, or neither (a blank page between them is an in-between state, R1)
  const tl = await page.evaluate(() => new Promise((done) => {
    const c = document.getElementById('days-container');
    const b = document.querySelector('#view-toggle button[data-v="day"]');
    const t0 = performance.now();
    const rows = [];
    b.click();
    const look = () => {
      const g = document.querySelector('.view-ghost');
      const go = g ? +getComputedStyle(g).opacity : 0;
      const co = +getComputedStyle(c).opacity;
      rows.push([Math.round(performance.now() - t0), Math.round(go * 100) / 100, Math.round(co * 100) / 100]);
      if (performance.now() - t0 < 900) requestAnimationFrame(look); else done(rows);
    };
    requestAnimationFrame(look);
  }));
  let blank = 0;
  for (let i = 1; i < tl.length; i++) if (tl[i][1] < 0.25 && tl[i][2] < 0.25) blank += tl[i][0] - tl[i - 1][0];
  console.log('toggle frames [ms, old, new]: ' + JSON.stringify(tl));
  await shot(`swap-blank-${blank}ms`, { label: JSON.stringify(tl.filter((_, i) => i % 3 === 0)) });
  await page.evaluate(() => document.querySelector('#view-toggle button[data-v="days"]').click());
  await sleep(900);
  // a real tap this time (pointerdown moves the thumb, the click switches the view)
  await page.locator('#view-toggle button[data-v="day"]').tap();
  for (let i = 1; i <= 4; i++) await shot(`slide-${i}`); // as fast as shots come, about 100ms apart
}

async function openAddStop(page, shot) {
  const b = page.locator('.day-add-stop:visible').first();
  await b.scrollIntoViewIfNeeded({ timeout: 6000 });
  await shot('before-tap');
  await b.click({ timeout: 4000 });
  await sleep(300); await shot('0.3s');
  await sleep(1500); await shot('1.8s', { check: true });
}

const lateState = (page) => page.evaluate(() => (window.TripLate ? (TripLate.done ? 'loaded' : 'not loaded yet') : 'no TripLate')).catch(() => '?');

function fastTab(re) {
  return async function fastRecs(page, shot) {
    const tabs = page.locator('#action-row .tab-btn:visible, #action-row .tt-tab:visible');
    await tabs.first().waitFor({ timeout: 20_000 });
    const t = tabs.filter({ hasText: re }).first();
    const which = (await t.count()) ? t : tabs.last();
    const state = await lateState(page);
    await which.click({ timeout: 4000 });
    await sleep(300); await shot('0.3s', { label: `tapped while ${state}` });
    await sleep(1700); await shot('2s', { check: true });
    await sleep(3000); await shot('5s', { check: true });
  };
}

async function fastAddStop(page, shot) {
  const b = page.locator('.day-add-stop:visible').first();
  await b.waitFor({ timeout: 20_000 });
  const state = await lateState(page);
  // click() scrolls it into view and finds it again if the day redraws under the finger;
  // a separate scrollIntoViewIfNeeded threw on the detached button (2026-12-16)
  await b.click({ timeout: 6000 });
  await sleep(300); await shot('0.3s', { label: `tapped while ${state}` });
  await sleep(1700); await shot('2s', { check: true });
  await sleep(3000); await shot('5s', { check: true });
}

// mounts the real deck (the build screen, the trip's own /swipe cards) in a loader overlay
// as trip-plan.js does, then drags the top print right, left and back, slowly enough not
// to throw it, three times; every frame's length while the finger is down is kept
const OLD_SWIPE_CSS = `.bs-card.top { transform: translate(var(--dx, 0px), 0) rotate(calc(var(--r) * .15 + var(--dr, 0deg))); will-change: auto; }
.bs-card.drag .bs-photo img { animation-play-state: running; }
.bs-card.drag .bs-stamp { transition: opacity .15s; will-change: auto; }
.bs-stamp.yes { opacity: var(--yes, 0); } .bs-stamp.no { opacity: var(--no, 0); }
.bs-card.is-liked .bs-stamp.yes, .bs-card.out-yes .bs-stamp.yes, .bs-card.out-no .bs-stamp.no { opacity: 1; }`;
function swipeDrag(code, old) {
  return async function swipeDragStep(page, shot) {
    if (old) await page.addStyleTag({ content: OLD_SWIPE_CSS });
    await page.evaluate(async (c) => {
      if (window.TripLate) await window.TripLate.start();
      // since 2026-12-15 the build screen and its deck are one component (TripUI.buildScreen);
      // the old fixture still has BuildSwipe.start
      if (window.TripUI && window.TripUI.buildScreen && !(window.BuildSwipe && window.BuildSwipe.start)) {
        const s = window.TripUI.buildScreen({ label: 'את הטיול', est: 30, code: c, deck: true, worth: () => true });
        window.__qaDeck = { stop: () => s.remove() };
        return;
      }
      const o = document.createElement('div');
      o.className = 'ai-overlay open solid';
      o.innerHTML = '<div class="ai-overlay-content"><h2 class="ai-overlay-title">בונים את הטיול</h2></div>';
      document.body.appendChild(o);
      window.__qaDeck = window.BuildSwipe.start(o.querySelector('.ai-overlay-content'), c, { worth: () => true });
    }, code);
    await page.waitForSelector('.bs-card.top', { timeout: 20_000 });
    await sleep(1200);
    await shot('deck');
    const cdp = ENGINE === 'chromium' ? await page.context().newCDPSession(page).catch(() => null) : null;
    // headless engines draw without a GPU, so frame lengths here say little about an iPhone;
    // what the drag itself costs the page (style, layout, script per move) is what says it
    if (cdp) await cdp.send('Performance.enable').catch(() => {});
    const metrics = async () => (cdp ? Object.fromEntries(((await cdp.send('Performance.getMetrics').catch(() => ({ metrics: [] }))).metrics).map((m) => [m.name, m.value])) : {});
    const m0 = await metrics();
    const box = await page.locator('.bs-card.top').boundingBox();
    const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
    const all = [];
    for (let k = 0; k < 3; k++) {
      await page.evaluate(() => {
        window.__qaFrames = []; let last = performance.now();
        const tick = (t) => { window.__qaFrames.push(t - last); last = t; if (window.__qaFrames.length < 400 && !window.__qaStop) requestAnimationFrame(tick); };
        window.__qaStop = false; requestAnimationFrame(tick);
      });
      await page.mouse.move(cx, cy);
      await page.mouse.down();
      const path = [];
      for (let i = 1; i <= 15; i++) path.push(i * 5);
      for (let i = 14; i >= -15; i--) path.push(i * 5);
      for (let i = -14; i <= 0; i++) path.push(i * 5);
      for (const dx of path) { await page.mouse.move(cx + dx, cy); await sleep(16); }
      await sleep(250);
      await page.mouse.up();
      const f = await page.evaluate(() => { window.__qaStop = true; return window.__qaFrames.slice(1); });
      all.push(...f);
      await sleep(1200);
    }
    const m1 = await metrics();
    const dm = (k) => Math.round(((m1[k] || 0) - (m0[k] || 0)) * 1000);
    const cost = cdp ? `, style ${dm('RecalcStyleDuration')}ms in ${Math.round((m1.RecalcStyleCount || 0) - (m0.RecalcStyleCount || 0))} recalcs, layout ${dm('LayoutDuration')}ms in ${Math.round((m1.LayoutCount || 0) - (m0.LayoutCount || 0))}, script ${dm('ScriptDuration')}ms, all tasks ${dm('TaskDuration')}ms` : '';
    const sorted = [...all].sort((a, b) => a - b);
    const q = (p) => Math.round(sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))] * 10) / 10;
    const label = `frames ${all.length}, median ${q(0.5)}ms, p90 ${q(0.9)}ms, max ${q(1)}ms, over 20ms ${all.filter((x) => x > 20).length}, over 34ms ${all.filter((x) => x > 34).length}${cost}`;
    await shot('after-drags', { label });
    // the pile run out with the build still going: the one line the screen says while it waits
    // (Ofir, 2026-12-15: "אם כבר רק בסוף אם סיימתי את ההחלקות")
    if (!old) {
      for (let i = 0; i < 40 && (await page.locator('.bs-card.top .bs-no, .bs-no').count()) && (await page.locator('.bs-card.top').count()); i++) {
        await page.locator('.bs-no').first().click().catch(() => {});
        await sleep(450);
      }
      await sleep(1800);
      await shot('ran-out', { label: (await page.locator('.ai-overlay-sub').textContent().catch(() => '')) || '(empty)' });
    }
    await page.evaluate(() => { try { window.__qaDeck.stop(); } catch { /* */ } });
  };
}

async function globeZoom(page, shot) {
  const g = page.locator('.trip-hero .hero-globe.is-ready');
  await g.waitFor({ timeout: 12_000 });
  await sleep(4500); // the route draws first
  await shot('whole');
  const b = await g.boundingBox();
  await page.mouse.dblclick(b.x + b.width / 2, b.y + b.height / 2);
  await sleep(1200); await shot('zoomed-in', { check: true });
  await page.mouse.dblclick(b.x + b.width / 2, b.y + b.height / 2);
  await sleep(1200); await shot('back-out');
}

async function rainDay(page, shot) {
  const code = OWN.trip.share_code;
  const iso = (d) => d.toISOString().slice(0, 10);
  const start = new Date(Date.now() + 86400e3);
  const startIso = iso(start);
  const oldStart = OWN.trip.start_date ? String(OWN.trip.start_date).slice(0, 10) : null;
  // dates the 16-day forecast reaches, and a park on day 2 — both put back after
  await api(`/api/trips/code/${code}/dates`, { method: 'PUT', token: OWN.token, body: { start_date: startIso } });
  const park = await api(`/api/trips/code/${code}/items`, {
    method: 'POST', token: OWN.token,
    body: { day_number: 2, time_label: '16:00', title: 'פארק וילה בורגזה', category: 'טבע' },
  });
  try {
    await page.route('https://api.open-meteo.com/v1/forecast**', (route) => {
      const time = [], code = [], max = [], min = [], pp = [];
      for (let i = 0; i < 16; i++) {
        const d = iso(new Date(Date.now() + i * 86400e3));
        const wet = d === iso(new Date(start.getTime() + 86400e3)); // the trip's day 2
        time.push(d); code.push(wet ? 63 : 1); max.push(wet ? 12 : 16); min.push(wet ? 8 : 9); pp.push(wet ? 90 : 5);
      }
      route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ daily: { time, weather_code: code, temperature_2m_max: max, temperature_2m_min: min, precipitation_probability_max: pp } }) });
    });
    await page.reload({ waitUntil: 'domcontentloaded' });
    // the day view shows one day at a time: go to day 2 (the list shows them all)
    const d2 = page.locator('.cds-btn[data-day="2"], .day-block[data-day="2"]').first();
    await d2.waitFor({ timeout: 20_000 });
    if (await page.locator('.cds-btn[data-day="2"]').count()) { await page.locator('.cds-btn[data-day="2"]').click(); await sleep(500); }
    const line = page.locator('.rain-line').first();
    try { await line.waitFor({ timeout: 15_000 }); } catch (e) {
      await shot('no-line');
      const w = await page.evaluate(() => [...document.querySelectorAll('.day-weather')].map((x) => x.textContent.trim()).join(' | '));
      throw new Error(`no rain line; day chips: ${w}`);
    }
    const head = line.locator('xpath=..');
    await head.scrollIntoViewIfNeeded();
    await sleep(800);
    // before: the same day as it was until today — the chip, and no line under it
    await page.evaluate(() => document.querySelectorAll('.rain-line').forEach((el) => { el.style.display = 'none'; }));
    await shot('before');
    await page.evaluate(() => document.querySelectorAll('.rain-line').forEach((el) => { el.style.display = ''; }));
    await sleep(200); await shot('line', { check: true });
    await line.locator('.rain-act').click();
    await page.locator('.rain-line.is-done').first().waitFor({ timeout: 12_000 });
    await sleep(600); await shot('swapped');
    await page.locator('.rain-line.is-done .rain-act').click();
    if (await page.locator('.cds-btn[data-day="2"]').count()) { await page.locator('.cds-btn[data-day="2"]').click(); await sleep(400); }
    await page.locator('.rain-line:not(.is-done)').first().waitFor({ timeout: 12_000 });
    await sleep(600); await shot('undone');
  } finally {
    await api(`/api/trips/code/${code}/items/${park.id}`, { method: 'DELETE', token: OWN.token }).catch(() => {});
    await api(`/api/trips/code/${code}/dates`, { method: 'PUT', token: OWN.token, body: { start_date: oldStart } }).catch(() => {});
    await page.unroute('https://api.open-meteo.com/v1/forecast**').catch(() => {});
  }
}

async function weatherTowns(page, shot) {
  const iso = (n) => new Date(Date.now() + n * 86400e3).toISOString().slice(0, 10);
  const towns = [
    { he: 'פלרמו', q: 'Palermo, Sicily, Italy', lat: 38.1142, lon: 13.3561, stops: [['קתדרלת פלרמו', 'Palermo Cathedral', 38.1143, 13.3561], ['שוק בלארו', 'Ballaro Market', 38.1118, 13.3608]] },
    { he: 'רומא', q: 'Rome, Italy', lat: 41.9028, lon: 12.4964, stops: [['קולוסיאום', 'Colosseum', 41.8902, 12.4922], ['הפנתיאון', 'Pantheon', 41.8986, 12.4769]] },
    { he: 'מילאנו', q: 'Milan, Italy', lat: 45.4642, lon: 9.19, stops: [['דואומו מילאנו', 'Duomo di Milano', 45.4641, 9.1919], ['מצודת ספורצסקו', 'Sforzesco Castle', 45.4705, 9.1794]] },
  ];
  const townOf = (day) => towns[Math.floor((day - 1) / 2)];
  const DAYS = 6;
  // what the forecast says of each town, asked here and not read off the page
  for (const t of towns) {
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${t.lat}&longitude=${t.lon}&daily=temperature_2m_max&timezone=auto&forecast_days=16`);
    if (!r.ok) throw new Error(`open-meteo ${r.status}`);
    const d = (await r.json()).daily;
    t.max = Object.fromEntries(d.time.map((x, i) => [x, d.temperature_2m_max[i]]));
  }
  const dest = (t) => ({ name: t.he, country: 'איטליה', query: t.q, lat: t.lat, lon: t.lon });
  const shapes = [
    { tag: 'one-destination', destinations: [{ name: 'איטליה', country: 'איטליה', query: 'Italy', lat: 42.8, lon: 12.8 }], area: () => 'איטליה' },
    { tag: 'three-destinations', destinations: towns.map(dest), area: (t) => t.he },
  ];
  const wrong = [];
  for (const sh of shapes) {
    const items = [];
    for (let day = 1; day <= DAYS; day++) {
      const t = townOf(day);
      t.stops.forEach(([title, en, lat, lon], i) => items.push({ day_number: day, time_label: i ? '15:00' : '10:00', title, category: 'היסטוריה', area: sh.area(t), lat, lon, place_query: `${en}, ${t.q}` }));
    }
    const trip = await api('/api/trips', { method: 'POST', token: OWN.token, body: { title: 'בדיקת מזג אוויר', destination: sh.destinations.map((x) => x.name).join(' · '), country: 'איטליה', destinations: sh.destinations, days: DAYS, draft: true, start_date: iso(1), end_date: iso(DAYS), items } });
    extraTrips.push(trip.id);
    const asked = new Set();
    const onReq = (q) => { const m = q.url().match(/api\.open-meteo\.com\/v1\/forecast\?latitude=([\d.-]+)&longitude=([\d.-]+)/); if (m) asked.add(`${(+m[1]).toFixed(1)},${(+m[2]).toFixed(1)}`); };
    page.on('request', onReq);
    await page.goto(`${BASE}/trip/${trip.share_code}`, { waitUntil: 'domcontentloaded' });
    await page.locator('.day-weather').first().waitFor({ timeout: 25_000 });
    await sleep(3500); // the towns settle, and the forecast is asked again if they moved
    for (let day = 1; day <= DAYS; day++) {
      const btn = page.locator(`.cds-btn[data-day="${day}"]`).first();
      if (await btn.count()) { await btn.click(); await sleep(900); }
      const text = await page.evaluate((n) => {
        const badge = [...document.querySelectorAll('.day-badge')].find((b) => b.getClientRects().length && b.textContent.trim() === `יום ${n}`);
        const info = badge && badge.parentElement.nextElementSibling; // the chips' row under the head
        const chip = info && info.matches('.day-info') && info.querySelector('.day-weather');
        return chip ? chip.textContent.trim() : '';
      }, day);
      const m = text.match(/(-?\d+)\s*°/);
      const shown = m ? +m[1] : null;
      const off = (t) => Math.abs(shown - t.max[iso(day)]);
      const own = townOf(day);
      const near = towns.slice().sort((x, y) => off(x) - off(y))[0];
      const ok = shown != null && off(own) <= 2;
      const line = `${sh.tag} day ${day} ${iso(day)} ${own.he}: shown ${shown == null ? 'nothing' : `${shown}°`}, forecast ${towns.map((t) => `${t.he} ${t.max[iso(day)]}`).join(' / ')}`;
      console.log(`  ${ok ? 'ok   ' : 'WRONG'} ${line}`);
      if (!ok) wrong.push(`${line}${shown == null ? '' : `, nearest ${near.he}`}`);
      if (day % 2 === 0) await shot(`${sh.tag}-day${day}`);
    }
    page.off('request', onReq);
    console.log(`  ${sh.tag}: the page asked for ${[...asked].join(' | ')}`);
    const strip = await page.evaluate(() => [...document.querySelectorAll('#weather-row .weather-day')].map((d) => d.textContent.replace(/\s+/g, ' ').trim()).join(' | '));
    console.log(`  ${sh.tag}: strip ${strip}`);
  }
  if (wrong.length) throw new Error(wrong.join(' ; '));
}

// "בכל הימים אי אפשר לדעת מה באיזה מדינה" (Ofir, Dec 23 2026): on a trip of the walk's own
// through Thailand, Laos and Vietnam, each day of "כל הימים" sits under its country and names
// its town, the heading stays while its days pass, and a day moved by hand is counted again.
async function landsWalk(page, shot) {
  const iso = (n) => new Date(Date.now() + n * 86400e3).toISOString().slice(0, 10);
  const P = {
    bkk: ['תאילנד', [['וואט פו', 'Wat Pho, Bangkok, Thailand', 13.7465, 100.493], ['שוק צ׳אטוצ׳אק', 'Chatuchak Weekend Market, Bangkok, Thailand', 13.7999, 100.5506]]],
    cnx: ['תאילנד', [['דוי סוטפ', 'Wat Phra That Doi Suthep, Chiang Mai, Thailand', 18.8049, 98.9217], ['העיר העתיקה', 'Wat Chedi Luang, Chiang Mai, Thailand', 18.787, 98.9866]]],
    lpq: ['לאוס', [['מפלי קואנג סי', 'Kuang Si Waterfall, Luang Prabang, Laos', 19.7493, 101.9921], ['הר פוסי', 'Mount Phousi, Luang Prabang, Laos', 19.8903, 102.137]]],
    vte: ['לאוס', [['פה תאט לואנג', 'Pha That Luang, Vientiane, Laos', 17.9766, 102.6365], ['פאטוסאי', 'Patuxai, Vientiane, Laos', 17.9706, 102.6187]]],
    han: ['וייטנאם', [['אגם הואן קיאם', 'Hoan Kiem Lake, Hanoi, Vietnam', 21.0288, 105.8522], ['מקדש הספרות', 'Temple of Literature, Hanoi, Vietnam', 21.0293, 105.8355]]],
    hoi: ['וייטנאם', [['הגשר היפני', 'Japanese Covered Bridge, Hoi An, Vietnam', 15.8771, 108.326], ['חוף אן באנג', 'An Bang Beach, Hoi An, Vietnam', 15.9139, 108.3405]]],
  };
  // day 5 is free; 6 and 9 cross a border
  const plan = ['bkk', 'bkk', 'cnx', 'cnx', null, 'lpq', 'lpq', 'vte', 'han', 'han', 'hoi', 'hoi'];
  const LANDS = ['תאילנד', 'תאילנד', 'תאילנד', 'תאילנד', 'תאילנד', 'לאוס', 'לאוס', 'לאוס', 'וייטנאם', 'וייטנאם', 'וייטנאם', 'וייטנאם'];
  const items = [];
  plan.forEach((k, i) => {
    const day = i + 1;
    if (day === 6) items.push({ day_number: 6, time_label: '08:00', title: 'טיסה מצ׳יאנג מאי ללואנג פרבאנג', category: 'נסיעה', area: 'לאוס' });
    if (day === 9) items.push({ day_number: 9, time_label: '08:00', title: 'טיסה מוויינטיאן להאנוי', category: 'נסיעה', area: 'וייטנאם' });
    if (k) P[k][1].forEach(([title, place_query, lat, lon], j) => items.push({ day_number: day, time_label: j ? '17:00' : '13:00', title, category: j ? 'תרבות' : 'אטרקציה', area: P[k][0], place_query, lat, lon }));
  });
  const dests = [['תאילנד', 'Thailand', 15.49, 101.41], ['לאוס', 'Laos', 19.6, 102.56], ['וייטנאם', 'Vietnam', 16.5, 107.6]].map(([name, query, lat, lon]) => ({ name, country: name, query, lat, lon }));
  const trip = await api('/api/trips', { method: 'POST', token: OWN.token, body: { title: 'בדיקה: שלוש מדינות', destination: 'תאילנד · לאוס · וייטנאם', country: 'תאילנד, לאוס, וייטנאם', destinations: dests, days: plan.length, draft: true, start_date: iso(40), end_date: iso(39 + plan.length), items } });
  extraTrips.push(trip.id);
  const bad = [];
  const expect = (ok, what) => { console.log(`  ${ok ? 'ok   ' : 'WRONG'} ${what}`); if (!ok) bad.push(what); };
  await page.goto(`${BASE}/trip/${trip.share_code}`, { waitUntil: 'domcontentloaded' });
  await page.locator('.cal-day-list').first().waitFor({ timeout: 25_000 });
  await sleep(5000); // the towns' names, the photos
  await shot('day-1', { check: true });
  const chip = () => page.evaluate(() => document.querySelector('.day-place')?.textContent.replace(/\s+/g, ' ').trim() || '');
  expect(/תאילנד/.test(await chip()), `day 1 head: ${await chip()}`);
  await page.locator('.cds-btn[data-day="6"]').click(); await sleep(1200);
  expect(/לאוס/.test(await chip()), `day 6 head: ${await chip()}`);
  await shot('day-6', { check: true });

  await page.locator('#view-toggle button[data-v="days"]').click();
  await page.locator('.dv-row').first().waitFor({ timeout: 8000 });
  await sleep(2500);
  const top = (y = 150) => page.evaluate((yy) => { const l = document.querySelector('.dv-list'); scrollBy({ top: l.getBoundingClientRect().top - yy, behavior: 'instant' }); }, y);
  await top(); await sleep(700);
  await shot('list', { check: true });
  const read = () => page.$$eval('.dv-row', (rs) => rs.map((r) => ({ d: +r.dataset.day, land: r.closest('.dv-land')?.querySelector('b')?.textContent || '', line: r.querySelector('.dv-meta').textContent, city: r.querySelector('.dv-city')?.textContent || '' })));
  let rows = await read();
  rows.forEach((r, i) => expect(r.land === LANDS[i] && !!r.city && !/[A-Za-z]/.test(r.city), `day ${r.d} (${LANDS[i]}): under "${r.land}", ${r.line}`));
  expect((await page.locator('.dv-land').count()) === 3, 'three countries, three headings');
  // the two days in each town hold the same two sights, and still have a name each
  const names = await page.$$eval('.dv-row [data-day-name]', (ns) => ns.map((n) => (n.tagName === 'INPUT' ? n.value : n.textContent).trim()));
  expect(names.length === plan.length && names.every((n, i) => !i || !n || n !== names[i - 1]), `neighbouring days, different names: ${names.join(' | ')}`);
  // the heading stays, under the header, while its days pass
  for (const d of [4, 7, 11]) {
    await page.evaluate((n) => { const r = document.querySelector(`.dv-row[data-day="${n}"]`); scrollBy({ top: r.getBoundingClientRect().top - 190, behavior: 'instant' }); }, d);
    await sleep(600);
    const seen = await page.evaluate((want) => {
      const hd = document.querySelector('.site-header').getBoundingClientRect();
      const h = [...document.querySelectorAll('.dv-land-head')].find((x) => x.querySelector('b').textContent === want);
      if (!h) return 'no heading';
      const b = h.getBoundingClientRect();
      const el = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
      return b.top >= hd.bottom - 1 && b.bottom < innerHeight - 100 && h.contains(el) ? '' : `at ${Math.round(b.top)}, header ends ${Math.round(hd.bottom)}`;
    }, LANDS[d - 1]);
    expect(!seen, `scrolled to day ${d}: ${LANDS[d - 1]} on screen${seen ? ` (${seen})` : ''}`);
    await shot(`scrolled-day${d}`, { check: true });
  }
  // the country's days, from its heading (Ofir, Dec 23: "כאילו את הכמות ימים"): one more, one
  // less where every day is full, and back
  const stay = (name) => page.locator('.dv-land', { hasText: name }).first();
  const count = async () => (await page.$$eval('.dv-stay-n', (ns) => ns.map((n) => n.textContent.trim()))).join(', ');
  const undo = async () => { await page.locator('.tm-undo .tu-act').click(); await sleep(2500); };
  await page.evaluate(() => { const r = document.querySelector('.dv-row[data-day="6"]'); scrollBy({ top: r.getBoundingClientRect().top - 200, behavior: 'instant' }); }); await sleep(400);
  await stay('לאוס').locator('[data-step="1"]').click();
  await page.locator('.tm-undo.in').waitFor({ timeout: 15_000 }); await sleep(900);
  expect((await count()) === '5 ימים, 4 ימים, 4 ימים', `one more day in Laos: ${await count()}; ${await page.locator('.tm-undo .tu-txt').innerText()}`);
  await shot('stay-more', { check: true });
  await undo();
  expect((await count()) === '5 ימים, 3 ימים, 4 ימים', `undone: ${await count()}`);
  await stay('לאוס').locator('[data-step="-1"]').click();
  await page.locator('.tm-undo.in').waitFor({ timeout: 15_000 }); await sleep(900);
  expect((await count()) === '5 ימים, 2 ימים, 4 ימים', `one less in Laos: ${await count()}; ${await page.locator('.tm-undo .tu-txt').innerText()}`);
  await shot('stay-less', { check: true });
  await undo();
  rows = await read();
  expect(rows.length === 12 && rows.every((r, i) => r.land === LANDS[i]), `all back: ${await count()}`);
  // an open day keeps its place
  await page.locator('.dv-row[data-day="7"] .dv-open').click(); await sleep(900);
  await page.locator('.dv-row[data-day="10"] .dv-open').click(); await sleep(900);
  expect((await page.locator('.dv-row.open').count()) === 1, 'one open day at a time, across countries');
  await shot('open-day', { check: true });
  await page.locator('.dv-row[data-day="10"] .dv-open').click(); await sleep(600);
  // a day dragged over the border: day 8 (Vientiane) goes in between the days in Hanoi
  await page.evaluate(() => { const r = document.querySelector('.dv-row[data-day="8"]'); scrollBy({ top: r.getBoundingClientRect().top - 200, behavior: 'instant' }); }); await sleep(500);
  const g = await page.locator('.dv-row[data-day="8"] .dv-grip').boundingBox();
  const t = await page.locator('.dv-row[data-day="9"]').boundingBox();
  if (g && t) {
    const x = g.x + g.width / 2, y = g.y + g.height / 2;
    await page.mouse.move(x, y); await page.mouse.down(); await sleep(400);
    for (let i = 1; i <= 12; i++) { await page.mouse.move(x, y + (t.y + t.height / 2 - y) * i / 12); await sleep(25); }
    await shot('dragging');
    await page.mouse.up(); await sleep(1500);
    rows = await read();
    const got = rows.map((r) => r.land).join(' ');
    const want = [...LANDS.slice(0, 7), 'וייטנאם', 'לאוס', 'וייטנאם', 'וייטנאם', 'וייטנאם'].join(' ');
    expect(got === want, `after the drag: ${got}`);
    await shot('day-moved', { check: true });
  }
  // the map says it too: a flag where each country begins, and one on every day's card
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await sleep(400);
  await tapGL(page);
  await page.locator('#view-toggle button[data-v="map"]').click();
  await sleep(5000);
  await page.locator('#map-days .map-day[data-day="7"]').click(); await sleep(1500);
  const corner = () => page.evaluate(() => document.getElementById('map-caption').textContent);
  expect(/לאוס/.test(await corner()), `the map on day 7 says: ${await corner()}`);
  await shot('map-day', { check: true });
  await page.locator('#map-days .map-day[data-day="0"]').click(); await sleep(2500);
  const flags = await page.evaluate(() => [document.querySelectorAll('#map-days .md-land').length, document.querySelectorAll('#map-strip .md-land').length]);
  expect(flags[0] >= 3 && flags[1] >= 10, `flags on the map: ${flags[0]} in the days' row, ${flags[1]} on the cards`);
  const at = await page.evaluate(() => { const c = document.querySelector('#map-strip .map-daycard').getBoundingClientRect(); return Math.round(innerWidth - c.right); });
  expect(at >= 0 && at < 30, `the strip of all the days starts at the first (${at}px from the edge)`);
  // "הטקסט על המפה": the trip's towns are named in Hebrew, each once, and an arrow says which
  // way it goes from one to the next
  // (they fade in, and on a busy machine later than the picture above)
  await page.waitForFunction(() => {
    const gl = window.__gl && window.__gl.getMaplibreMap();
    return !gl || new Set(gl.queryRenderedFeatures({ layers: ['trip-towns'] }).map((f) => f.properties.name)).size >= 6;
  }, null, { timeout: 10_000 }).catch(() => {});
  const named = await page.evaluate(() => {
    const gl = window.__gl && window.__gl.getMaplibreMap(); if (!gl) return null;
    const of = (id) => [...new Set(gl.queryRenderedFeatures({ layers: [id] }).map((f) => f.properties.name))];
    const src = gl.querySourceFeatures('omt', { sourceLayer: 'place' });
    return { towns: of('trip-towns'), rtl: maplibregl.getRTLTextPluginStatus(), zoom: +gl.getZoom().toFixed(1), he: `${new Set(src.filter((f) => f.properties['name:he']).map((f) => f.id || f.properties.name)).size}/${new Set(src.map((f) => f.id || f.properties.name)).size}`, others: gl.queryRenderedFeatures({ layers: ['city', 'country'] }).map((f) => f.properties['name:he'] || `(${f.properties.name})`).join(', ') };
  });
  console.log(`  names: ${JSON.stringify(named)}`);
  expect(named && named.towns.length === 6 && named.towns.every((n) => /[\u05d0-\u05ea]/.test(n)), `the six towns are named in Hebrew: ${named && named.towns}`);
  const ways = await page.evaluate(() => [...document.querySelectorAll('#trip-map .map-hop-wrap')].filter((e) => e.style.display !== 'none').length);
  expect(ways === 6, `the way from town to town, six of them once day 8 was moved: ${ways}`);
  console.log(`  glyphs: ${await page.evaluate(() => Promise.all(['Noto Sans Bold', 'Noto Sans Regular'].map((f) => fetch(`https://tiles.openfreemap.org/fonts/${f}/1280-1535.pbf`).then((r) => r.arrayBuffer()).then((b) => `${f} ${b.byteLength}`))).then(String))}`);
  await shot('map', { check: true });
  for (const st of ['light', 'satellite']) { await page.locator('#map-btn-layers').click().catch(() => {}); await sleep(400); await page.locator(`[data-style="${st}"]:is(button)`).first().click().catch(() => {}); await sleep(4000); await shot(`map-${st}`); expect(await page.evaluate(() => document.getElementById('page-map').dataset.base) === 'vector', `the ${st} map is drawn, not the fallback`); }
  await page.locator('#map-btn-layers').click().catch(() => {}); await sleep(400); await page.locator('[data-style="night"]:is(button)').first().click().catch(() => {}); await sleep(1500);

  // one country: no headings and no flags, only the town of each day
  const one = await api('/api/trips', { method: 'POST', token: OWN.token, body: { title: 'בדיקה: מדינה אחת', destination: 'תאילנד', country: 'תאילנד', destinations: dests.slice(0, 1), days: 4, draft: true, start_date: iso(40), end_date: iso(43), items: items.filter((it) => it.day_number <= 4) } });
  extraTrips.push(one.id);
  await page.goto(`${BASE}/trip/${one.share_code}`, { waitUntil: 'domcontentloaded' });
  await page.locator('.cal-day-list').first().waitFor({ timeout: 25_000 });
  await page.locator('#view-toggle button[data-v="days"]').click();
  await page.locator('.dv-row').first().waitFor({ timeout: 8000 });
  await sleep(4000);
  await top(); await sleep(700);
  rows = await read();
  expect(!rows.some((r) => r.land) && !(await page.locator('.dv-land-head, .cds-land').count()), 'one country: no country headings');
  expect(rows.every((r) => r.city), `one country, two towns: ${rows.map((r) => r.city).join(', ')}`);
  await shot('one-country', { check: true });
  if (bad.length) throw new Error(bad.join(' ; '));
}

// the map under the pins, kept where a scene can ask it what it names
const tapGL = (page) => page.evaluate(() => { let make; Object.defineProperty(L, 'maplibreGL', { configurable: true, get: () => make, set: (v) => { make = (o) => (window.__gl = v(o)); } }); });

const MAP_TAB = '#view-toggle button[data-v="map"]';
// what a person can see and touch on the map: every control and card in view is on top where
// it stands, and the dock covers none of them
const mapState = (page) => page.evaluate(() => {
  const m = document.getElementById('page-map');
  const vis = (e) => e && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
  const covered = [];
  if (vis(m)) {
    for (const e of m.querySelectorAll('.map-back, .map-day, .map-ctl .map-btn, .map-stop, .map-detail .btn, .map-detail .md-step')) {
      if (!vis(e)) continue;
      const b = e.getBoundingClientRect(); const x = b.left + b.width / 2, y = b.top + b.height / 2;
      const row = e.closest('.map-days, .map-strip'); const rb = row && row.getBoundingClientRect();
      if (x < 4 || x > innerWidth - 4 || (rb && (x < rb.left + 2 || x > rb.right - 2))) continue; // scrolled off its own row
      const at = document.elementFromPoint(x, y);
      if (!at || !(e.contains(at) || (e.closest('.map-days, .map-strip') || e).contains(at))) covered.push(`${e.className}@${Math.round(x)},${Math.round(y)} under ${at ? at.id || at.className : 'nothing'}`);
    }
  }
  const strip = document.getElementById('map-strip'), dock = document.getElementById('action-bar');
  return {
    open: !!vis(m), day: +(document.querySelector('#map-days .map-day.active') || { dataset: { day: -1 } }).dataset.day,
    pins: document.querySelectorAll('#trip-map .map-dot').length, covered,
    gap: vis(strip) && vis(dock) ? Math.round(dock.getBoundingClientRect().top - strip.getBoundingClientRect().bottom) : null,
    base: m.dataset.base || '', listDay: +(document.querySelector('.cds-btn.active') || { dataset: { day: 0 } }).dataset.day,
    view: (document.querySelector('#view-toggle button.active') || { dataset: {} }).dataset.v, y: Math.round(scrollY), hash: location.hash,
    tab: (document.querySelector('.action-bar .is-active') || {}).id || '',
  };
});
const judge = () => { const bad = []; return { bad, expect: (ok, what) => { console.log(`  ${ok ? 'ok   ' : 'WRONG'} ${what}`); if (!ok) bad.push(what); }, end: () => { if (bad.length) throw new Error(bad.join(' ; ')); } }; };

// the runner draws the map in software and answers late: wait for it, and say how long it took
const gone = async (page, sel = '#page-map') => { const t = Date.now(); await page.locator(sel).first().waitFor({ state: 'hidden', timeout: 12_000 }).catch(() => {}); console.log(`  ${sel} gone after ${Date.now() - t}ms`); };

async function mapWalk(page, shot) {
  const { expect, end } = judge();
  const early = await page.evaluate(() => performance.getEntriesByType('resource').map((r) => r.name).filter((n) => /leaflet-maplibre-gl|map-style\.js|tiles\.openfreemap/.test(n)).length);
  expect(!early, `nothing of the map is fetched before the tap (${early} files)`);
  await page.locator('.cal-day-list').first().waitFor({ timeout: 20_000 });
  const first = await page.evaluate(() => { const c = document.querySelector('.cal-devt'), d = document.getElementById('action-bar'), s = document.querySelector('#view-toggle .view-seg'); return { stop: Math.round(c.getBoundingClientRect().top), dock: Math.round(d.getBoundingClientRect().top), seg: Math.round(s.getBoundingClientRect().width), over: s.scrollWidth - s.clientWidth }; });
  expect(first.stop < first.dock - 20, `the first stop starts on the first screen: ${JSON.stringify(first)}`);
  await shot('first-screen', { check: true });
  // day 2, read half way down
  await page.locator('.cds-btn[data-day="2"]').click(); await sleep(900);
  await page.evaluate(() => scrollTo({ top: 420, behavior: 'instant' })); await sleep(500);
  const was = await mapState(page);
  await page.evaluate((q) => { const b = document.querySelector(q); const o = { bubbles: true, pointerType: 'touch', isPrimary: true }; b.dispatchEvent(new PointerEvent('pointerdown', o)); b.dispatchEvent(new PointerEvent('pointerup', o)); b.click(); }, MAP_TAB);
  await sleep(60); await shot('open-60ms'); await sleep(90); await shot('open-150ms');
  await sleep(4500);
  let s = await mapState(page);
  expect(s.open && s.day === 2 && s.pins > 0, `one tap: the map is up on day 2 with ${s.pins} pins: ${JSON.stringify(s)}`);
  expect(!s.covered.length, `nothing covered: ${s.covered.join(' | ')}`);
  expect(s.gap >= 0, `the strip ends ${s.gap}px above the dock`);
  expect(s.tab === 'itinerary-btn', `the dock says ${s.tab}`);
  await shot('map', { check: true });
  // a pin → its panel → the stop's sheet → the map again
  await page.locator('#trip-map .map-dot-wrap').first().click(); await sleep(900);
  s = await mapState(page);
  expect(await page.locator('#map-detail').isVisible(), 'a pin brings up its stop'); expect(!s.covered.length, `nothing covered over the stop: ${s.covered.join(' | ')}`);
  await shot('stop', { check: true });
  await page.locator('#map-detail .md-open').click(); await sleep(900);
  expect(await page.locator('#stop-modal.open').isVisible(), 'and its sheet'); await shot('sheet');
  await page.goBack(); await gone(page, '#stop-modal.open');
  expect(!(await page.locator('#stop-modal.open').count()) && (await mapState(page)).open, 'back from the sheet is the map');
  await page.locator('#map-detail .md-close').click(); await sleep(400);
  // a tab from the map, and back to it
  const strip = () => page.evaluate(() => [...document.querySelectorAll('#map-strip .map-stop')].map((e) => +getComputedStyle(e).opacity));
  await page.locator('#hotels-btn').click(); await sleep(900);
  expect(await page.locator('#page-hotels').isVisible(), 'a tab opens over the map'); await shot('hotels-over-map');
  await page.goBack(); await sleep(900);
  s = await mapState(page); expect(s.open && s.day === 2, 'back from it is the map, on the same day');
  // מסלול: the itinerary as it was left
  await page.locator('#itinerary-btn').click(); const leaving = await strip(); await sleep(150); await shot('close-150ms'); await gone(page);
  expect(leaving.every((o) => o > .5), `the cards leave with the map: ${leaving}`); await sleep(500);
  s = await mapState(page);
  expect(!s.open && s.listDay === 2 && s.view === 'day' && Math.abs(s.y - was.y) < 3, `back where it was (day ${was.listDay}, ${was.y}px): day ${s.listDay}, ${s.y}px, ${s.view}, "${s.hash}"`);
  // a day picked on the map is the day the itinerary shows
  await page.evaluate(() => scrollTo({ top: 420, behavior: 'instant' })); await page.evaluate((q) => document.querySelector(q).click(), MAP_TAB); await sleep(1200);
  await page.locator('#map-days .map-day[data-day="3"]').click(); // the line is one piece whenever the map stands still, also when it lands mid-draw
  const torn = await page.evaluate(() => new Promise((done) => {
    let bad = 0; const t0 = performance.now(); let still = 0; let last = '';
    const look = () => {
      const p = document.querySelector('#trip-map path.route-line'); const d = p ? p.getAttribute('d') : '';
      if (d && d === last) still++; else still = 0; last = d;
      const dash = p && parseFloat(p.style.strokeDasharray); // the dash is its own length, or none
      if (p && still > 2 && dash && Math.abs(dash - p.getTotalLength()) > 3) bad++;
      if (performance.now() - t0 < 2500) requestAnimationFrame(look); else done(bad);
    };
    look();
  }));
  expect(!torn, `the route is never in pieces (${torn} frames)`); await shot('day-3');
  await page.locator('.map-back').click(); await gone(page); await sleep(400);
  s = await mapState(page); expect(!s.open && s.listDay === 3, `day 3 picked on the map: the itinerary is on day ${s.listDay}`);
  expect(await page.evaluate(() => { const r = document.querySelector('.cal-day-strip').getBoundingClientRect(); return r.top > 0 && r.top < 300; }), 'and starts at its head');
  await shot('back-on-day-3', { check: true });
  // from all the days: all of them
  await page.locator('#view-toggle button[data-v="days"]').click(); await sleep(900);
  await page.evaluate(() => scrollTo({ top: 300, behavior: 'instant' })); await sleep(300);
  const y = await page.evaluate(() => Math.round(scrollY));
  await page.locator(MAP_TAB).click(); await sleep(3000);
  s = await mapState(page); expect(s.day === 0, `from כל הימים the whole trip: day ${s.day}`); await shot('all-days', { check: true });
  await page.goBack(); await gone(page); await sleep(500);
  s = await mapState(page); expect(!s.open && s.view === 'days' && Math.abs(s.y - y) < 3, `back to כל הימים at ${y}px: ${s.view} at ${s.y}px`);
  // a reload on the map lands on the map
  await page.locator(MAP_TAB).click(); await sleep(800); await page.reload({ waitUntil: 'load' }); await sleep(5000);
  s = await mapState(page); expect(s.open && s.pins > 0, `a reload on #map: ${JSON.stringify(s)}`);
  await page.locator('.map-back').click(); await gone(page); await sleep(400);
  expect(!(await mapState(page)).open, 'and its way back works');
  end();
}

// one look at the map as anyone has it: open, uncovered, and closed again
async function mapLook(page, shot) {
  const { expect, end } = judge();
  await page.locator('.cal-day-list, .dv-list').first().waitFor({ timeout: 20_000 });
  await shot('first-screen', { check: true });
  await page.locator(MAP_TAB).click(); await sleep(6000);
  const s = await mapState(page);
  expect(s.open && s.pins > 0 && !s.covered.length, JSON.stringify(s));
  await shot('map', { check: true });
  await page.locator('#trip-map .map-dot-wrap').first().click(); await sleep(900); await shot('stop');
  await page.locator('.map-back').click(); await gone(page); await sleep(400);
  expect(!(await mapState(page)).open, 'closed');
  end();
}

async function mapWide(page, shot) {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.reload({ waitUntil: 'load' });
  await mapLook(page, shot);
}

// the trips a map finds hard: none of the stops has a place, no stops at all, one day; and
// the switch with all its four views on the narrowest phone
async function mapOdd(page, shot) {
  const { expect, end } = judge();
  const iso = (n) => new Date(Date.now() + n * 86400e3).toISOString().slice(0, 10);
  const rome = [{ name: 'רומא', country: 'איטליה', query: 'Rome', lat: 41.9, lon: 12.49 }];
  const stop = (day_number, title, x = {}) => ({ day_number, time_label: '10:00', title, category: 'אוכל', ...x });
  const make = async (title, body) => { const t = await api('/api/trips', { method: 'POST', token: OWN.token, body: { title, destination: 'רומא', country: 'איטליה', destinations: rome, draft: true, ...body } }); extraTrips.push(t.id); return t.share_code; };
  const cases = [
    ['unplaced', await make('בדיקה: בלי מיקום', { days: 2, items: [stop(1, 'ארוחת בוקר נחמדה'), stop(1, 'זמן חופשי'), stop(2, 'קפה של בוקר')] })],
    ['empty', await make('בדיקה: בלי תחנות', { days: 3, items: [] })],
    ['one-day', await make('בדיקה: יום אחד', { days: 1, items: [stop(1, 'קולוסיאום', { category: 'תרבות', place_query: 'Colosseum, Rome', lat: 41.8902, lon: 12.4922 }), stop(1, 'צהריים')] })],
    ['long', await make('בדיקה: תשעה ימים', { days: 9, start_date: iso(40), end_date: iso(48), items: [stop(1, 'קולוסיאום', { category: 'תרבות', place_query: 'Colosseum, Rome', lat: 41.8902, lon: 12.4922 })] })],
  ];
  // seven towns close together, and back to the first: every one is named, none over another
  const S = [['Palermo', 38.1157, 13.3615], ['Cefalù', 38.0387, 14.0229], ['Agrigento', 37.2906, 13.5868], ['Ragusa', 36.9269, 14.7255], ['Syracuse', 37.0594, 15.2933], ['Catania', 37.5023, 15.0873], ['Taormina', 37.8516, 15.2853], ['Palermo', 38.1157, 13.3615]];
  const sicily = { destination: 'סיציליה', country: 'איטליה', destinations: [{ name: 'סיציליה', country: 'איטליה', query: 'Sicily', lat: 37.6, lon: 14.1 }] };
  cases.push(['towns', await make('בדיקה: שבע ערים', { ...sicily, days: 9, start_date: iso(40), end_date: iso(48), items: [...S, S[0]].map(([n, lat, lon], i) => stop(i + 1, 'סיור בעיר העתיקה', { category: 'תרבות', area: 'סיציליה', place_query: `Old Town, ${n}, Sicily, Italy`, lat, lon })) })]);
  for (const [tag, code] of cases) {
    await page.goto(`${BASE}/trip/${code}`, { waitUntil: 'load' });
    await page.locator('.cal-day-list').first().waitFor({ timeout: 25_000 }); await sleep(1500);
    if (tag === 'long') for (const w of ENGINE === 'webkit' ? [390] : [390, 360, 320]) { // resizing takes the runner's WebKit down
      if (w !== 390) { await page.setViewportSize({ width: w, height: 844 }); await sleep(600); }
      const m = await page.evaluate(() => { const b = [...document.querySelectorAll('#view-toggle button')].filter((x) => x.offsetWidth); return { n: b.length, left: Math.round(Math.min(...b.map((x) => x.getBoundingClientRect().left))), right: Math.round(Math.max(...b.map((x) => x.getBoundingClientRect().right))), lines: Math.max(...b.map((x) => x.offsetHeight)) }; });
      expect(m.n === 4 && m.left >= 8 && m.right <= w - 8 && m.lines < 40, `four views at ${w}px: ${JSON.stringify(m)}`);
      await shot(`four-views-${w}`);
    }
    if (tag === 'towns') { await page.locator('#view-toggle button[data-v="days"]').click(); await sleep(2500); await tapGL(page); }
    await page.locator(MAP_TAB).click(); await sleep(tag === 'towns' ? 6000 : 3500);
    const s = await mapState(page);
    expect(s.open && !s.covered.length, `${tag}: ${JSON.stringify(s)}`);
    if (tag === 'towns') {
      const names = await page.evaluate(() => window.__gl ? [...new Set(window.__gl.getMaplibreMap().queryRenderedFeatures({ layers: ['trip-towns'] }).map((f) => f.properties.name))] : []);
      expect(names.length === 7 && names.every((n) => /[\u05d0-\u05ea]/.test(n)), `seven towns named in Hebrew: ${names}`);
    }
    await shot(tag, { check: tag !== 'long' });
    await page.locator('.map-back').click(); await gone(page); await sleep(400);
    expect(!(await mapState(page)).open, `${tag}: closed`);
  }
  end();
}

async function openLeg(page, shot) {
  const row = page.locator('.stop-card.travel:not(.arrive)').filter({ hasText: /טיסה|→/ }).first();
  await row.waitFor({ timeout: 15_000 });
  await row.scrollIntoViewIfNeeded();
  await sleep(600);
  await shot('row-before');
  await row.click();
  const sheet = page.locator('#transit-modal.open .tr-sheet');
  await sheet.waitFor({ timeout: 6000 });
  await sleep(500); await shot('sheet', { check: true });
  await sheet.locator('.tr-num input').fill('LY 381');
  // it saves itself; the head says נשמר once the server took it (or the error, if not)
  await page.waitForFunction(() => { const t = (document.querySelector('#transit-modal .tr-state') || {}).textContent || ''; return t && !/שומר/.test(t); }, null, { timeout: 12000 }).catch(() => {});
  await sleep(300); await shot('saved');
  // a ticket: kept on this phone and sent to the trip's copy (routes/trip-files.js)
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
  await sheet.locator('input[type=file]').setInputFiles({ name: 'boarding-pass.png', mimeType: 'image/png', buffer: png });
  await page.locator('#transit-modal .tr-tik').first().waitFor({ timeout: 8000 }).catch(() => {});
  await page.waitForFunction(() => { const t = (document.querySelector('#transit-modal .tr-state') || {}).textContent || ''; return /נשמר/.test(t); }, null, { timeout: 12000 }).catch(() => {});
  await sleep(400); await shot('ticket');
  await page.locator('#transit-modal .modal-close').click();
  await sleep(1500);
  await row.scrollIntoViewIfNeeded().catch(() => {});
  await shot('row-after', { check: true });
  // another phone: nothing on this one, so the ticket has to come from the trip's copy
  await page.evaluate((n) => new Promise((r) => { const q = indexedDB.deleteDatabase(n); q.onsuccess = q.onerror = q.onblocked = () => r(); }), 'tripmaker-docs').catch(() => {});
  await page.reload(); await sleep(2500);
  const again = page.locator('.stop-card.travel:not(.arrive)').filter({ hasText: /→/ }).first();
  await again.scrollIntoViewIfNeeded().catch(() => {});
  await again.click();
  await page.locator('#transit-modal.open .tr-tik').first().waitFor({ timeout: 10000 }).catch(() => {});
  await sleep(500); await shot('other-phone', { check: true });
}

async function openShare(page, shot) {
  // sharing sits behind the trip's ⚙ (trip-tabs.js: aria-label "פעולות לטיול: שיתוף והגדרות"),
  // an icon with no text of its own — so the label counts too
  const b = page.locator('button:visible, a:visible').filter({ hasText: /שיתוף|שתפו|לשתף/ })
    .or(page.locator('button[aria-label*="שיתוף"]:visible')).first();
  if (!(await b.count())) throw new Error('no share button visible');
  await b.click({ timeout: 4000 });
  await sleep(400); await shot('0.4s');
  await sleep(1400); await shot('1.8s', { check: true });
}

// the Home Screen app on a notched iPhone: the page is drawn under the clock (59px) and
// over the home bar (34px). No engine here can be told safe-area insets, so the page's own
// env(safe-area-inset-*) are written as those numbers in its stylesheets and inline styles
// on the way in — what Safari would compute in the installed app.
// mode 'web': the same phone in Safari, not installed. The page still runs under the clock,
// and at the bottom it runs on behind the floating address bar: the dock sits higher
// (Ofir, Dec 15: the day strip showed below the dock, behind the bar). 62px stands for that.
async function notch(ctx, page, mode) {
  const bottom = mode === 'web' ? '62px' : '34px';
  const sub = (t) => t
    .replace(/env\(\s*safe-area-inset-top\s*(,[^()]*)?\)/g, '59px')
    .replace(/env\(\s*safe-area-inset-bottom\s*(,[^()]*)?\)/g, bottom);
  try {
    await page.addInitScript(() => { window.__qaInsetTop = 59; });
    await page.route('**/*', async (route) => {
      const req = route.request();
      const kind = req.resourceType();
      if ((kind !== 'stylesheet' && kind !== 'document') || !req.url().startsWith(BASE)) return route.fallback();
      const mine = localAssets.body(req.url(), BASE);
      if (mine != null) return route.fulfill({ status: 200, contentType: kind === 'document' ? 'text/html; charset=utf-8' : 'text/css', body: sub(mine) });
      const res = await route.fetch();
      return route.fulfill({ response: res, body: sub(await res.text()) });
    });
    return null;
  } catch (e) { return `notch: ${String(e.message).split('\n')[0]}`; }
}

// The planner on a computer with no graphics card to speak of (this runner is one). On Dec 24-28
// 2026 two visitors on computers met answers of 4 to 10 seconds to a click there: the turning
// globe took the page's whole time. So: the page is used the way they used it, and every press
// has to be answered while it stands.
async function weakGpu(page, shot) {
  if (ENGINE !== 'chromium') return; // Safari's engine draws no globe on this runner
  for (const [tag, url, sel] of [['plan', '/plan', 'textarea:visible, input[type=text]:visible'], ['trip', `/trip/${VISITOR_TRIP}`, '.cds-btn']]) {
    const ctx = await page.context().browser().newContext({ viewport: { width: 1680, height: 950 }, deviceScaleFactor: 2, locale: 'he-IL', timezoneId: 'Asia/Jerusalem', colorScheme: 'dark', ...localAssets.contextOptions(), serviceWorkers: 'block' });
    try {
      await localAssets.install(ctx, BASE);
      await ctx.addInitScript(() => {
        try { localStorage.setItem('tm_analytics_optout', '1'); } catch { /* */ }
        window.__late = []; window.__gaps = [];
        for (const k of ['pointerdown', 'keydown']) addEventListener(k, (e) => window.__late.push(Math.round(performance.now() - e.timeStamp)), true);
        let last = 0; const f = (t) => { if (last) window.__gaps.push(Math.round(t - last)); last = t; requestAnimationFrame(f); }; requestAnimationFrame(f);
      });
      const pc = await ctx.newPage(); pc.setDefaultTimeout(30_000);
      await pc.goto(BASE + url, { waitUntil: 'load' });
      await sleep(9000); // the globe is up and has been turning for a while
      await pc.evaluate(() => { window.__late = []; window.__gaps = []; });
      const box = await pc.locator(sel).first().boundingBox();
      const took = [];
      for (let i = 0; i < 6; i++) {
        const t = Date.now();
        await pc.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
        if (tag === 'plan') await pc.keyboard.press(String.fromCharCode(97 + i));
        await pc.evaluate(() => 1); took.push(Date.now() - t);
        await sleep(500);
      }
      const s = await pc.evaluate(() => ({ late: window.__late, gaps: window.__gaps.sort((a, b) => b - a).slice(0, 5), flat: !!document.querySelector('.mg-stage.is-flat'), gpu: (() => { try { const g = document.createElement('canvas').getContext('webgl2'); const x = g.getExtension('WEBGL_debug_renderer_info'); return g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER); } catch { return 'none'; } })() }));
      console.log(`weak-gpu ${tag}: a press and its answer ${took.join('/')} ms, input waited ${s.late.join('/')} ms, longest frames ${s.gaps.join('/')} ms, flat ${s.flat}, ${s.gpu}`);
      await shot(`${tag}-computer`, { on: pc });
      const worst = Math.max(...took);
      if (worst > 900) throw new Error(`${tag}: a press waited ${worst} ms for its answer`);
    } finally { await ctx.close().catch(() => {}); }
  }
}

// A stranger builds a trip on the live site and watches it being built; in the middle they leave
// the build screen, and then reload the page. The days have to be there all the way, filling in,
// and the route has to land (Dec 31: it used to be a thin bar over an empty trip). A real build,
// so only when it is asked for by name; the guest and the trip are deleted.
async function watchBuild(page, shot) {
  if (!ONLY) return;
  const made = []; let asked = 0;
  page.on('request', (r) => { if (r.method() === 'POST' && r.url().endsWith('/plan/build')) asked++; });
  page.on('response', async (r) => { if (r.request().method() === 'POST' && new URL(r.url()).pathname === '/api/trips' && r.ok()) { const t = await r.json().catch(() => null); if (t) made.push(t); } });
  await page.route('**/api/auth/guest', (r) => r.continue({ headers: { ...r.request().headers(), 'x-tripmaker-test': '1' } }));
  await page.waitForFunction(() => window.PlanWizard);
  await page.evaluate(() => { PlanWizard.add({ name: 'נאפליו', country: 'יוון', cc: 'gr', lat: 37.5673, lon: 22.8016 }); PlanWizard.setDays(4); });
  await page.locator('.pc-w #ai-full').waitFor({ timeout: 15000 }); await sleep(1200);
  // (this runner's Safari engine draws that screen once a second, so the button is pressed
  // without waiting for it to hold still)
  const t0 = Date.now(); const at = () => ((Date.now() - t0) / 1000).toFixed(0);
  const told = async (sel, max) => { const end = Date.now() + max; while (Date.now() < end) { if (await page.locator(sel).count().catch(() => 0)) return true; await sleep(250); } return false; };
  try {
    await page.locator('.pc-w #ai-full').click();
    await page.waitForURL(/\/trip\//, { timeout: 20000 });
    if (await told('.bs-exit', 9000)) { await sleep(1500); await shot(`screen-${at()}s`); await page.locator('.bs-exit').evaluate((b) => b.click()).catch(() => { /* gone by itself */ }); }
    if (!(await told('.first-build .fb-day, .cal-devt[data-item]', 9000))) {
      // what stands there instead, for whoever reads this in the morning
      const now = await page.evaluate(async () => ({ html: document.documentElement.className, boot: (document.getElementById('build-boot') || {}).className, overlay: (document.querySelector('.ai-overlay') || {}).className, exit: (document.querySelector('.bs-exit') || {}).className, body: document.body.className, hash: location.hash, vis: document.visibilityState, frames: await new Promise((ok) => { let n = 0; const f = () => { n++; requestAnimationFrame(f); }; requestAnimationFrame(f); setTimeout(() => ok(n), 1000); }), run: !!FirstBuild.of(location.pathname.split('/')[2]) })).catch((e) => e.message);
      console.log(`watched build, stuck: ${JSON.stringify(now)}`); await shot('stuck');
      throw new Error('out of the build screen, and the trip is empty');
    }
    await sleep(700); await shot(`trip-${at()}s`, { check: true });
    if (!(await told('.first-build .fb-about, .cal-devt[data-item]', 15000))) throw new Error('fifteen seconds on, nothing of the trip is on the screen');
    await sleep(700); await shot(`days-${at()}s`, { check: true });
    await page.reload({ waitUntil: 'commit' });
    if (!(await told('.first-build .fb-about, .cal-devt[data-item]', 12000))) throw new Error('reloaded in the middle of the build, and the trip is empty');
    await sleep(700); await shot(`reloaded-${at()}s`, { check: true });
    if (await told('.first-build .fb-day li, .cal-devt[data-item]', 40000)) { await sleep(900); await shot(`stops-${at()}s`); }
    if (!(await told('.cal-devt[data-item]', 90000))) throw new Error('a minute and a half later there is still no route');
    const s = at(); await sleep(2500); await shot(`landed-${s}s`, { check: true });
    if (await page.locator('.first-build').count()) throw new Error('the route is here and the page still says it is being built');
    console.log(`watched build: landed at ${s}s, asked ${asked}×`);
    if (asked !== 1) throw new Error(`one build was asked for ${asked} times`);
  } finally {
    const token = await page.evaluate(() => localStorage.getItem('tripmaker_token')).catch(() => null);
    // the server finishes what it is building before the trip goes
    if (token) { await sleep(1500); await api('/api/me/delete', { method: 'POST', token, body: { confirm: true } }); }
    for (const t of made) { const r = await fetch(`${BASE}/api/trips/code/${t.share_code}`, { headers: { 'x-tripmaker-test': '1' } }); console.log(`the test trip after deleting: ${r.status}`); if (r.status !== 404) throw new Error(`the test trip is still there (${r.status})`); }
  }
}

// A long trip on a computer, planned the way a visitor does it: the country typed and picked,
// "3 שבועות" pressed, who is coming written to Tzafi, and then nothing but waiting. Every day of
// the trip has to be written. Dec 24 2026: a family's three weeks in China stopped after twelve
// days for good, because one day in the middle came back without a stop. Real builds, so only
// when asked for by name (plan-long, or one trip of it: long-china); all are deleted.
const LONG = {
  china: ['סין', 21, 'זוג + 3 מתבגרות, 15, 17 ו-19'],
  'china-two': ['סין', 21, ''],
  thailand: ['תאילנד', 30, 'משפחה עם שני ילדים, 8 ו-11'],
  italy: ['איטליה', 14, 'זוג'],
  closed: ['סין', 21, 'זוג + 3 מתבגרות, 15, 17 ו-19', true], // the page goes away once the first days are in
};
const longTrip = (names) => async function plansLong(page, shot) {
  if (!ONLY) return;
  const bad = [];
  await Promise.all(names.map(async (name, i) => {
    const [dest, days, who, leave] = LONG[name];
    await sleep(i * 4000);
    const ctx = await page.context().browser().newContext({ viewport: { width: 1536, height: 730 }, locale: 'he-IL', timezoneId: 'Asia/Jerusalem', colorScheme: 'dark', ...localAssets.contextOptions(), serviceWorkers: 'block' });
    const pc = await ctx.newPage(); pc.setDefaultTimeout(20_000);
    const made = []; let asked = 0; const snap = (tag, o) => shot(`${name}-${tag}`, { on: pc, ...o });
    try {
      await localAssets.install(ctx, BASE);
      await ctx.addInitScript(() => { try { localStorage.setItem('tm_analytics_optout', '1'); } catch { /* */ } });
      await pc.route('**/api/auth/guest', (r) => r.continue({ headers: { ...r.request().headers(), 'x-tripmaker-test': '1' } }));
      pc.on('request', (r) => { if (r.method() === 'POST' && r.url().endsWith('/plan/build')) asked++; });
      pc.on('response', async (r) => { if (r.request().method() === 'POST' && new URL(r.url()).pathname === '/api/trips' && r.ok()) { const t = await r.json().catch(() => null); if (t) made.push(t); } });
      await pc.goto(`${BASE}/plan`, { waitUntil: 'load' });
      await pc.waitForFunction(() => window.PlanWizard); await sleep(2500);
      const box = pc.locator('#f-dest-search:visible, input[aria-label="הודעה לצפי"]:visible, textarea[aria-label="הודעה לצפי"]:visible');
      await box.first().click(); await box.first().pressSequentially(dest, { delay: 90 }); await sleep(1800);
      await snap('typed');
      const sug = pc.locator('#dest-suggestions > *:visible').first();
      if (await sug.count()) await sug.click(); else await box.first().press('Enter');
      await sleep(3000);
      const chip = pc.getByRole('button', { name: days === 21 ? '3 שבועות' : days === 14 ? 'שבועיים' : 'חודש', exact: true }).locator('visible=true').first();
      if (await chip.count()) await chip.click(); else await pc.evaluate((n) => PlanWizard.setDays(n), days);
      await sleep(1500);
      if (who) { await box.last().click(); await box.last().fill(who); await box.last().press('Enter'); await sleep(7000); }
      await snap('ready');
      const t0 = Date.now(); const at = () => Math.round((Date.now() - t0) / 1000);
      await pc.locator('#ai-full:visible').first().click();
      await pc.waitForURL(/\/trip\//, { timeout: 30000 });
      const code = new URL(pc.url()).pathname.split('/')[2];
      const token = await pc.evaluate(() => localStorage.getItem('tripmaker_token'));
      for (const t of made) LIVE.set(t.id, token); // a stopped job still deletes them
      // the moment the first days land, half a second at a time: never a screen with nothing on it
      const moves = []; pc.on('framenavigated', (f) => { if (f === pc.mainFrame()) moves.push(`${at()}s ${new URL(f.url()).pathname}${new URL(f.url()).hash}`); });
      const landing = async () => {
        for (let k = 0; k < 12; k++) {
          const has = await pc.evaluate(() => ({ text: document.body ? document.body.innerText.trim().length : 0, html: document.documentElement.className, ready: document.readyState, boot: !!document.getElementById('build-boot'), overlay: (document.querySelector('.ai-overlay') || {}).className || '', loader: (document.getElementById('trip-loader') || {}).className ?? 'none' })).catch((e) => ({ gone: e.message.slice(0, 60) }));
          await snap(`first-days-${k}`); console.log(`landing ${name} ${k} at ${at()}s: ${JSON.stringify(has)}`); await sleep(500);
        }
        console.log(`moves of ${name}: ${moves.join(' | ')}`);
      };
      const line = []; let full = new Set(); let quiet = 0; let said = '';
      while (at() < 420) {
        if (names.length === 1 && !line.length) { // the wait itself, as it looks every two seconds
          const look = await pc.evaluate(() => { const o = document.querySelector('.ai-overlay'); const b = document.querySelector('.bs'); const c = (e) => (e ? `${e.className} ${getComputedStyle(e).opacity} ${getComputedStyle(e).visibility} ${Math.round(e.getBoundingClientRect().top)}/${Math.round(e.getBoundingClientRect().height)}` : '-'); return `${c(o)} | ${c(b)} | cards ${document.querySelectorAll('.bs-card').length} | ${c(document.querySelector('.bs-card'))}`; }).catch((e) => e.message.slice(0, 50));
          await snap(`wait-${at()}s`); console.log(`waiting ${name} at ${at()}s: ${look}`);
        }
        const r = await api(`/api/trips/code/${code}`, { token }).catch(() => null);
        if (r) {
          const now = new Set((r.items || []).map((x) => x.day_number));
          if (now.size !== full.size) { line.push(`${at()}s: ${now.size}`); full = now; if (line.length === 1) { if (leave) await pc.goto('about:blank'); else await landing(); } }
          if (r.trip.days !== days) { bad.push(`${name}: asked for ${days} days, the trip has ${r.trip.days}`); break; }
          if (full.size >= days) break;
        }
        const bar = pc.locator('#next-week-bar');
        said = await bar.count().catch(() => 0) ? (await bar.innerText().catch(() => '')).replace(/\s+/g, ' ') : '';
        const stopped = said && !(await pc.locator('#next-week-bar.is-building').count().catch(() => 1));
        quiet = stopped ? quiet + 1 : 0;
        if (quiet >= 5) break; // ten seconds of a bar that builds nothing
        await sleep(2000);
      }
      if (leave) await pc.goto(`${BASE}/trip/${code}`);
      await sleep(2500); await snap('end', { check: name === names[0] });
      const empty = []; for (let d = 1; d <= days; d++) if (!full.has(d)) empty.push(d);
      console.log(`long trip ${name}, ${days} days: ${line.join(', ')}; asked ${asked}×; ${empty.length ? `EMPTY ${empty.join(',')} after ${at()}s, the page says: ${said || 'nothing'}` : 'every day is written'}`);
      if (empty.length) bad.push(`${name}: ${empty.length} of ${days} days were never written`);
    } catch (err) {
      await snap('failed').catch(() => {}); bad.push(`${name}: ${err.message.split('\n')[0]}`);
    } finally {
      const token = await pc.evaluate(() => localStorage.getItem('tripmaker_token')).catch(() => null);
      if (token) await api('/api/me/delete', { method: 'POST', token, body: { confirm: true } }).catch((e) => bad.push(`${name}: not deleted, ${e.message}`));
      for (const t of made) { const r = await fetch(`${BASE}/api/trips/code/${t.share_code}`, { headers: { 'x-tripmaker-test': '1' } }); console.log(`the test trip after deleting: ${r.status}`); if (r.status === 404) LIVE.delete(t.id); else bad.push(`${name}: the test trip is still there (${r.status})`); }
      await ctx.close().catch(() => {});
    }
  }));
  if (bad.length) throw new Error(bad.join(' | '));
};

// ---- running one scene -----------------------------------------------------------------
// the walk's own two trips for the "screens" scene, made as the same guest and deleted with it
const extraTrips = [];
async function everyScreen(page, shot) {
  // Safari is the phone these are judged for, and it walks them in 8 minutes; Chromium's
  // software globe took three times that (Dec 22)
  if (ENGINE !== 'webkit') return;
  const plus = (n) => new Date(Date.now() + n * 86400e3).toISOString().slice(0, 10);
  const made = await makeTrips(async (method, p, body) => {
    const r = await api(p, { method, body, token: OWN.token });
    if (method === 'POST' && p === '/api/trips') extraTrips.push(r.id);
    return r;
  }, plus, (OWN.user && OWN.user.name) || 'אורח');
  // --only screens,screen:stop-edit,screen:flight photographs just those
  await screens(page, shot, { base: BASE, trip: made.trip.share_code, bare: made.bare.share_code, blank: made.blank.share_code, draft: made.draft.share_code, visitor: VISITOR_TRIP, only: ONLY.split(',').map((x) => x.trim()).filter((x) => x.startsWith('screen:')).map((x) => x.slice(7)) });
}

// Every scene is a phone that was never here, so each one installed the service worker, and
// installing it downloads some eighty files: six thousand requests a walk, which spent three
// quarters of the site's free server time in December 2026. The scenes that go between pages
// keep the worker, as a real phone has it; the rest look the same without it.
const WITH_WORKER = new Set(['screens', 'home', 'long-away', 'trip-owner', 'en-trip-owner']);

async function runScene(browser, sc, own) {
  const ctx = await browser.newContext({ ...PHONE, ...(sc.app ? { userAgent: APP_UA } : {}), ...(WITH_WORKER.has(sc.name) ? {} : { serviceWorkers: 'block' }), ...localAssets.contextOptions(), recordVideo: { dir: path.join(OUT, 'video', sc.name), size: { width: 390, height: 844 } } });
  if (sc.lang) await ctx.addCookies([{ name: 'tm_lang', value: sc.lang, url: BASE }]);
  await localAssets.install(ctx, BASE); // LOCAL_ASSETS=1: this checkout's page and scripts (local-assets.js)
  if (sc.app) await ctx.addInitScript(() => { window.webkit = { messageHandlers: { tripmaker: { postMessage() {} } } }; });
  await ctx.addInitScript(([auth, fresh, saidNo]) => {
    try {
      if (saidNo && !sessionStorage.tmSaidNo) { sessionStorage.tmSaidNo = '1'; localStorage.setItem('tm_ai_no', String(Date.now() - 6e4)); }
      localStorage.setItem('tm_analytics_optout', '1');
      localStorage.setItem('tm_globe', 'always'); // no graphics card here: the globes are looked at all the same
      if (!fresh) localStorage.setItem('tm_ai_ok', '1');
      if (auth) { localStorage.setItem('tripmaker_token', auth.token); localStorage.setItem('tripmaker_user', JSON.stringify(auth.user)); }
    } catch { /* */ }
  }, [sc.owner ? { token: own.token, user: own.user } : null, !!sc.fresh, !!sc.saidNo]);
  const page = await ctx.newPage();
  const notchErr = sc.notch ? await notch(ctx, page, sc.notch) : null;
  if (sc.land) await ctx.addInitScript((code) => { try { sessionStorage.setItem('tm_land_route', code); } catch { /* */ } }, own.trip.share_code);
  if (sc.slowPhotos) await page.route(/\/api\/trips\/code\/[\w-]+\/photos/, async (route) => { await sleep(sc.slowPhotos); route.fallback(); });
  if (sc.oldUi) {
    const js = fs.readFileSync(path.join(__dirname, 'fixtures', 'ui-trip-before-notext.js'), 'utf8');
    const css = fs.readFileSync(path.join(__dirname, 'fixtures', 'trip-css-before-notext.css'), 'utf8');
    await page.route('**/js/ui/trip.js*', (route) => route.fulfill({ status: 200, contentType: 'application/javascript', body: js }));
    await page.route('**/css/trip.css*', (route) => route.fulfill({ status: 200, contentType: 'text/css', body: css }));
  }
  if (sc.oldSwipe) {
    const body = fs.readFileSync(path.join(__dirname, 'fixtures', 'build-swipe-before-2026-12-15.js'), 'utf8');
    await page.route('**/js/build-swipe.js*', (route) => route.fulfill({ status: 200, contentType: 'application/javascript', body }));
  }
  const res = { scene: sc.name, path: sc.path, shots: [], console: [], failedRequests: [], findings: [], broken: [], steps: [] };
  const T0 = Date.now();
  if (notchErr) res.steps.push(notchErr);
  page.on('console', (m) => { if (m.type() === 'error') res.console.push(m.text().slice(0, 240)); });
  page.on('pageerror', (e) => res.console.push('pageerror: ' + String(e.message || e).slice(0, 240)));
  page.on('response', (r) => {
    const u = r.url();
    if (r.status() >= 400 && u.startsWith(BASE)) res.failedRequests.push(`${r.status()} ${u.replace(BASE, '')}`.slice(0, 200));
    // a ticket's trip copy: every call and its answer, so a missing one can be traced
    if (/\/photos(\?|$)/.test(u) || /\/api\/trips\/code\/[\w-]+$/.test(u)) { const at = Date.now() - T0; r.finished().then(() => res.steps.push(`${u.replace(BASE, '').slice(0, 50)} ${r.status()} done ${Date.now() - T0}ms (headers ${at}ms)`)).catch(() => {}); }
    if (/\/files(\/|\?|$)/.test(u)) r.text().catch(() => '').then((t) => res.steps.push(`files ${r.request().method()} ${r.status()} ${t.slice(0, 80)}`));
  });
  page.on('requestfailed', (q) => { if (/\/files(\/|\?|$)/.test(q.url())) res.steps.push(`files ${q.method()} failed ${(q.failure() || {}).errorText || ''}`); });
  const shot = async (tag, o = {}) => {
    const file = `${slug(sc.name)}--${slug(tag)}.jpg`;
    // timed frames at 1× (cheap enough to land on time while the globe draws); the rest at 3×
    const scale = /^t\d+ms$/.test(tag) || o.full ? 'css' : 'device';
    await (o.on || page).screenshot({ path: path.join(OUT, 'shots', file), type: 'jpeg', quality: 72, fullPage: !!o.full, scale, timeout: 30_000 }).catch((e) => res.steps.push(`shot ${tag}: ${e.message.split('\n')[0]}`));
    // where things are at this moment: a page that lands scrolled, a title under the
    // header, a hero that collapsed — the numbers say it when the picture is ambiguous
    const probe = await page.evaluate(() => {
      const r = (sel) => { const el = document.querySelector(sel); if (!el) return null; const b = el.getBoundingClientRect(); return [Math.round(b.top), Math.round(b.height)]; };
      const ask = document.getElementById('ai-ask-cta');
      return {
        scrollY: Math.round(window.scrollY), h1: r('h1'), header: r('header, .site-header, nav'), hero: r('.trip-hero, .hero, [class*="hero"]'),
        // the floating ask pill: [top, height], tucked or not, and the tab row it waits for
        ask: ask ? { at: r('#ai-ask-cta'), tucked: ask.classList.contains('is-tucked'), shown: getComputedStyle(ask).display !== 'none' } : null,
        tabset: r('.tt-tabset'),
      };
    }).catch(() => null);
    res.shots.push({ tag, file, label: o.label, probe });
    if (o.check) res.findings.push(...(await runChecks(page, `${sc.name}/${tag}`)));
  };
  if (sc.warm) await page.setContent('<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><body style="margin:0;background:#f4f1ea">').catch(() => {});
  const t0 = Date.now();
  try {
    const nav = page.goto(BASE + sc.path, { waitUntil: 'load', timeout: 45_000 });
    for (const ms of sc.frames || []) { await sleep(Math.max(0, ms - (Date.now() - t0))); await shot(`t${ms}ms`); }
    // R11 self-scroll: nobody touched the page during the timed frames, so the page must not move
    const moved = res.shots.filter((x) => /^t\d+ms$/.test(x.tag) && x.probe && x.probe.scrollY > 40);
    if (moved.length && !sc.glides) res.findings.push({ rule: 'R11', kind: 'self-scroll', where: sc.name, detail: `the page scrolled itself to ${moved.map((x) => `${x.probe.scrollY}px at ${x.tag}`).join(', ')}` });
    if (sc.early) {
      // no waiting for the network to settle: the steps start the moment their element shows
      for (const step of sc.steps || []) {
        try { await step(page, shot); } catch (e) { res.broken.push(`${step.name}: ${String(e.message).split('\n')[0]}`); }
      }
      await nav.catch(() => {});
      return res;
    }
    await nav;
    await page.waitForLoadState('networkidle', { timeout: 12_000 }).catch(() => {});
    await sleep(1200);
    res.webgl = await page.evaluate(() => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } });
    res.findings.push(...(await runChecks(page, sc.name)));
    if (sc.globe) {
      // a trip abroad opens on its route on a whole globe (R13): where the browser can draw
      // WebGL, the flat arcs or nothing at all is a regression
      res.globe = await page.waitForSelector('.trip-hero .hero-globe.is-ready', { timeout: 9000 })
        .then(() => page.evaluate(() => (document.querySelector('.trip-hero .hero-globe.is-ready canvas.maplibregl-canvas') ? 'globe' : 'flat')))
        .catch(() => 'none');
      if (res.webgl && res.globe !== 'globe') res.findings.push({ where: sc.name, rule: 'R13', kind: 'no-globe', detail: `the hero shows ${res.globe === 'flat' ? 'the flat route' : 'no route'} though WebGL works` });
    }
    if (sc.full) await shot('full', { full: true });
    if (sc.scrollShots) {
      const h = await page.evaluate(() => document.documentElement.scrollHeight);
      for (let y = 0, i = 0; y < h && i < 8; y += 700, i++) {
        await page.evaluate((yy) => window.scrollTo(0, yy), y); await sleep(700); await shot(`scroll${String(i).padStart(2, '0')}`, { check: i > 0 });
      }
      await page.evaluate(() => window.scrollTo(0, 0));
    }
    for (const step of sc.steps || []) {
      try { await step(page, shot); } catch (e) { res.broken.push(`${step.name}: ${String(e.message).split('\n')[0]}`); }
    }
  } catch (e) {
    res.error = String(e.message).split('\n')[0];
  } finally {
    await ctx.close();
  }
  return res;
}

(async () => {
  const startedAt = new Date().toISOString();
  let own = null;
  const results = [];
  try {
    own = await makeOwnerTrip();
    OWN = own;
    console.log(`owner trip ${own.trip.share_code} (id ${own.trip.id})`);
    const browser = await pw[ENGINE].launch(LAUNCH);
    const only = ONLY.split(',').map((x) => x.trim()).filter(Boolean);
    // the scenes that ask the real model cost money: Sundays, or when named. `named`: never by itself
    const aiDay = new Date().getUTCDay() === 0;
    for (const sc of scenes(own).filter((s) => (only.length ? only.some((o) => s.name === o || s.name.startsWith(o + '-')) : !s.named && (!s.ai || aiDay)))) {
      const r = await runScene(browser, sc, own);
      results.push(r);
      console.log(`${r.error ? '✗' : '✓'} ${sc.name} — ${r.shots.length} shots, ${r.findings.length} findings${r.broken.length ? `, FAILED: ${r.broken.join(' | ')}` : ''}${r.console.length ? `, ${r.console.length} console errors` : ''}`);
    }
    await browser.close();
  } finally {
    // only the trip this run created, by its own id and the guest token that owns it
    for (const id of extraTrips) await api(`/api/trips/${id}`, { method: 'DELETE', token: own.token }).catch((e) => console.error(`delete ${id} failed:`, e.message));
    if (own) await api(`/api/trips/${own.trip.id}`, { method: 'DELETE', token: own.token }).then(() => console.log('test trip deleted')).catch((e) => console.error('delete failed:', e.message));
    // and the guest itself: every walk used to leave one more nobody in the users table
    if (own) await api('/api/me/delete', { method: 'POST', token: own.token, body: { confirm: true } }).catch((e) => console.error('guest delete failed:', e.message));
    const report = { base: BASE, engine: ENGINE, startedAt, finishedAt: new Date().toISOString(), ownerTrip: own && own.trip.share_code, results };
    fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(report, null, 2));
    fs.writeFileSync(path.join(OUT, 'report.md'), require('./report').markdown(report));
  }
})().catch((e) => { console.error(e); process.exit(1); });
