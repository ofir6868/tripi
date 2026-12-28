// Screens of the live site for the Instagram profile post (Dec 28 2026). This branch only, never main.
// The guest is minted as a test, and is deleted with its trips at the end.
const fs = require('fs'); const { chromium } = require('playwright');
const OUT = process.argv[2]; const BASE = 'https://tripmaker.co.il'; fs.mkdirSync(OUT, { recursive: true });
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const mask = () => document.querySelectorAll('.toast,.install-banner,#install-banner,.push-card,.cookie-banner,#ask-ai-pill').forEach((e) => e.remove());
const H = { 'content-type': 'application/json', 'x-tripmaker-test': '1' };
(async () => {
  const b = await chromium.launch({ args: ['--disable-gpu', '--disable-webgl', '--disable-webgl2'] });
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
  // one real build by a test guest, then its days and a real change in the chat (no globe here)
  let auth = null;
  try {
    await job('build', async () => {
      const p = await open('/'); await sleep(3000); await p.fill('#search-input', '4 ימים ברומא, עם חברים, הרבה אוכל'); await sleep(800);
      await p.click('#hx-go'); const go = p.locator('#ai-full:visible'); await go.waitFor({ timeout: 25000 }).catch(() => {}); await sleep(1500); if (await go.count()) await go.click(); const t0 = Date.now();
      for (let i = 0; i < 60 && !(auth && auth.token && /\/trip\/\d{6}/.test(p.url())); i++) { await sleep(1000);
        auth = await p.evaluate(() => ({ token: localStorage.getItem('tripmaker_token'), user: JSON.parse(localStorage.getItem('tripmaker_user') || 'null') })).catch(() => auth); }
      console.log('pressed', await go.count().catch(() => '?'), 'at', new URL(p.url()).pathname.replace(/\d+/, 'N'), 'guest', !!(auth && auth.token)); await snap(p, 'after-press').catch(() => {});
      const code = p.url().match(/\/trip\/(\d{6})/)[1];
      const get = async () => (await (await fetch(`${BASE}/api/trips/code/${code}`, { headers: { ...H, authorization: `Bearer ${auth.token}` } })).json());
      let n = 0; for (let i = 0; i < 60 && !n; i++) { await sleep(1000); n = ((await get()).items || []).length; }
      console.log('stops', n, 'built in', Math.round((Date.now() - t0) / 1000), 's'); await p.context().close(); await sleep(12000);
      const list = async (l) => console.log(l, JSON.stringify(((await get()).items || []).map((i) => [i.day_number, i.time_label, i.title, i.category]))); await list('before');
      const q = await open(`/trip/${code}`, 1900, auth); await sleep(9000); await q.evaluate(mask);
      for (const d of [1, 2, 3, 4]) { if (d > 1) { await q.evaluate((x) => [...document.querySelectorAll('button')].find((e) => e.textContent.trim() === String(x) && e.offsetHeight > 25)?.click(), d); await sleep(6000); }
        await q.evaluate(() => window.scrollTo(0, 300)); await sleep(2500); await snap(q, 'day' + d); }
      await q.context().close();
      const r = await open(`/trip/${code}#plan`, 844, auth); await sleep(8000); await r.evaluate(mask);
      const box = r.locator('textarea:visible, input[aria-label="הודעה לצפי"]:visible').first(); await box.fill('פחות מוזיאונים, יותר אוכל רחוב'); await sleep(500); await snap(r, 'change-typed');
      await r.locator('.cp-send:visible').first().click(); await sleep(1500); await snap(r, 'change-sent');
      for (let i = 0; i < 4; i++) { await sleep(10000); await r.evaluate(mask); await snap(r, `change-${i}`); }
      await list('after'); await r.context().close();
    });
  } finally {
    if (auth && auth.token) { const r = await fetch(`${BASE}/api/me/delete`, { method: 'POST', headers: { ...H, authorization: `Bearer ${auth.token}` }, body: '{"confirm":true}' }); console.log('guest and trip deleted', r.status); }
    else console.log('no guest was made');
  }
  await b.close();
})();
