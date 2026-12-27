// One-off (Instagram: meet Tsafi). Does a bus ticket handed to Tsafi really ring before the bus?
// A test guest in real Chrome with real push, on the live site. Everything is deleted at the end.
const fs = require('fs'); const { chromium } = require('playwright');
const OUT = process.argv[2]; const BASE = 'https://tripmaker.co.il'; fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
async function api(p, { method = 'GET', token, body } = {}) {
  const r = await fetch(BASE + p, { method, headers: { 'content-type': 'application/json', 'x-tripmaker-test': '1', 'user-agent': 'tripmaker-qa-walk', ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const t = await r.text(); if (!r.ok) throw new Error(`${method} ${p} ${r.status} ${t.slice(0, 200)}`); try { return JSON.parse(t); } catch { return t; }
}
const jst = (d) => new Date(d.getTime() + 2 * 3600e3).toISOString();
(async () => {
  const dep = new Date(Math.ceil((Date.now() + (240 + 9) * 60e3) / 60e3) * 60e3); const J = jst(dep); const day = J.slice(0, 10); const hm = J.slice(11, 16); log('bus leaves', J, 'Israel time');
  const nice = new Date(day + 'T00:00:00Z').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  const ctx = await chromium.launchPersistentContext('/tmp/chrome-profile', { channel: 'chrome', headless: false, viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: 'he-IL', timezoneId: 'Asia/Jerusalem', colorScheme: 'dark', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  await ctx.grantPermissions(['notifications'], { origin: BASE });
  const tk = await ctx.newPage(); await tk.setContent(`<meta charset=utf8><style>body{margin:0;background:#fff;font:15px/1.5 Arial;color:#14203a;padding:22px}h1{font-size:21px}b{font-size:30px}</style><h1>E-Ticket</h1>Booking no. <strong>TK-204815</strong><hr><p>${nice}</p><p>From <strong>TLV Tel Aviv, Ben Gurion, Terminal 3</strong><br>Departure <b>${hm}</b></p><p>To <strong>NRT Tokyo Narita</strong></p><p>Flight <strong>TM 318</strong> · Economy · Seat <b>34K</b></p>`); await tk.screenshot({ path: `${OUT}/bus-ticket.png` }); await tk.close();
  const g = await api('/api/auth/guest', { method: 'POST' }); const token = g.token; await api('/api/me/ai', { method: 'POST', token, body: { ok: true } });
  await ctx.addInitScript(([t, u]) => { try { localStorage.setItem('tripmaker_token', t); localStorage.setItem('tripmaker_user', JSON.stringify(u)); localStorage.setItem('tm_ai_ok', '1'); localStorage.setItem('tm_analytics_optout', '1'); localStorage.setItem('tm_push_asked', '1'); } catch {} }, [token, g.user]);
  let trip; const p = await ctx.newPage(); p.on('pageerror', (e) => log('pageerror', e.message.slice(0, 160)));
  const snap = (n) => p.screenshot({ path: `${OUT}/${n}.png` }).then(() => log('shot', n));
  const notes = () => p.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); return (await r.getNotifications()).map((n) => ({ title: n.title, body: n.body, tag: n.tag, icon: String(n.icon).slice(0, 200000), url: n.data && n.data.url, actions: (n.actions || []).map((a) => a.title) })); });
  try {
    const D = (name, q, lat, lon) => ({ name, country: 'יפן', query: q, lat, lon });
    const start = new Date(new Date(day).getTime() - 0).toISOString().slice(0, 10);
    trip = await api('/api/trips', { method: 'POST', token, body: { title: 'יפן', destination: 'טוקיו', country: 'יפן', emoji: '🇯🇵', destinations: [D('טוקיו', 'Tokyo, Japan', 35.6762, 139.6503)], days: 7, start_date: start, draft: true, items: [], plan_state: { interests: [], notes: '' } } });
    await p.goto(`${BASE}/trip/${trip.share_code}`, { waitUntil: 'domcontentloaded' }); await sleep(6000);
    const on = await p.evaluate(async () => { try { await navigator.serviceWorker.ready; await TRIPMAKER_PUSH.enable(); return { ok: await TRIPMAKER_PUSH.state(), needsInstall: TRIPMAKER_PUSH.needsInstall, ep: (await (await navigator.serviceWorker.getRegistration()).pushManager.getSubscription()).endpoint.split('/')[2] }; } catch (e) { return { error: e.message }; } }); log('push', JSON.stringify(on));
    await p.goto(`${BASE}/trip/${trip.share_code}#plan`); await p.reload(); await p.locator('#plan-input').waitFor({ timeout: 40000 });
    const ai = async () => (await api(`/api/trips/code/${trip.share_code}/plan`, { token })).messages.filter((m) => m.role === 'ai'); for (let i = 0; i < 40 && !(await ai()).length; i++) await sleep(2000);
    const n = (await ai()).length; await p.locator('input[type=file]').first().setInputFiles(`${OUT}/bus-ticket.png`); await sleep(9000);
    await p.locator('#plan-input').fill('זה הכרטיס שלי. תזכיר לי 4 שעות לפני הטיסה'); await sleep(300); await p.locator('#plan-form .cp-send').click(); log('ticket sent');
    let a = []; for (let i = 0; i < 60; i++) { a = await ai(); if (a.length > n) break; await sleep(2000); } await sleep(3500); await snap('m1-chat'); log('answer:', a.length > n ? a[a.length - 1].text : 'none');
    let list = (await api(`/api/trips/code/${trip.share_code}/moments`, { token })); fs.writeFileSync(`${OUT}/moments.json`, JSON.stringify(list, null, 1)); const m = list.moments[0]; if (!m) throw new Error("no reminder was written"); if (m.lead_minutes !== 240) throw new Error("lead is " + m.lead_minutes);
    log('reminder', m.kind, m.title, m.local_time, m.tz, 'lead', m.lead_minutes, 'docs', JSON.stringify(m.docs), 'hour right:', m.local_time.slice(0, 16) === `${day}T${hm}`); const due = new Date(m.starts_at).getTime() - m.lead_minutes * 60e3; log('due', new Date(due).toISOString().slice(11, 19));
    const t0 = Date.now(); const r = await api(`/api/trips/code/${trip.share_code}/moments/test`, { method: 'POST', token }); log('test push', JSON.stringify(r)); let got = [];
    for (let i = 0; i < 40; i++) { got = (await notes()).filter((x) => x.tag === 'moment-test'); if (got.length) break; await sleep(500); } log('test push on the device:', got.length ? `after ${Date.now() - t0}ms` : 'NOT in 20s', got[0] && got[0].title, '|', got[0] && got[0].body);
    await p.goto(`${BASE}/trip/${trip.share_code}`); await sleep(4000); await p.goto('about:blank'); await sleep(500); await p.goto(`${BASE}/trip/${trip.share_code}#moments`); await sleep(5000); await snap('m2-reminders');
    await p.goto(`${BASE}/trip/${trip.share_code}`); await sleep(9000); await snap('m5-trip'); await p.evaluate(() => window.scrollBy(0, 420)); await sleep(2500); await snap('m6-day1');
    // the page of the trip rings by itself when someone opens it, so wait on another page of the site
    await p.goto(`${BASE}/icon.svg`); await p.goto(`${BASE}/manifest.json`); const w = await ctx.newPage(); await w.goto(`${BASE}/js/moment-kinds.js`);
    const q = () => w.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration('/'); return r ? (await r.getNotifications()).map((n) => ({ title: n.title, body: n.body, tag: n.tag, icon: String(n.icon), url: n.data && n.data.url, actions: (n.actions || []).map((a) => a.title) })) : null; });
    let real = null; const end = due + 6 * 60e3; while (Date.now() < end) { const l = await q().catch((e) => { log('poll', e.message.slice(0, 80)); return []; }); real = (l || []).find((x) => x.tag !== 'moment-test'); if (real) break; await sleep(1000); }
    if (real) { log('REAL push arrived', Math.round((Date.now() - due) / 1000), 's after its minute:', real.title, '|', real.body, '|', real.url, JSON.stringify(real.actions)); fs.writeFileSync(`${OUT}/push.json`, JSON.stringify(real, null, 1)); if (/^data:image\/png/.test(real.icon)) fs.writeFileSync(`${OUT}/push-icon.png`, Buffer.from(real.icon.split(',')[1], 'base64')); } else log('REAL push did NOT arrive by', new Date().toISOString().slice(11, 19));
    list = await api(`/api/trips/code/${trip.share_code}/moments`, { token }); log('server says', JSON.stringify(list.moments.map((x) => [x.title, x.notified_at, x.reached])));
    // the tap, with no network at all
    await ctx.setOffline(true); await p.goto(`${BASE}/trip/${trip.share_code}#moment-${m.id}`, { waitUntil: 'domcontentloaded' }).catch((e) => log('offline open', e.message.slice(0, 100))); await sleep(9000); await snap('m3-offline-sheet');
    log('offline ticket on screen:', JSON.stringify(await p.evaluate(() => { const i = document.querySelector('.mo-doc-img'); return i ? { w: i.naturalWidth, text: i.closest('.mo-doc').innerText } : null; }))); if (await p.locator('.mo-doc-img').count()) { await p.locator('.mo-doc-img').first().click(); await sleep(1500); await snap('m4-offline-ticket'); }
    await ctx.setOffline(false);
  } catch (e) { log('FAILED', e.message.slice(0, 500)); await snap('failed').catch(() => {}); } finally {
    await ctx.setOffline(false).catch(() => {}); await p.goto(`${BASE}/`).catch(() => {}); await p.evaluate(() => TRIPMAKER_PUSH.disable()).then(() => log('push off')).catch((e) => log('push off failed', e.message.slice(0, 100)));
    if (trip) await api(`/api/trips/${trip.id}`, { method: 'DELETE', token }).then(() => log('deleted trip')).catch((e) => log('trip delete failed', e.message));
    await api('/api/me/delete', { method: 'POST', token, body: { confirm: true } }).then(() => log('deleted guest')).catch((e) => log('guest delete failed', e.message)); await ctx.close();
  }
})();
