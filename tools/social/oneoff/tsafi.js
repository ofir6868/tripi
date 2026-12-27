// One-off (Instagram: meet Tsafi). Tries Tsafi's abilities on the live site as a guest of its
// own, marked as a test, photographs what a phone shows, and deletes the trips and the guest.
const fs = require('fs'); const { chromium } = require('playwright');
const OUT = process.argv[2]; const BASE = 'https://tripmaker.co.il'; fs.mkdirSync(OUT, { recursive: true });
const ONLY = (process.env.ONLY || '').split(',').filter(Boolean);
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function api(p, { method = 'GET', token, body } = {}) {
  const r = await fetch(BASE + p, { method, headers: { 'content-type': 'application/json', 'x-tripmaker-test': '1', 'user-agent': 'tripmaker-qa-walk', ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const t = await r.text(); if (!r.ok) throw new Error(`${method} ${p} ${r.status} ${t.slice(0, 200)}`); try { return JSON.parse(t); } catch { return t; }
}
const D = (name, he, q, lat, lon) => ({ name: he, country: 'יפן', query: q, lat, lon });
const TOKYO = D('', 'טוקיו', 'Tokyo, Japan', 35.6762, 139.6503); const KYOTO = D('', 'קיוטו', 'Kyoto, Japan', 35.0116, 135.7681); const OSAKA = D('', 'אוסקה', 'Osaka, Japan', 34.6937, 135.5023);
const PLAN = fs.readFileSync(__dirname + '/plan.txt', 'utf8');
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] });
  const tk = await b.newPage({ viewport: { width: 860, height: 1100 }, deviceScaleFactor: 2 });
  await tk.goto('file://' + __dirname + '/ticket.html'); await tk.screenshot({ path: `${OUT}/ticket.png` });
  for (const n of ['menu', 'hotel']) { await tk.setViewportSize({ width: 760, height: 760 }); await tk.goto('file://' + __dirname + `/${n}.html`); await tk.screenshot({ path: `${OUT}/doc-${n}.png` }); }
  await tk.close();
  const g = await api('/api/auth/guest', { method: 'POST' }); const token = g.token;
  await api('/api/me/ai', { method: 'POST', token, body: { ok: true } });
  const trips = [];
  const mk = async (title, dests, days, start, state = {}) => { const t = await api('/api/trips', { method: 'POST', token, body: { title, destination: dests.map((d) => d.name).join(' · '), country: 'יפן', emoji: '🇯🇵', destinations: dests, days, start_date: start, draft: true, items: [], plan_state: { interests: [], notes: '', ...state } } }); trips.push(t); return t; };
  const open = async (path) => {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: UA, locale: 'he-IL', timezoneId: 'Asia/Jerusalem', colorScheme: 'dark', serviceWorkers: 'block' });
    await ctx.addInitScript(([t, u]) => { try { localStorage.setItem('tripmaker_token', t); localStorage.setItem('tripmaker_user', JSON.stringify(u)); localStorage.setItem('tm_ai_ok', '1'); localStorage.setItem('tm_trips_seen', JSON.stringify(Array(5).fill('x'))); localStorage.setItem('tm_analytics_optout', '1'); } catch {} }, [token, g.user]);
    const p = await ctx.newPage(); p.on('pageerror', (e) => console.log('pageerror', e.message.slice(0, 160)));
    await p.goto(BASE + path, { waitUntil: 'domcontentloaded', timeout: 45000 }); return p;
  };
  const snap = (p, n) => p.screenshot({ path: `${OUT}/${n}.png` }).then(() => console.log('shot', n));
  const thread = async (t) => (await api(`/api/trips/code/${t.share_code}/plan`, { token }));
  const waitAi = async (t, n, ms = 150000) => { const until = Date.now() + ms; while (Date.now() < until) { const th = await thread(t); const ai = th.messages.filter((m) => m.role === 'ai'); if (ai.length > n) return ai; await sleep(2500); } throw new Error('no answer'); };
  const dump = async (t, n) => { const th = await thread(t); const tr = await api(`/api/trips/code/${t.share_code}`, { token }); fs.writeFileSync(`${OUT}/${n}.json`, JSON.stringify({ messages: th.messages, items: tr.items, hotels: tr.hotels, moments: tr.moments, trip: tr.trip }, null, 1)); return tr; };
  const chat = async (t) => { const p = await open(`/trip/${t.share_code}#plan`); await p.locator('#plan-input').waitFor({ timeout: 40000 }); await waitAi(t, 0); await sleep(3500); return p; };
  const say = async (p, t, text) => { const n = (await thread(t)).messages.filter((m) => m.role === 'ai').length; if (text) { await p.locator('#plan-input').fill(text); await sleep(400); } await p.locator('#plan-form .cp-send').click(); await sleep(1500); return [n, () => waitAi(t, n)]; };
  const job = async (name, f) => { if (ONLY.length && !ONLY.includes(name)) return; const t0 = Date.now(); try { await f(); console.log('ok', name, Math.round((Date.now() - t0) / 1000) + 's'); } catch (e) { console.log('FAILED', name, e.message.slice(0, 500)); } };
  const approve = async (p) => { const ok = p.locator('button:visible').filter({ hasText: /^\s*(אישור|אשרו|מאשרים|כן|להוסיף|הוסיפו|לאשר)/ }).last(); if (await ok.count()) { console.log('press', (await ok.innerText()).trim()); await ok.click(); await sleep(5000); } else console.log('no approve button'); };
  try {
    await Promise.all([
      job('ticket', async () => {
        const t = await mk('יפן', [TOKYO, KYOTO, OSAKA], 10, null); const p = await chat(t); await snap(p, 'ticket-0');
        await p.locator('#plan-plus').click(); await sleep(700); await snap(p, 'menu'); await p.keyboard.press('Escape');
        await p.locator('input[type=file]').first().setInputFiles(`${OUT}/ticket.png`); await sleep(1200); await snap(p, 'ticket-1');
        await p.waitForTimeout(25000); await snap(p, 'ticket-2');
        const [, w] = await say(p, t, 'זה הכרטיס שלנו'); await w(); await sleep(3000); await snap(p, 'ticket-3'); await dump(t, 'ticket-a'); await approve(p); await snap(p, 'ticket-4'); await dump(t, 'ticket-b');
        await p.goto(`${BASE}/trip/${t.share_code}`); await sleep(14000); await snap(p, 'ticket-5');
      }),
      job('video', async () => {
        const t = await mk('טוקיו', [TOKYO], 5, '2027-03-22'); const p = await chat(t);
        for (const [i, u] of ['https://www.youtube.com/watch?v=aXGbLPlgm9s', 'https://www.youtube.com/watch?v=Vv2ZJdUHEQs', 'https://www.youtube.com/watch?v=9rhXKWPYDl0'].entries()) {
          const [, w] = await say(p, t, u); await snap(p, `video-${i}-sent`); await w(); await sleep(5000); await snap(p, `video-${i}-answer`);
        }
        await dump(t, 'video');
      }),
      job('import', async () => {
        const t = await mk('יפן', [TOKYO, KYOTO, OSAKA], 10, '2027-03-22'); const p = await chat(t);
        await p.locator('.tp-tool-import, #plan-plus').first().click(); await sleep(700);
        if (!(await p.locator('.imp-text').count())) await p.locator('.cp-item').filter({ hasText: 'ייבוא' }).click();
        await p.locator('.imp-text').fill(PLAN); await sleep(700); await snap(p, 'import-1');
        await p.locator('.imp-mode[data-mode=rebuild]').click(); await sleep(6000); await snap(p, 'import-2');
        const until = Date.now() + 240000; while (Date.now() < until) { const tr = await api(`/api/trips/code/${t.share_code}`, { token }); if (tr.items.length) break; await sleep(4000); }
        await sleep(5000); await snap(p, 'import-3'); await dump(t, 'import');
        await p.goto(`${BASE}/trip/${t.share_code}`); await p.waitForSelector('.hero-globe.is-ready', { timeout: 45000 }).catch(() => console.log('no globe')); await sleep(9000); await snap(p, 'import-4');
        await p.evaluate(() => window.scrollBy(0, 650)); await sleep(2500); await snap(p, 'import-5');
      }),
      job('wa', async () => {
        const t = await mk('טוקיו', [TOKYO], 5, '2027-03-22'); const p = await chat(t);
        await p.locator('.tp-tool-import').first().click(); await p.locator('.imp-text').fill(fs.readFileSync(__dirname + '/wa.txt', 'utf8')); await sleep(700); await snap(p, 'wa-1');
        await p.locator('.imp-mode[data-mode=rebuild]').click();
        const until = Date.now() + 200000; while (Date.now() < until) { const tr = await api(`/api/trips/code/${t.share_code}`, { token }); if (tr.items.length) break; await sleep(4000); }
        await sleep(5000); await snap(p, 'wa-2'); await dump(t, 'wa');
      }),
      job('docs', async () => {
        const t = await mk('טוקיו', [TOKYO], 6, '2027-03-22'); const p = await chat(t);
        for (const [n, m] of [['menu', 'מה כתוב בתפריט? אחד מאיתנו לא אוכל חזיר'], ['hotel', 'זה המלון שלנו']]) { await p.locator('input[type=file]').first().setInputFiles(`${OUT}/doc-${n}.png`); await sleep(22000); const [, w] = await say(p, t, m); await w(); await sleep(4000); await snap(p, `docs-${n}`); }
        await dump(t, 'docs');
      }),
      job('menu2', async () => {
        const t = await mk('טוקיו', [TOKYO], 6, '2027-03-22'); const p = await chat(t);
        await p.locator('input[type=file]').first().setInputFiles(__dirname + '/menu-photo.jpg'); await sleep(30000); const [, w] = await say(p, t, 'מה כתוב פה? אחד מאיתנו לא אוכל חזיר'); await w(); await sleep(4000); await snap(p, 'menu2'); await dump(t, 'menu2');
      }),
      job('extra', async () => {
        const t = await mk('טוקיו', [TOKYO], 5, '2027-03-22'); const p = await chat(t);
        for (const [i, m] of ['ביום 2 יורד גשם כל היום. מה עושים?', 'איפה אוכלים ראמן טוב ליד שינג׳וקו, עד 50 שקל?'].entries()) { const [, w] = await say(p, t, m); await w(); await sleep(4000); await snap(p, `extra-${i}`); }
        await dump(t, 'extra');
      }),
    ]);
  } finally {
    for (const t of trips) await api(`/api/trips/${t.id}`, { method: 'DELETE', token }).then(() => console.log('deleted trip')).catch((e) => console.log('delete failed', t.id, e.message));
    await api('/api/me/delete', { method: 'POST', token, body: { confirm: true } }).then(() => console.log('deleted guest')).catch((e) => console.log('guest delete failed', e.message));
    await b.close();
  }
})();
