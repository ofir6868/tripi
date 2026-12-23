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
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: UA, locale: 'he-IL', timezoneId: 'Asia/Jerusalem', colorScheme: 'dark', serviceWorkers: 'block' });
    await ctx.addInitScript(() => { try { localStorage.setItem('tm_trips_seen', JSON.stringify(Array(5).fill(location.pathname))); localStorage.setItem('tm_analytics_optout', '1'); } catch {} });
    const p = await ctx.newPage(); p.on('pageerror', (e) => console.log('pageerror', e.message.slice(0, 200)));
    if (patch) await patch(p);
    await p.goto(`${BASE}/trip/${code}`, { waitUntil: 'domcontentloaded', timeout: 45000 });
    return p;
  };
  const job = async (name, f) => { try { await f(); console.log('ok', name); } catch (e) { console.log('FAILED', name, e.message.slice(0, 400)); } };
  const globe = async (p) => { await p.waitForSelector('.hero-globe.is-ready', { timeout: 45000 }).catch(() => console.log('no globe')); await p.waitForTimeout(9000); await p.evaluate(mask); };
  const snap = (p, n) => p.screenshot({ path: `${OUT}/${n}.png` });
  await Promise.all([
    job('greece', async () => { const p = await open('284917'); await globe(p); await snap(p, 'greece'); }),
    job('thailand', async () => { const p = await open('863054'); await globe(p); await snap(p, 'thailand'); }),
    job('paris', async () => {
      const code = (await (await fetch(`${BASE}/itineraries/7/open`, { redirect: 'manual' })).headers.get('location') || '').match(/\d{6}/)[0];
      const p = await open(code, async (pg) => {
        await pg.route(/\/api\/trips\/code\/\d{6}$/, async (r) => { const a = await r.fetch(); const j = await a.json(); j.trip.start_date = '2026-12-24'; j.trip.end_date = '2026-12-27'; await r.fulfill({ response: a, json: j }); global.items = j.items; });
        await pg.route(/\/api\/trips\/code\/\d{6}\/hours/, async (r) => { while (!global.items) await new Promise((x) => setTimeout(x, 100)); const l = global.items.find((i) => /לובר/.test(i.title)); await r.fulfill({ json: { dated: true, summary: {}, stops: { [l.id]: { verdict: 'closed', source: 'osm', tag: 'Dec 25 off', windows: [] } } } }); });
      });
      await globe(p); await snap(p, 'paris-1');
      await p.getByRole('button', { name: /^ו׳/ }).first().click(); await p.waitForTimeout(2500); await p.evaluate(mask); await snap(p, 'paris-2');
      const c = p.locator('.stop-card.shut').first(); await c.scrollIntoViewIfNeeded(); await p.waitForTimeout(800); await snap(p, 'paris-3'); await c.screenshot({ path: `${OUT}/paris-card.png` });
    }),
    job('docs', async () => {
      const p = await open('863054', async (pg) => { await pg.route(/\/api\/trips\/code\/\d{6}$/, async (r) => { const a = await r.fetch(); const j = await a.json(); Object.assign(j, { canEdit: true, isOwner: false }); await r.fulfill({ response: a, json: j }); });
        await pg.route(/\/api\//, (r) => (r.request().method() === 'GET' ? r.fallback() : r.fulfill({ json: {} }))); });
      await p.waitForSelector('.stop-card', { timeout: 30000 }); await p.waitForTimeout(2500);
      await p.evaluate(() => { const x = document.getElementById('docs-btn'); x.style.display = ''; x.click(); }); await p.waitForSelector('.docs-empty', { timeout: 15000 }); await p.waitForTimeout(800); await snap(p, 'docs-empty');
      const f = (n) => ({ name: n, mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 demo') });
      await p.setInputFiles('#docs-file', [f('כרטיס טיסה לבנגקוק.pdf'), f('מלון בקוסמוי.pdf'), f('ביטוח נסיעות.pdf'), f('מעבורת לקופנגן.pdf')]);
      await p.waitForTimeout(6000); await snap(p, 'docs');
    }),
  ]);
  await b.close();
})();
