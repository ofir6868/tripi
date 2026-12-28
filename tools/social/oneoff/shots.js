// Screens of the live site for the Instagram profile post (Dec 28 2026). This branch only, never main.
// The guest is minted as a test, and is deleted with its trips at the end.
const fs = require('fs'); const { chromium } = require('playwright');
const OUT = process.argv[2]; const BASE = 'https://tripmaker.co.il'; fs.mkdirSync(OUT, { recursive: true });
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const mask = () => document.querySelectorAll('.toast,.install-banner,#install-banner,.push-card,.cookie-banner,#ask-ai-pill').forEach((e) => e.remove());
const H = { 'content-type': 'application/json', 'x-tripmaker-test': '1' };
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] });
  const open = async (url, h = 844, auth) => {
    const ctx = await b.newContext({ viewport: { width: 390, height: h }, deviceScaleFactor: 4, isMobile: true, hasTouch: true, userAgent: UA, locale: 'he-IL', timezoneId: 'Asia/Jerusalem', colorScheme: 'dark', serviceWorkers: 'block' });
    await ctx.addInitScript((a) => { try { localStorage.setItem('tm_analytics_optout', '1'); if (a) { localStorage.setItem('tripmaker_token', a.token); localStorage.setItem('tripmaker_user', JSON.stringify(a.user)); } } catch {} }, auth || null);
    const p = await ctx.newPage(); p.on('pageerror', (e) => console.log('pageerror', e.message.slice(0, 200)));
    await p.route('**/api/auth/guest', (r) => r.continue({ headers: { ...r.request().headers(), 'x-tripmaker-test': '1' } }));
    await p.goto(BASE + url, { waitUntil: 'domcontentloaded', timeout: 45000 });
    return p;
  };
  const job = async (name, f) => { try { await f(); console.log('ok', name); } catch (e) { console.log('FAILED', name, e.message.slice(0, 400)); } };
  const globe = async (p) => { await p.waitForSelector('.hero-globe.is-ready', { timeout: 45000 }).catch(() => console.log('no globe')); await sleep(9000); await p.evaluate(mask); };
  const snap = (p, n) => p.screenshot({ path: `${OUT}/${n}.png` });
  const codeOf = async (id) => ((await fetch(`${BASE}/itineraries/${id}/open`, { redirect: 'manual' })).headers.get('location') || '').match(/\d{6}/)[0];
  // public trips, as a visitor
  for (const [n, id] of [['rome', 2], ['lisbon', 4], ['newyork', 6], ['islands', 5]]) await job(n, async () => {
    const c = await codeOf(id); const p = await open(`/trip/${c}`, 1500); await globe(p); await snap(p, `${n}-tall`); await p.context().close();
  });
  await job('home', async () => {
    const p = await open('/'); await sleep(4000); await p.fill('#search-input', '4 ימים ברומא, עם חברים, הרבה אוכל'); await sleep(1500); await p.evaluate(mask); await snap(p, 'home-typed'); await p.context().close();
  });
  // the same sentence, really built, by a test guest
  let auth = null;
  try {
    await job('build', async () => {
      const p = await open('/'); await sleep(3000); await p.fill('#search-input', '4 ימים ברומא, עם חברים, הרבה אוכל'); await sleep(800);
      const t0 = Date.now(); await p.click('#hx-go'); await sleep(2500); await snap(p, 'b-01'); console.log('at', p.url());
      if (!/\/trip\//.test(p.url())) { await sleep(5000); await snap(p, 'b-02'); const go = p.locator('#ai-full:visible'); if (await go.count()) { console.log('pressing build'); await go.click(); } }
      await p.waitForURL(/\/trip\//, { timeout: 30000 }).catch(() => console.log('no trip url', p.url()));
      auth = await p.evaluate(() => ({ token: localStorage.getItem('tripmaker_token'), user: JSON.parse(localStorage.getItem('tripmaker_user') || 'null') }));
      const code = (p.url().match(/\/trip\/(\d{6})/) || [])[1]; console.log('trip', code ? 'made' : 'none');
      const get = async () => (await (await fetch(`${BASE}/api/trips/code/${code}`, { headers: { ...H, authorization: `Bearer ${auth.token}` } })).json());
      let n = 0; for (let i = 0; i < 60 && !n; i++) { await sleep(2000); if (i === 3) await snap(p, 'b-03-swipe'); n = ((await get()).items || []).length; }
      console.log('stops', n, 'after', Math.round((Date.now() - t0) / 1000), 's'); await sleep(15000);
      const t = await get(); console.log(JSON.stringify((t.items || []).map((i) => [i.day_number, i.time_label, i.title]))); console.log(t.trip.title, t.trip.days);
      const q = await open(`/trip/${code}`, 1500, auth); await globe(q); await snap(q, 'own-tall');
      await q.evaluate(() => window.scrollTo(0, 620)); await sleep(2500); await snap(q, 'own-tall-2'); await q.context().close();
      for (const h of ['map', 'friends', 'plan', 'hotels']) await job('own-' + h, async () => { const r = await open(`/trip/${code}#${h}`, 844, auth); await sleep(9000); await r.evaluate(mask); await snap(r, 'own-' + h);
        if (h === 'plan') { const box = r.locator('textarea:visible, input[aria-label="הודעה לצפי"]:visible').first(); await box.fill('בלי מוזיאונים ביום 2, משהו יותר זורם'); await sleep(500); await snap(r, 'own-plan-typed'); await box.press('Enter'); await sleep(45000); await snap(r, 'own-plan-done'); }
        await r.context().close(); });
      await p.context().close();
    });
  } finally {
    if (auth && auth.token) { const r = await fetch(`${BASE}/api/me/delete`, { method: 'POST', headers: { ...H, authorization: `Bearer ${auth.token}` }, body: '{"confirm":true}' }); console.log('guest and trip deleted', r.status); }
    else console.log('no guest was made');
  }
  await b.close();
})();
