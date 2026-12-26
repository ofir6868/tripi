// The trip's real money page with a sample restaurant bill, as a phone shows it: for an Instagram
// Reel. Runs on the preview server; the people and the expenses are laid over its answers here only.
const fs = require('fs'); const { chromium } = require('playwright');
const OUT = process.argv[2], BASE = 'http://localhost:4173'; fs.mkdirSync(OUT, { recursive: true });
const N = ['יותם', 'עומר', 'איתי', 'שקד', 'רוני', 'מאיה'];
const at = (m) => new Date(Date.now() - m * 60e3).toISOString();
const exp = (id, title, amount, split_among) => ({ id, title, amount, category: 'אוכל', day_number: 2, paid_by: 'עומר', paid_to: null, split_among, item_id: null, created_at: at(1000 - id) });
const expenses = [exp(903, 'לובסטר, עוגה ו-3 סטייקים', 740, ['יותם']), exp(902, 'חצי סלט', 38, ['יותם']), exp(901, '5 סטייקים', 600, N.slice(1))];
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 797 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: 'he-IL', timezoneId: 'Asia/Jerusalem', colorScheme: 'dark', serviceWorkers: 'block' });
  await ctx.addInitScript(() => { localStorage.setItem('tripmaker_token', 'demo'); localStorage.setItem('tripmaker_user', JSON.stringify({ id: 1, name: 'יותם', email: null, is_admin: false })); localStorage.setItem('tm_trips_seen', JSON.stringify(Array(5).fill('/trip/731502'))); localStorage.setItem('tm_analytics_optout', '1'); });
  const p = await ctx.newPage(); p.on('pageerror', (e) => console.log('pageerror', e.message.slice(0, 200)));
  await p.route(/\/api\/trips\/code\/\d{6}$/, async (r) => { const a = await r.fetch(); const j = await a.json(); j.participants = N.map((name, i) => ({ id: i + 1, name, is_owner: !i })); j.expenses = expenses; j.settlements = []; j.budget = null; await r.fulfill({ response: a, json: j }); });
  await p.route(/\/api\/me$/, (r) => r.fulfill({ json: { id: 1, name: 'יותם', email: null, is_admin: false } }));
  await p.goto(`${BASE}/trip/731502`); await p.waitForTimeout(5000);
  const btn = await p.evaluate(() => { const e = document.querySelector('#budget-btn,[data-page="budget"],[data-tab="budget"]'); if (e) e.click(); return e && e.outerHTML.slice(0, 200); }); console.log('opened by', btn);
  await p.waitForSelector('#budget-page .mx-row', { timeout: 15000 }); await p.waitForTimeout(1500);
  await p.screenshot({ path: `${OUT}/raw.png` });
  await p.evaluate(() => document.querySelectorAll('.toast,.install-banner,#install-banner,.push-card,.cookie-banner,#ask-ai-pill').forEach((e) => e.remove()));
  const max = await p.evaluate(() => { const s = document.querySelector('#budget-page .tp-body'); return s.scrollHeight - s.clientHeight; });
  const boxes = await p.evaluate(() => [...document.querySelectorAll('#budget-page .mx-me,#budget-page .mx-xfer,#budget-page .mx-row')].map((e) => { const r = e.getBoundingClientRect(); return [e.className, e.innerText, r.x, r.y, r.width, r.height]; }));
  fs.writeFileSync(`${OUT}/info.json`, JSON.stringify({ max, boxes }, null, 1));
  for (let i = 0; i <= 24; i++) { const k = i / 24; await p.evaluate((y) => { document.querySelector('#budget-page .tp-body').scrollTop = y; }, max * k); await p.waitForTimeout(60); await p.screenshot({ path: `${OUT}/scroll-${String(i).padStart(2, '0')}.png` }); }
  await b.close(); console.log('max scroll', max);
})().catch((e) => { console.error(e); process.exit(1); });
