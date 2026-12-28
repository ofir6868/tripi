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
  // public trips, as a visitor: the page without the site's own bar and the visitor's lines
  const CSS = `header,.site-header,.app-header,nav.nav,#site-nav,.crumb,#code-chip,#like-chip,.trip-desc,#trip-desc,#view-toggle,.trip-dock,.tt-dock,#tt-bar,.hero-more,#tt-gear{display:none!important}`;
  const names = { rome: 2, lisbon: 4, newyork: 6, islands: 5, santorini: 1, tokyo: 3, paris: 7 };
  await Promise.all(Object.entries(names).map(([n, id]) => job(n, async () => {
    const c = await codeOf(id); const p = await open(`/trip/${c}`, 1700); await globe(p);
    if (n === 'rome') { await snap(p, 'rome-full'); console.log(await p.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => { const s = getComputedStyle(e); return s.position === 'fixed' && s.display !== 'none' && e.offsetHeight; }).map((e) => e.tagName + '#' + e.id + '.' + e.className).slice(0, 20).join(' | '))); }
    await p.addStyleTag({ content: CSS }); await p.evaluate(() => { for (const e of document.querySelectorAll('body *')) { const s = getComputedStyle(e); if (s.position === 'fixed' && e.offsetHeight && e.offsetHeight < 200) e.style.setProperty('display', 'none', 'important'); } });
    await sleep(2500); await snap(p, `${n}-clean`);
    if (n === 'rome') for (const d of [2, 3]) { await p.evaluate((x) => [...document.querySelectorAll('button')].find((b) => b.textContent.trim().replace(/\D/g, '') === String(x) && b.offsetHeight > 25)?.click(), d); await sleep(5000); await snap(p, `rome-day${d}`); }
    await p.context().close();
  })));
  for (const [n, id] of [['rome', 2], ['lisbon', 4]]) await job(n + '-map', async () => { const c = await codeOf(id); const p = await open(`/trip/${c}#map`, 844); p.on('requestfailed', (r) => console.log('map failed', new URL(r.url()).host)); await sleep(30000); await p.evaluate(mask); await snap(p, `${n}-map`); const all = p.getByText('כל הימים').last(); await all.click().catch(() => {}); await sleep(9000); await snap(p, `${n}-map-all`); await p.context().close(); });
  // a copy of the public Rome trip, held by a test guest: a real change asked for in the chat
  const api = async (m, u, tok, body) => { const r = await fetch(BASE + u, { method: m, headers: { ...H, ...(tok ? { authorization: `Bearer ${tok}` } : {}) }, body: body ? JSON.stringify(body) : undefined }); return r.json(); };
  const g = await api('POST', '/api/auth/guest');
  try {
    await job('change', async () => {
      const src = await api('GET', `/api/trips/code/${await codeOf(2)}`); const t = src.trip;
      const made = await api('POST', '/api/trips', g.token, { title: t.title, destination: t.destination, country: t.country, description: t.description, cover_image: t.cover_image, emoji: t.emoji, destinations: t.destinations, days: t.days, draft: false,
        items: src.items.map((i) => ({ day_number: i.day_number, time_label: i.time_label, title: i.title, note: i.note, place_query: i.place_query, category: i.category, area: i.area, lat: i.lat, lon: i.lon, google_place_id: i.google_place_id })) });
      const p = await open(`/trip/${made.share_code}#plan`, 844, g); await sleep(8000); await p.evaluate(mask);
      const box = p.locator('textarea:visible, input[aria-label="הודעה לצפי"]:visible').first(); await box.fill('בלי מוזיאונים. תחליף אותם במקומות שווים לאכול בהם'); await sleep(500);
      await p.locator('.cp-send:visible').first().click(); await sleep(1500); await snap(p, 'change-sent');
      for (let i = 0; i < 4; i++) { await sleep(12000); await p.evaluate(mask); await snap(p, `change-${i}`); }
      await p.context().close();
    });
  } finally { const r = await fetch(`${BASE}/api/me/delete`, { method: 'POST', headers: { ...H, authorization: `Bearer ${g.token}` }, body: '{"confirm":true}' }); console.log('guest and trip deleted', r.status); }
  await b.close();
})();
