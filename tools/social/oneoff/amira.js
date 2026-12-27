// Phone screens of a real trip to Argentina, built live by the site's own planner as a test guest.
// The guest and its trip are deleted at the end.
const fs = require('fs'); const { chromium } = require('playwright');
const OUT = process.argv[2]; const BASE = 'https://tripmaker.co.il'; fs.mkdirSync(OUT, { recursive: true });
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const log = []; const say = (...a) => { const s = a.join(' '); console.log(s); log.push(s); };
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: UA, locale: 'he-IL', timezoneId: 'Asia/Jerusalem', colorScheme: 'dark', serviceWorkers: 'block', extraHTTPHeaders: {} });
  await ctx.route('**/api/**', (r) => r.continue({ headers: { ...r.request().headers(), 'x-tripmaker-test': '1' } }));
  await ctx.addInitScript(() => { try { localStorage.setItem('tm_analytics_optout', '1'); } catch {} });
  const p = await ctx.newPage(); let n = 0; const snap = async (t) => p.screenshot({ path: `${OUT}/${String(n++).padStart(2, '0')}-${t}.jpg`, type: 'jpeg', quality: 60, scale: 'css' });
  const hide = () => p.evaluate(() => { document.querySelectorAll('[title*="קוד הטיול"]').forEach((e) => e.remove()); document.querySelectorAll('.toast,.install-banner,#install-banner,.push-card,.cookie-banner,#ask-ai-pill').forEach((e) => e.remove()); });
  try {
    await p.goto(`${BASE}/plan?dest=${encodeURIComponent('ארגנטינה')}&cc=ar&country=${encodeURIComponent('ארגנטינה')}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await p.waitForTimeout(5000);
    const go = async (f) => { for (let i = 0; i < 6; i++) { try { return await p.evaluate(f); } catch (e) { say('  nav'); await p.waitForTimeout(2500); } } return []; }; const want = [/מאשר|^אישור|^הבנתי/, /^לבנות את הטיול/, /לבנות את הטיול/, /אהבתי|שומרים|נשמע טוב|מתאים לי/, /ממשיכים|המשך|הלאה/, /לפתוח את הטיול|לטיול/];
    const done = {}; let quiet = 0;
    for (let k = 0; k < 90 && !/\/trip\/\d/.test(p.url()); k++) {
      const bs = await go(() => [...document.querySelectorAll('button, a.btn, [role=button], .pc-actions *, li')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 4 && r.height > 4 && !e.disabled && getComputedStyle(e).visibility !== 'hidden'; }).map((e) => e.textContent.trim().replace(/\s+/g, ' ').slice(0, 50)).filter(Boolean));
      say('STEP', k, p.url().replace(/\d{6}/, 'CODE'), JSON.stringify([...new Set(bs)].slice(0, 40)));
      let hit = null; for (const w of want) { const t = bs.find((x) => w.test(x) && (done[x] || 0) < 3); if (t) { hit = t; break; } }
      if (hit) { done[hit] = (done[hit] || 0) + 1; say(' CLICK', hit); await snap('s' + k); await p.locator('button, a.btn, [role=button]').filter({ hasText: hit.slice(0, 40) }).last().click({ timeout: 4000 }).catch((e) => say('  x', e.message.slice(0, 120))); quiet = 0; } else { quiet++; if (quiet % 4 === 1) await snap('w' + k); }
      await p.waitForTimeout(hit ? 2500 : 5000); if (quiet > 26) break;
    }
    say('URL', p.url().replace(/\d{6}/, 'CODE')); await p.waitForSelector('.stop-card', { timeout: 200000 }).catch(() => say('no stops')); await p.waitForTimeout(25000); await hide(); await snap('trip');
    say('TEXT', (await p.evaluate(() => document.body.innerText)).replace(/\d{3} ?\d{3}/g, 'CODE').slice(0, 5000));
    const shut = async () => { await p.locator('button', { hasText: 'לא עכשיו' }).last().click({ timeout: 3000 }).catch(() => {}); await p.waitForTimeout(1200); await hide(); };
    await shut(); for (let i = 0; i < 24; i++) { const t = await p.evaluate(() => document.body.innerText); if (!/צפי בונה עכשיו/.test(t)) break; await p.waitForTimeout(6000); } await p.waitForTimeout(6000); await shut();
    await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(6000); await hide(); await p.screenshot({ path: `${OUT}/top.png` });
    const run = async (name, to, step) => { let k = 0; for (let y = 0; y <= to; y += step) { await p.evaluate((v) => window.scrollTo({ top: v, behavior: 'instant' }), y); await p.waitForTimeout(90); if (k % 12 === 0) await hide(); await p.screenshot({ path: `${OUT}/${name}-${String(k++).padStart(3, '0')}.jpg`, type: 'jpeg', quality: 90 }); } };
    await p.evaluate(() => window.scrollTo(0, 1500)); await p.waitForTimeout(3000); await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(1500); await run('d1', 1100, 22);
    for (const d of [7, 6, 8, 9]) { await p.evaluate(() => window.scrollTo(0, 0)); await p.locator(`.cds-btn[data-day="${d}"]`).first().click({ timeout: 5000 }).catch((e) => say('day', d, e.message.slice(0, 80))); await p.waitForTimeout(5000); await hide(); await p.evaluate(() => { const c = document.querySelector('.stop-card'); if (c) window.scrollTo(0, c.getBoundingClientRect().top + scrollY - 330); }); await p.waitForTimeout(2500); await p.screenshot({ path: `${OUT}/day${d}.png` }); }
    await p.evaluate(() => window.scrollTo(0, 0)); await p.locator('button', { hasText: 'כל הימים' }).first().click({ timeout: 5000 }).catch((e) => say('all', e.message.slice(0, 80))); await p.waitForTimeout(4000); await hide(); await p.screenshot({ path: `${OUT}/all.png` }); await p.evaluate(() => window.scrollTo(0, 500)); await p.waitForTimeout(1500); await p.screenshot({ path: `${OUT}/all2.png` });
    const m = p.url().match(/\d{6}/); if (m) { const j = await p.evaluate(async (c) => { const k = localStorage.getItem('tripmaker_token'); const r = await fetch(`/api/trips/code/${c}`, { headers: { Authorization: `Bearer ${k}` } }); return r.json(); }, m[0]); fs.writeFileSync(`${OUT}/trip.json`, JSON.stringify({ title: j.trip && j.trip.title, days: j.trip && j.trip.days, desc: j.trip && j.trip.description, items: (j.items || []).map((i) => [i.day_number, i.time_label, i.title, i.category, i.area]) }, null, 1)); }
  } catch (e) { say('ERR', e.message.slice(0, 500)); await snap('err').catch(() => {}); }
  finally {
    const r = await p.evaluate(async () => { const k = localStorage.getItem('tripmaker_token'); if (!k) return 'no guest'; const x = await fetch('/api/me/delete', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${k}` }, body: JSON.stringify({ confirm: true }) }); return x.status + ' ' + (await x.text()).slice(0, 80); }).catch((e) => e.message.slice(0, 100));
    say('GONE', r); fs.writeFileSync(`${OUT}/log.txt`, log.join('\n').replace(/\d{6}/g, 'CODE')); await b.close();
  }
})();
