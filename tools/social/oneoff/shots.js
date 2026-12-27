// Screens of the live site for the pinned Instagram post of 28 Dec 2026: a public gallery
// trip and the home page as a phone sees them (globe on). Nothing is written or sent.
const fs = require('fs'); const { chromium } = require('playwright');
const OUT = process.argv[2]; const BASE = 'https://tripmaker.co.il'; fs.mkdirSync(OUT, { recursive: true });
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const mask = () => { document.querySelectorAll('[title*="קוד הטיול"]').forEach((e) => e.remove()); document.querySelectorAll('.toast,.install-banner,#install-banner,.push-card,.cookie-banner,#ask-ai-pill').forEach((e) => e.remove()); };
const ASK = '5 ימים בטוקיו, עם חברים, הרבה אוכל';
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] });
  const open = async (url) => {
    const ctx = await b.newContext({ viewport: { width: 360, height: 780 }, deviceScaleFactor: 4, isMobile: true, hasTouch: true, userAgent: UA, locale: 'he-IL', timezoneId: 'Asia/Jerusalem', colorScheme: 'dark', serviceWorkers: 'block' });
    await ctx.addInitScript(() => { try { localStorage.setItem('tm_trips_seen', JSON.stringify(Array(5).fill(location.pathname))); localStorage.setItem('tm_analytics_optout', '1'); } catch {} });
    const p = await ctx.newPage(); p.on('pageerror', (e) => console.log('pageerror', e.message.slice(0, 200)));
    await p.goto(BASE + url, { waitUntil: 'domcontentloaded', timeout: 45000 }); return p;
  };
  const job = async (name, f) => { try { await f(); console.log('ok', name); } catch (e) { console.log('FAILED', name, e.message.slice(0, 400)); } };
  const snap = (p, n) => p.screenshot({ path: `${OUT}/${n}.png` });
  await job('trip', async () => {
    const p = await open('/trip/590346');
    await p.waitForSelector('.hero-globe.is-ready', { timeout: 45000 }).catch(() => console.log('no globe'));
    await p.waitForTimeout(9000); await p.evaluate(mask); await snap(p, 'tokyo-top');
    await p.evaluate(() => scrollTo({ top: 330, behavior: 'instant' })); await p.waitForTimeout(1500); await snap(p, 'tokyo-day1');
    const tap = (t) => p.getByRole('button', { name: t, exact: true }).first().click({ timeout: 8000 });
    await tap('2'); await p.waitForTimeout(3500); await snap(p, 'tokyo-day2');
    await tap('כל הימים'); await p.waitForTimeout(3500); await snap(p, 'tokyo-all');
    await p.screenshot({ path: `${OUT}/tokyo-all-full.png`, fullPage: true });
    await tap('מפה'); await p.waitForTimeout(8000); await snap(p, 'tokyo-map');
  });
  await job('home', async () => {
    const p = await open('/'); await p.waitForTimeout(6000); await p.evaluate(mask); await snap(p, 'home');
    const box = p.getByRole('combobox').first(); await box.click(); await box.pressSequentially(ASK, { delay: 30 }); await p.waitForTimeout(1500); await snap(p, 'home-typed');
  });
  await job('plan', async () => {
    const p = await open('/plan'); await p.waitForTimeout(9000); await p.evaluate(mask); await snap(p, 'plan');
    const box = p.getByRole('textbox').first(); await box.click(); await box.pressSequentially(ASK, { delay: 30 }); await p.waitForTimeout(1500); await snap(p, 'plan-typed');
  });
  await b.close();
})();
