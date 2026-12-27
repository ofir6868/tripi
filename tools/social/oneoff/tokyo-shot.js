// One-off for a Reel: the public Tokyo trip on the live site, as a phone shows it. Read only.
const fs = require('fs'); const { chromium } = require('playwright');
const OUT = process.argv[2]; const BASE = 'https://tripmaker.co.il'; fs.mkdirSync(OUT, { recursive: true });
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const mask = () => { document.querySelectorAll('[title*="קוד הטיול"]').forEach((e) => e.remove()); document.querySelectorAll('.toast,.install-banner,#install-banner,.push-card,.cookie-banner,#ask-ai-pill').forEach((e) => e.remove()); };
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: UA, locale: 'he-IL', timezoneId: 'Asia/Jerusalem', colorScheme: 'dark', serviceWorkers: 'block' });
  await ctx.addInitScript(() => { try { localStorage.setItem('tm_trips_seen', JSON.stringify(Array(5).fill(location.pathname))); localStorage.setItem('tm_analytics_optout', '1'); } catch {} });
  await Promise.all([41, 135, 3].map(async (id) => {
    const p = await ctx.newPage(); await p.goto(`${BASE}/itineraries/${id}/open`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await p.waitForSelector('.stop-card', { timeout: 45000 }); await p.waitForTimeout(25000); await p.evaluate(mask); await p.waitForTimeout(25000);
    await p.screenshot({ path: `${OUT}/t${id}-0.png` });
    for (const y of [500, 1000, 1500]) { await p.evaluate((q) => window.scrollTo(0, q), y); await p.waitForTimeout(3500); await p.evaluate(mask); await p.screenshot({ path: `${OUT}/t${id}-${y}.png` }); }
  })).catch((e) => console.log(e.message));
  await b.close();
})();
