// Phone screens of the live site for two product Reels. A guest copy of the public Paris trip
// is opened, dated and changed the way a traveller would, and left as a guest's copy.
const fs = require('fs'); const { chromium } = require('playwright');
const OUT = process.argv[2]; const BASE = 'https://tripmaker.co.il'; fs.mkdirSync(OUT, { recursive: true });
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const mask = () => { document.querySelectorAll('[title*="קוד הטיול"]').forEach((e) => e.remove()); document.querySelectorAll('.toast,.install-banner,#install-banner,.push-card,.cookie-banner,#ask-ai-pill').forEach((e) => e.remove()); };
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] });
  const ctx0 = async (w = 390, h = 844) => { const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: UA, locale: 'he-IL', timezoneId: 'Asia/Jerusalem', colorScheme: 'dark', serviceWorkers: 'block' });
    await ctx.addInitScript(() => { try { localStorage.setItem('tm_trips_seen', JSON.stringify(Array(5).fill(location.pathname))); localStorage.setItem('tm_analytics_optout', '1'); } catch {} }); return ctx; };
  const job = async (name, f) => { try { await f(); console.log('ok', name); } catch (e) { console.log('FAILED', name, e.message.slice(0, 600)); } };
  const meta = {};
  const snap = (p, n) => p.screenshot({ path: `${OUT}/${n}.png` });
  const scrollRun = async (p, n, from, to, step) => { let k = 0; for (let y = from; y <= to; y += step) { await p.evaluate((v) => window.scrollTo({ top: v, behavior: 'instant' }), y); await p.waitForTimeout(60); await p.screenshot({ path: `${OUT}/${n}-${String(k++).padStart(3, '0')}.jpg`, type: 'jpeg', quality: 94 }); } meta[n] = { from, step, count: k }; };
  const box = async (p, sel) => p.evaluate((s) => [...document.querySelectorAll(s)].map((e) => { const r = e.getBoundingClientRect(); return [s, e.textContent.trim().slice(0, 40), r.x, r.y + scrollY, r.width, r.height]; }), sel);
  await Promise.all([
    job('paris', async () => { if (process.env.DAYS) return;
      const ctx = await ctx0(); const p = await ctx.newPage(); p.on('pageerror', (e) => console.log('pageerror', e.message.slice(0, 200)));
      await p.goto(`${BASE}/itineraries/7/open`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await p.waitForSelector('.stop-card', { timeout: 45000 });
      let code = p.url().match(/\d{6}/)[0]; const raw = (u, method = 'GET', body) => p.evaluate(async ([u, m, d]) => { const k = localStorage.getItem('tripmaker_token'); const r = await fetch(u, { method: m, headers: { ...(d ? { 'Content-Type': 'application/json' } : {}), ...(k ? { Authorization: `Bearer ${k}` } : {}) }, body: d ? JSON.stringify(d) : undefined }); return [r.status, await r.json().catch(() => null)]; }, [u, method, body]); const api = (path, method, body) => raw(`/api/trips/code/${code}${path}`, method, body);
      const g = await raw('/api/auth/guest', 'POST', {}); await p.evaluate((t) => localStorage.setItem('tripmaker_token', t), g[1].token);
      const cl = await api('/clone', 'POST', {}); console.log('clone', cl[0], Object.keys(cl[1] || {}).length); code = String(cl[1].share_code || cl[1].code || (cl[1].trip && cl[1].trip.share_code)); await p.goto(`${BASE}/trip/${code}`, { waitUntil: 'domcontentloaded' }); await p.waitForSelector('.stop-card', { timeout: 45000 });
      try {
      let [st, j] = await api(''); console.log('GOT', st, 'canEdit', j.canEdit, 'days', j.trip.days, JSON.stringify(j.items.map((i) => [i.id, i.day_number, i.time_label, i.title])));
      const l = j.items.find((i) => /לובר/.test(i.title)); const d0 = new Date('2027-03-09T12:00:00Z'); d0.setUTCDate(d0.getUTCDate() - (l.day_number - 1)); const d1 = new Date(d0); d1.setUTCDate(d1.getUTCDate() + j.trip.days - 1); const iso = (d) => d.toISOString().slice(0, 10);
      console.log('dates', JSON.stringify(await api('/dates', 'PUT', { start_date: iso(d0), end_date: iso(d1) })).slice(0, 300));
      console.log('note', (await api(`/items/${l.id}`, 'PATCH', { note: 'להזמין כרטיס מראש ולהתחיל במונה ליזה' }))[0]);
      const hrs = await api('/hours'); console.log('hours', JSON.stringify(hrs[1] && hrs[1].stops && hrs[1].stops[l.id]));
      const day = async (n) => { await p.goto('about:blank'); await p.goto(`${BASE}/trip/${code}`, { waitUntil: 'domcontentloaded' }); await p.waitForSelector('.stop-card', { timeout: 45000 }); await p.waitForTimeout(7000); await p.evaluate(mask);
        if (await p.locator(`.cds-btn[data-day="${n}"]`).count() === 0) { const t = p.getByRole('button', { name: /לפי יום/ }); if (await t.count()) await t.first().click(); await p.waitForTimeout(800); }
        await p.locator(`.cds-btn[data-day="${n}"]`).first().click(); await p.waitForTimeout(4500); await p.evaluate(mask); };
      await day(l.day_number); await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(500);
      meta.tue = [].concat(await box(p, '.cds-btn'), await box(p, '.stop-card'), await box(p, '.item-shut'));
      await snap(p, 'tue-top'); await scrollRun(p, 'tue', 0, 420, 14);
      const hide = () => { const s = document.createElement('style'); s.id = 'x-hide'; s.textContent = 'header, .site-header, .topbar, nav, .trip-dock, .dock, .tab-dock, .bottom-nav, #ask-ai-pill, .ask-pill { visibility: hidden !important }'; document.head.appendChild(s); };
      const list = await p.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => ['fixed', 'sticky'].includes(getComputedStyle(e).position) && e.getBoundingClientRect().height > 0).map((e) => e.tagName + '#' + e.id + '.' + e.className)); console.log('FIXED', JSON.stringify(list));
      await p.evaluate(() => { [...document.querySelectorAll('body *')].filter((e) => ['fixed', 'sticky'].includes(getComputedStyle(e).position)).forEach((e) => { e.dataset.xv = e.style.visibility || ' '; e.style.setProperty('visibility', 'hidden', 'important'); }); });
      const card = p.locator(`.stop-card[data-item="${l.id}"], .stop-card[data-item-id="${l.id}"]`).first();
      await card.scrollIntoViewIfNeeded(); await p.waitForTimeout(600); await card.screenshot({ path: `${OUT}/card-closed.png` });
      await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(300); await p.screenshot({ path: `${OUT}/tue-full.png`, fullPage: true });
      await p.evaluate(() => document.querySelectorAll('[data-xv]').forEach((e) => { e.style.visibility = e.dataset.xv.trim(); }));
      await job('sheet-closed', async () => { await card.click({ position: { x: 200, y: 175 } }); await p.waitForTimeout(2200); await snap(p, 'sheet-closed'); });
      console.log('move', JSON.stringify(await api(`/items/${l.id}`, 'PATCH', { day_number: l.day_number + 1 })).slice(0, 300));
      const mm = j.items.find((i) => /מונמארטר/.test(i.title)); console.log('mm', (await api(`/items/${mm.id}`, 'PATCH', { time_label: '14:00' }))[0]);
      const h2 = await api('/hours'); console.log('hours after', JSON.stringify(h2[1] && h2[1].stops && h2[1].stops[l.id]));
      await day(l.day_number + 1); await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(500);
      meta.wed = [].concat(await box(p, '.cds-btn'), await box(p, '.stop-card'), await box(p, '.item-shut'));
      await snap(p, 'wed-top'); await scrollRun(p, 'wed', 0, 420, 14);
      await p.evaluate(() => { [...document.querySelectorAll('body *')].filter((e) => ['fixed', 'sticky'].includes(getComputedStyle(e).position)).forEach((e) => { e.dataset.xv = e.style.visibility || ' '; e.style.setProperty('visibility', 'hidden', 'important'); }); });
      const c2 = p.locator(`.stop-card[data-item="${l.id}"], .stop-card[data-item-id="${l.id}"]`).first(); await c2.scrollIntoViewIfNeeded(); await p.waitForTimeout(600); await c2.screenshot({ path: `${OUT}/card-open.png` });
      await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(300); await p.screenshot({ path: `${OUT}/wed-full.png`, fullPage: true });
      await p.evaluate(() => document.querySelectorAll('[data-xv]').forEach((e) => { e.style.visibility = e.dataset.xv.trim(); }));
      await job('sheet-open', async () => { await c2.click({ position: { x: 200, y: 175 } }); await p.waitForTimeout(2200); await snap(p, 'sheet-open'); });
      await day(l.day_number); await snap(p, 'tue-after');
      } finally { console.log('gone', JSON.stringify(await raw('/api/me/delete', 'POST', { confirm: true })).slice(0, 80)); }
    }),
    Promise.resolve() && job('days-skip', async () => { if (!process.env.DAYS) return;
      const ctx = await ctx0(430, 932); const p = await ctx.newPage(); await p.goto(`${BASE}/days-off`, { waitUntil: 'load', timeout: 60000 }); await p.waitForTimeout(2500); await p.evaluate(mask);
      meta.days = [].concat(await box(p, '.do-card'), await box(p, '.do-card-end a'), await box(p, '.do-step button'), await box(p, '.do-n'), await box(p, '.do-strip li'));
      const [less, more] = [p.locator('.do-step button').nth(0), p.locator('.do-step button').nth(1)];
      for (let i = 0; i < 4; i++) await less.click(); for (let n = 0; n <= 4; n++) { await p.waitForTimeout(500); await snap(p, `days-n${n}`); if (n < 4) await more.click(); }
      await p.evaluate(() => document.activeElement && document.activeElement.blur()); await p.waitForTimeout(400);
      await p.evaluate(() => { const l = document.querySelector('.do-list'); meta = 0; }).catch(() => {});
      const max = await p.evaluate(() => { const r = document.querySelector('.do-list').getBoundingClientRect(); return Math.round(r.bottom + scrollY - 700); }); await scrollRun(p, 'days', 0, Math.min(max, 1100), 12);
      await p.evaluate(() => window.scrollTo(0, 0)); const cards = p.locator('.do-card'); for (let i = 0; i < await cards.count(); i++) { await cards.nth(i).scrollIntoViewIfNeeded(); }
      await p.evaluate(() => { [...document.querySelectorAll('body *')].filter((e) => ['fixed', 'sticky'].includes(getComputedStyle(e).position)).forEach((e) => { e.style.setProperty('visibility', 'hidden', 'important'); }); });
      for (let i = 0; i < await cards.count(); i++) await cards.nth(i).screenshot({ path: `${OUT}/days-card-${i}.png` });
      await p.evaluate(() => window.scrollTo(0, 0)); await p.screenshot({ path: `${OUT}/days-full.png`, fullPage: true });
      await job('plan', async () => { await p.goto(`${BASE}/plan?start=2027-04-22&days=10`, { waitUntil: 'load', timeout: 60000 }); for (let k = 0; k < 6; k++) { await p.waitForTimeout(2500); await p.evaluate(mask); await snap(p, `plan-${k}`); } console.log('PLAN', (await p.evaluate(() => document.body.innerText)).slice(0, 800)); });
    }),
  ]);
  fs.writeFileSync(`${OUT}/meta.json`, JSON.stringify(meta, null, 1)); await b.close();
})();
