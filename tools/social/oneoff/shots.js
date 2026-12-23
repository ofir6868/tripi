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
    job('docs', async () => {
      const p = await open('863054', async (pg) => { await pg.addInitScript(() => { localStorage.setItem('tripmaker_token', 'x.' + btoa(JSON.stringify({ id: 1, exp: 2e9 })) + '.x'); localStorage.setItem('tripmaker_user', JSON.stringify({ id: 1, name: 'נועה', email: 'demo@example.test' })); }); await pg.route(/\/api\/trips\/code\/\d{6}$/, async (r) => { const h = { ...r.request().headers() }; delete h.authorization; const a = await r.fetch({ headers: h }); const j = await a.json(); Object.assign(j, { canEdit: true, isOwner: false }); await r.fulfill({ response: a, json: j }); });
        await pg.route(/\/api\//, (r) => { const q = r.request(); if (q.method() !== 'GET') return r.fulfill({ json: {} }); const h = { ...q.headers() }; delete h.authorization; if (/\/api\/(me|auth|my)/.test(q.url())) return r.fulfill({ json: { id: 1, name: 'נועה', user: { id: 1, name: 'נועה' } } }); return r.fallback({ headers: h }); }); });
      await p.waitForSelector('.stop-card', { timeout: 30000 }); await p.waitForTimeout(2500);
      await p.evaluate(() => { const x = document.getElementById('docs-btn'); x.style.display = ''; x.click(); }); await p.waitForSelector('.docs-empty', { timeout: 15000 }); await p.waitForTimeout(800); await snap(p, 'docs-empty');
      const f = (n) => ({ name: n, mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 demo') });
      console.log(await p.evaluate(() => document.querySelector('.tp-body, .docs-empty')?.innerText)); await p.setInputFiles('#docs-file', [f('כרטיס טיסה לבנגקוק.pdf'), f('מלון בקוסמוי.pdf'), f('ביטוח נסיעות.pdf'), f('מעבורת לקופנגן.pdf')]);
      await p.waitForTimeout(6000); await snap(p, 'docs'); await p.locator('.doc-tile').first().click(); await p.waitForTimeout(1200); await snap(p, 'docs-sheet');
    }),
  ]);
  await b.close();
})();
