// Screens of the live site for the 24-29 Dec 2026 Instagram posts: the public gallery trips
// as a phone sees them (globe on). Nothing is written: the Paris dates, the closed Louvre and
// the documents page are laid over the answers inside this browser only.
const fs = require('fs'); const { chromium } = require('playwright');
const OUT = process.argv[2]; const BASE = 'https://tripmaker.co.il'; fs.mkdirSync(OUT, { recursive: true });
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const mask = () => { document.querySelectorAll('[title*="קוד הטיול"]').forEach((e) => e.remove()); document.querySelectorAll('.toast,.install-banner,#install-banner,.push-card,.cookie-banner,#ask-ai-pill').forEach((e) => e.remove()); };
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] });
  const open = async (code, patch) => {
    if (code === 'PARIS') code = ((await fetch(`${BASE}/itineraries/7/open`, { redirect: 'manual' })).headers.get('location') || '').match(/\d{6}/)[0];
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: UA, locale: 'he-IL', timezoneId: 'Asia/Jerusalem', colorScheme: 'dark', serviceWorkers: 'block' });
    await ctx.addInitScript(() => { try { localStorage.setItem('tm_trips_seen', JSON.stringify(Array(5).fill(location.pathname))); localStorage.setItem('tm_analytics_optout', '1'); } catch {} });
    const p = await ctx.newPage(); p.on('pageerror', (e) => console.log('pageerror', e.message.slice(0, 200)));
    if (patch) await patch(p);
    await p.goto(code[0] === '/' ? BASE + code : `${BASE}/trip/${code}`, { waitUntil: 'domcontentloaded', timeout: 45000 });
    return p;
  };
  const job = async (name, f) => { try { await f(); console.log('ok', name); } catch (e) { console.log('FAILED', name, e.message.slice(0, 400)); } };
  const globe = async (p) => { await p.waitForSelector('.hero-globe.is-ready', { timeout: 45000 }).catch(() => console.log('no globe')); await p.waitForTimeout(9000); await p.evaluate(mask); };
  const snap = (p, n) => p.screenshot({ path: `${OUT}/${n}.png` });
  await Promise.all([
    job('thailand', async () => {
      const p = await open('863054', async (pg) => { await pg.route(/\/api\/trips\/code\/\d{6}$/, async (r) => { const a = await r.fetch(); const j = await a.json(); j.trip.start_date = '2027-01-14'; j.trip.end_date = '2027-01-20'; await r.fulfill({ response: a, json: j }); }); });
      await globe(p); await snap(p, 'thailand-jan');
    }),
    job('plan', async () => {
      const p = await open('/plan'); await p.waitForTimeout(16000); await p.evaluate(mask); await snap(p, 'plan'); await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(1500); await snap(p, 'plan-top');
    }),
  ]);
  await b.close();
})();
