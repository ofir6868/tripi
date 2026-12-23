#!/usr/bin/env node
// What moving between pages feels like, in numbers and in film.
//
// walk.js looks at screens; this looks at what is between them. It walks the site the way
// a traveller does — home, my trips, a trip, its tabs, a sub-screen, back, back — in one
// browser context (so the service worker and the caches behave as on a phone), and for
// every hop it records, on the page's own clock:
//   reply    tap → the new page is on screen in any form (the old one is gone)
//   header   tap → the site header is there again (0 = it never left)
//   content  tap → the thing the page is for (a trip's title, the trips list, …)
//   loader   how long a full-screen loader or a skeleton stood in between
//   shift    layout shift after the content landed (Chromium)
//   blank    frames of the film with nothing on them but the background
// The film of each hop is cut from the video: a strip (one frame every 80 ms) and an mp4.
//
// Run:  node tools/qa/pages.js --out qa-pages [--engine chromium|webkit] [--base URL] [--cpu 4]
// The trips it makes are deleted at the end, only those (walk.js's rule).
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const pw = require('playwright');

const args = process.argv.slice(2);
const opt = (name, dflt) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : dflt; };
const BASE = opt('base', 'https://tripmaker.co.il').replace(/\/$/, '');
const LIVE = 'https://tripmaker.co.il'; // the public trip the walk copies is read from here
const OUT = path.resolve(opt('out', 'qa-pages'));
const ENGINE = opt('engine', 'chromium');
const CPU = Number(opt('cpu', args.includes('--quick') ? '1' : '4'));
const SOURCE_TRIP = opt('source', '731502');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
for (const d of ['strips', 'clips', 'video', 'shots']) fs.mkdirSync(path.join(OUT, d), { recursive: true });

// for a film to look at: no globes (a runner has no graphics card, and drawing them stops the
// picture for seconds) and one pixel a pixel, so the recorder keeps up with the movement
const FILM = args.includes('--film');
const PHONE = {
  viewport: { width: 390, height: 844 }, deviceScaleFactor: FILM ? 1 : 2, isMobile: ENGINE === 'chromium', hasTouch: true,
  userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1',
  locale: 'he-IL', timezoneId: 'Asia/Jerusalem', colorScheme: 'dark',
};
const LAUNCH = ENGINE === 'chromium'
  ? { args: FILM ? [] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'], ignoreDefaultArgs: ['--disable-back-forward-cache'] }
  : {};

async function api(base, pathname, { method = 'GET', token, body } = {}) {
  const r = await fetch(base + pathname, {
    method,
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}), 'user-agent': 'tripmaker-qa-walk', 'x-tripmaker-test': '1' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await r.text();
  let json = null; try { json = JSON.parse(text); } catch { /* */ }
  if (!r.ok) throw new Error(`${method} ${pathname} → ${r.status} ${text.slice(0, 200)}`);
  return json;
}

const MADE = [];
async function makeTrips() {
  const guest = await api(BASE, '/api/auth/guest', { method: 'POST' });
  const src = await api(LIVE, `/api/trips/code/${SOURCE_TRIP}`);
  const t = src.trip;
  const iso = (d) => d.toISOString().slice(0, 10);
  const COVERS = [t.cover_image,
    'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?auto=format&fit=crop&w=1200&q=70',
    'https://images.unsplash.com/photo-1613395877344-13d4a8e0d49e?auto=format&fit=crop&w=1200&q=70',
    'https://images.unsplash.com/photo-1552465011-b4e21bf6e79a?auto=format&fit=crop&w=1200&q=70'];
  // seven trips: enough for /my to scroll, the first one with a whole route
  for (let i = 0; i < 7; i++) {
    const start = new Date(Date.now() + (30 + i * 40) * 86400e3);
    const end = new Date(start.getTime() + (Math.max(t.days || 1, 1) - 1) * 86400e3);
    const full = i === 0 || i === 4;
    const trip = await api(BASE, '/api/trips', {
      method: 'POST', token: guest.token,
      body: {
        title: i ? `${t.title} ${i + 1}` : t.title, destination: t.destination, country: t.country, description: t.description,
        cover_image: COVERS[i % 4], emoji: t.emoji, destinations: t.destinations, days: t.days,
        start_date: iso(start), end_date: iso(end), draft: false,
        items: !full ? [] : [
          { day_number: 1, time_label: '06:10', title: `טיסה מתל אביב ל${t.destination || 'יעד'}`, category: 'נסיעה' },
          { day_number: 1, time_label: '09:20', title: `נחיתה ב${t.destination || 'יעד'}`, category: 'נסיעה' },
          ...(src.items || []).map((it) => ({
            day_number: it.day_number, time_label: it.time_label, title: it.title, note: it.note,
            place_query: it.place_query, category: it.category, area: it.area, lat: it.lat, lon: it.lon,
            google_place_id: it.google_place_id, osm_type: it.osm_type, osm_id: it.osm_id,
          })),
        ],
      },
    });
    MADE.push({ id: trip.id, token: guest.token, code: trip.share_code });
  }
  return guest;
}
async function removeTrips() {
  for (const m of MADE) await api(BASE, `/api/trips/${m.id}`, { method: 'DELETE', token: m.token }).catch((e) => console.error('delete failed:', e.message));
  console.log(`${MADE.length} test trips deleted`);
}

// ---- the page's own clock ----------------------------------------------------------------
// Runs in every document, before its scripts: each frame it asks what is on screen and
// reports every change with the wall clock, so a hop across two documents is one timeline.
function probe() {
  const send = (o) => { try { window.__qa && window.__qa({ at: Date.now(), path: location.pathname + location.hash, ...o }); } catch { /* */ } };
  const vis = (el) => { if (!el) return false; const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2 || r.bottom < 0 || r.top > innerHeight) return false; const c = getComputedStyle(el); return c.visibility !== 'hidden' && +c.opacity > 0.05 && c.display !== 'none'; };
  const any = (sel) => [...document.querySelectorAll(sel)].some(vis);
  const look = () => {
    const p = location.pathname;
    const s = {
      header: any('.site-header'),
      loader: !!document.querySelector('.trip-loader:not(.done)') && vis(document.getElementById('trip-loader')),
      skeleton: p === '/my' ? any('.my-next-skl, .mt-row-skl') : p === '/' ? any('.ht-skl-next, .ht-skl-tile') : p.startsWith('/trip/') ? any('#days-container .skl, #trip-title .skl') : false,
      page: (document.querySelector('.trip-page:not([hidden]):not(.tp-leaving)') || {}).id || '',
    };
    s.title = p === '/my' ? any('.my-next:not(.my-next-skl), .mt-row:not(.mt-row-skl), .my-empty')
      : p === '/' ? any('.ht-next a, .hx-title')
        : p === '/plan' ? any('.pc-b')
          : p.startsWith('/trip/') ? (!s.loader && any('#trip-title [data-no-i18n], #trip-title .th-name')) : any('h1, h2');
    s.body = p.startsWith('/trip/') ? (!s.loader && !!document.querySelector('.cal-devt, .stop-card:not(.skl-stop), .cal-cell:not(.skl-cell)')) : s.title;
    return s;
  };
  let last = '';
  const tick = () => {
    if (document.body) { const s = look(); const k = JSON.stringify(s); if (k !== last) { last = k; send({ kind: 'state', ...s, y: Math.round(scrollY) }); } }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  // what the page asked our server for, and when it was answered (ms since the page began)
  try { new PerformanceObserver((l) => l.getEntries().forEach((en) => { if (/\/api\//.test(en.name) && en.name.startsWith(location.origin)) send({ kind: 'api', what: en.name.slice(location.origin.length, location.origin.length + 70), from: Math.round(en.startTime), sent: Math.round(en.requestStart), first: Math.round(en.responseStart), end: Math.round(en.responseEnd), worker: Math.round(en.workerStart) }); })).observe({ type: 'resource', buffered: true }); } catch { /* */ }
  try { new PerformanceObserver((l) => l.getEntries().forEach((en) => { if (en.name.startsWith('tm:')) send({ kind: 'mark', what: en.name, ms: Math.round(en.startTime) }); })).observe({ type: 'mark', buffered: true }); } catch { /* */ }
  // where a page's start goes: its scripts' way here, their run, and the frames that never came
  addEventListener('load', () => setTimeout(() => {
    const n = performance.getEntriesByType('navigation')[0] || {};
    const js = performance.getEntriesByType('resource').filter((r) => /\.js(\?|$)/.test(r.name) && r.startTime < n.domContentLoadedEventStart);
    send({ kind: 'boot', html: Math.round(n.responseEnd), parsed: Math.round(n.domInteractive), ran: Math.round(n.domContentLoadedEventStart), dcl: Math.round(n.domContentLoadedEventEnd), scripts: js.length,
      jsFrom: Math.round(Math.min(...js.map((r) => r.startTime))), jsTo: Math.round(Math.max(...js.map((r) => r.responseEnd))), slow: js.map((r) => [r.name.split('/').pop().split('?')[0], Math.round(r.startTime), Math.round(r.responseEnd)]).sort((x, y) => y[2] - x[2]).slice(0, 6), worker: js.filter((r) => r.workerStart).length });
  }, 0));
  let beat = performance.now();
  const beatOn = () => { const t = performance.now(); if (t - beat > 90 && t < 9000) send({ kind: 'gap', from: Math.round(beat), ms: Math.round(t - beat) }); beat = t; requestAnimationFrame(beatOn); };
  requestAnimationFrame(beatOn);
  addEventListener('pointerup', () => send({ kind: 'tap' }), true);
  addEventListener('pageshow', (e) => send({ kind: 'pageshow', persisted: e.persisted, y: Math.round(scrollY) }));
  addEventListener('popstate', (e) => send({ kind: 'popstate', ua: !!e.hasUAVisualTransition }));
  addEventListener('pagereveal', (e) => send({ kind: 'reveal', nav: document.documentElement.dataset.nav || '', fold: !!document.getElementById('tm-fold'), kids: document.body ? document.body.children.length : -1, cls: document.documentElement.className, y: Math.round(scrollY), vt: !!e.viewTransition, types: e.viewTransition && e.viewTransition.types ? [...e.viewTransition.types] : [] }));
  // the film itself: how long it ran and how many frames it was drawn in (the video drops most of them)
  addEventListener('pagereveal', (e) => {
    if (!e.viewTransition) return;
    const t0 = performance.now(); let frames = 0, on = true, gap = 0, at = t0;
    const count = () => { if (!on) return; const n = performance.now(); gap = Math.max(gap, n - at); at = n; frames++; requestAnimationFrame(count); };
    e.viewTransition.ready.then(() => { const names = document.getAnimations().map((a) => a.animationName).filter((n) => n && n.startsWith('pg-')); requestAnimationFrame(count); return names; }, (x) => ['skipped: ' + x]).then((names) => e.viewTransition.finished.finally(() => { on = false; send({ kind: 'film', ms: Math.round(performance.now() - t0), frames, gap: Math.round(gap), names }); }));
  });
  try { new PerformanceObserver((l) => l.getEntries().forEach((en) => { if (en.value > 0.002) send({ kind: 'shift', value: +en.value.toFixed(4), had: en.hadRecentInput, what: (en.sources || []).slice(0, 4).map((x) => `${x.node ? (x.node.id ? '#' + x.node.id : (x.node.className || x.node.nodeName)) : '?'} ${Math.round(x.previousRect.x)},${Math.round(x.previousRect.y)},${Math.round(x.previousRect.width)}x${Math.round(x.previousRect.height)}>${Math.round(x.currentRect.x)},${Math.round(x.currentRect.y)},${Math.round(x.currentRect.width)}x${Math.round(x.currentRect.height)}`) }); })).observe({ type: 'layout-shift', buffered: true }); } catch { /* */ }
  try { new PerformanceObserver((l) => l.getEntries().forEach((en) => send({ kind: 'long', ms: Math.round(en.duration) }))).observe({ type: 'longtask' }); } catch { /* */ }
}

(async () => {
  const guest = await makeTrips();
  const main = MADE[0];
  const browser = await pw[ENGINE].launch(LAUNCH);
  const report = { base: BASE, engine: ENGINE, version: browser.version(), cpu: ENGINE === 'chromium' ? CPU : 1, at: new Date().toISOString(), hops: [], facts: [] };
  let ctx;
  try {
    ctx = await browser.newContext({ ...PHONE, ...(FILM ? { serviceWorkers: 'allow' } : {}), recordVideo: { dir: path.join(OUT, 'video'), size: { width: 390, height: 844 } } });
    await ctx.addInitScript((auth) => {
      try {
        localStorage.setItem('tm_analytics_optout', '1'); localStorage.setItem('tm_ai_ok', '1');
        if (!localStorage.getItem('tripmaker_token')) { localStorage.setItem('tripmaker_token', auth.token); localStorage.setItem('tripmaker_user', JSON.stringify(auth.user)); }
      } catch { /* */ }
    }, { token: guest.token, user: guest.user });
    const log = [];
    if (FILM) await ctx.route(/maplibre|World_Imagery|elevation-tiles/, (r) => r.abort());
    await ctx.exposeBinding('__qa', (_, o) => { log.push(o); });
    await ctx.addInitScript(probe);
    // --no-globe: the same pages on a phone with no WebGL, to tell the globe's cost from ours
    if (args.includes('--no-globe')) await ctx.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...r) { return /webgl/.test(t) ? null : g.call(this, t, ...r); }; });
    if (args.includes('--no-worker')) await ctx.addInitScript(() => { try { Object.defineProperty(navigator, 'serviceWorker', { value: undefined }); } catch { /* */ } });
    const page = await ctx.newPage();
    const v0 = Date.now();
    const errors = [];
    page.on('request', (r) => { if (r.method() !== 'GET' && r.url().startsWith(BASE)) log.push({ at: Date.now(), kind: 'write', what: `${r.method()} ${r.url().slice(BASE.length, BASE.length + 80)}` }); });
    page.on('pageerror', (e) => errors.push(String(e.message || e).slice(0, 300)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); });
    if (ENGINE === 'chromium' && CPU > 1) { const cdp = await ctx.newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU }); }

    const settle = async (ms = 1800) => { await page.waitForLoadState('networkidle', { timeout: 6000 }).catch(() => {}); await sleep(ms); };
    async function hop(name, act, want) {
      const i0 = log.length; const t0 = Date.now();
      const y0 = await page.evaluate(() => Math.round(scrollY)).catch(() => null);
      const h = { name, videoAt: t0 - v0 };
      try { await act(); } catch (e) { h.error = String(e.message).split('\n')[0]; report.hops.push(h); console.log(`✗ ${name}: ${h.error}`); return h; }
      const end = Date.now() + 9000;
      let done = null;
      while (Date.now() < end) { done = log.slice(i0).find((e) => e.kind === 'state' && want(e)); if (done) break; await sleep(25); }
      await sleep(1500);
      const ev = log.slice(i0);
      const tap = (ev.find((e) => e.kind === 'tap') || {}).at || t0;
      const st = ev.filter((e) => e.kind === 'state' && e.at >= tap - 5);
      const next = st.find((e) => want({ ...e, title: true, body: true, loader: false, skeleton: false }));
      const first = (f) => { const e = st.find((x) => next && x.at >= next.at && f(x)); return e ? e.at - tap : null; };
      h.tapAt = tap - v0;
      h.reply = next ? next.at - tap : null;
      h.header = first((e) => e.header);
      h.title = first((e) => e.title);
      h.content = done ? done.at - tap : null;
      // time on a loader or a skeleton between the tap and the content
      let wait = 0; for (let k = 0; k < st.length; k++) { if (st[k].loader || st[k].skeleton) wait += ((st[k + 1] || { at: st[k].at }).at - st[k].at); }
      h.waiting = wait;
      h.loaderSeen = st.some((e) => e.loader); h.skeletonSeen = st.some((e) => e.skeleton);
      h.shift = +ev.filter((e) => e.kind === 'shift').reduce((a, e) => a + e.value, 0).toFixed(4);
      h.longest = Math.max(0, ...ev.filter((e) => e.kind === 'long').map((e) => e.ms));
      const show = ev.find((e) => e.kind === 'pageshow'); if (show) h.bfcache = show.persisted;
      const rev = ev.find((e) => e.kind === 'reveal'); if (rev) h.vt = rev.vt ? (rev.types.join('+') || 'yes') : false;
      h.scrollFrom = y0; h.scroll = await page.evaluate(() => Math.round(scrollY)).catch(() => null);
      h.url = page.url().replace(BASE, '');
      report.hops.push(h);
      const boot = ev.find((e) => e.kind === 'boot');
      if (/trip$|to-my$/.test(name)) console.log(`   html ${boot && boot.html} parsed ${boot && boot.parsed} ran ${boot && boot.ran} · ${ev.filter((e) => e.kind === 'mark').map((e) => `${e.what.slice(3)} ${e.ms}`).join(' ')} · data ${ev.filter((e) => e.kind === 'api' && /code\/\d+$/.test(e.what)).map((e) => e.end).join(',')} · no frame ${ev.filter((e) => e.kind === 'gap').slice(0, 8).map((e) => `${e.from}+${e.ms}`).join(' ')}`);
      console.log(`${h.content == null ? '✗' : '✓'} ${name.padEnd(24)} reply ${h.reply} header ${h.header} title ${h.title} content ${h.content} waiting ${h.waiting} shift ${h.shift} long ${h.longest}${h.bfcache != null ? ` bfcache ${h.bfcache}` : ''}${h.vt != null ? ` vt ${h.vt}` : ''} scroll ${h.scroll} ${h.url}`);
      return h;
    }
    const tap = (sel) => async () => { const l = page.locator(sel).filter({ visible: true }).first(); await l.waitFor({ timeout: 6000 }); await l.tap({ timeout: 6000 }); };
    const back = async () => { await page.goBack({ waitUntil: 'commit', timeout: 8000 }).catch(() => {}); };
    const at = (p, f = (e) => e.body) => (e) => (p instanceof RegExp ? p.test(e.path) : e.path === p) && f(e);
    const TRIP = new RegExp(`^/trip/\\d+$`);
    const tab = (n) => (e) => e.page === `page-${n}`;

    await page.goto(BASE + '/', { waitUntil: 'load' }); await settle(5000);
    report.features = await page.evaluate(() => ({ crossDocVT: typeof PageRevealEvent !== 'undefined', vt: 'startViewTransition' in document, nav: 'navigation' in window, sw: !!(navigator.serviceWorker && navigator.serviceWorker.controller), ua: navigator.userAgent }));
    for (const round of args.includes('--quick') ? ['1'] : ['1', '2']) {
      const n = (s) => `${round}-${s}`;
      await hop(n('home-to-my'), tap('.site-header .nav-trips'), at('/my')); await settle();
      await page.evaluate(() => window.scrollTo({ top: 420, behavior: 'instant' })); await sleep(500);
      await page.screenshot({ path: path.join(OUT, 'shots', `${n('my-scrolled')}.jpg`), type: 'jpeg', quality: 70 }).catch(() => {});
      await hop(n('my-to-trip'), tap(`.mt-row a[href*="${MADE[4].code}"]`), at(TRIP)); await settle();
      await hop(n('trip-back-to-my'), back, at('/my')); await settle(800);
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' })); await sleep(500);
      await hop(n('my-card-to-trip'), tap('.my-next'), at(TRIP)); await settle(3500);
      await page.screenshot({ path: path.join(OUT, 'shots', `${n('trip')}.jpg`), type: 'jpeg', quality: 70 }).catch(() => {});
      await hop(n('tab-friends'), tap('#tt-friends-btn'), tab('friends')); await sleep(900);
      await hop(n('tab-hotels'), tap('#hotels-btn'), tab('hotels')); await sleep(900);
      await hop(n('tab-transport'), tap('#tt-transport-btn'), tab('transport')); await sleep(900);
      await page.screenshot({ path: path.join(OUT, 'shots', `${n('transport')}.jpg`), type: 'jpeg', quality: 70 }).catch(() => {});
      // the reminders sit in a folded panel of the transport tab, behind "כל התזכורות"
      if (!(await page.locator('#page-transport .tt-panel[data-panel="moments"].is-open').count())) await page.locator('#page-transport .tt-panel[data-panel="moments"] > .tt-head').tap({ timeout: 4000 }).catch(() => {});
      await sleep(700);
      await page.evaluate(() => document.querySelector('#page-transport .tt-panel[data-panel="moments"]')?.scrollIntoView({ block: 'center', behavior: 'instant' })).catch(() => {}); await sleep(300);
      await hop(n('transport-to-reminders'), tap('#page-transport .tt-panel[data-panel="moments"] .tt-actions button'), tab('moments')); await sleep(900);
      await hop(n('reminders-back'), back, (e) => e.page !== 'page-moments'); await sleep(900);
      if (round === '2' || args.includes('--quick')) {
        // where back lands, and what a tab tapped from a page laid over another leaves behind
        const where = () => page.evaluate(() => { const p = [...document.querySelectorAll('.trip-page')].find((x) => !x.hidden && !x.classList.contains('tp-leaving')); return { page: p ? p.id : '', y: p ? Math.round(p.querySelector('.tp-body').scrollTop) : 0, hash: location.hash, over: (history.state && history.state.tripmakerOver) || [], len: history.length }; });
        const fact = async (what) => { await sleep(700); report.facts.push({ what, ...await where() }); };
        const toReminders = async () => { await page.evaluate(() => document.querySelector('#page-transport .tt-panel[data-panel="moments"] .tt-actions button').scrollIntoView({ block: 'center', behavior: 'instant' })); await sleep(200); await tap('#page-transport .tt-panel[data-panel="moments"] .tt-actions button')(); await sleep(700); };
        try {
          await fact('back from reminders: transport, where it was');
          await toReminders(); await fact('reminders over transport');
          await tap('#hotels-btn')(); await fact('hotels tapped from reminders');
          await page.evaluate(() => { document.querySelector('#page-hotels .tp-body').scrollTop = 160; }); await fact('hotels scrolled');
          await tap('#recs-btn')(); await sleep(700); await tap('#hotels-btn')(); await fact('hotels again: where it was');
          await tap('#tt-transport-btn')(); await fact('transport again: where it was');
          await toReminders(); await tap('#itinerary-btn')(); await fact('itinerary tapped from reminders');
          await tap('#tt-transport-btn')(); await fact('transport from the itinerary');
        } catch (e) { report.facts.push({ what: 'stopped', error: String(e.message).split('\n')[0] }); }
      }
      await hop(n('tab-tzafi'), tap('#recs-btn'), (e) => e.page === 'page-recs' || e.page === 'page-plan'); await sleep(1500);
      await hop(n('tab-itinerary'), tap('#itinerary-btn'), (e) => e.page === ''); await sleep(900);
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' })); await sleep(300);
      await hop(n('trip-up-to-my'), tap('.site-header .nav-trips'), at('/my')); await settle(800);
      await hop(n('my-to-home'), tap('.site-header .logo'), at('/')); await settle(800);
      await hop(n('home-to-plan'), tap('.site-header .nav-new'), at('/plan')); await settle(2500);
      await hop(n('plan-back-home'), back, at('/')); await settle(800);
      await hop(n('home-to-trip'), tap('.ht-next a'), at(TRIP)); await settle();
      await hop(n('trip-back-home'), back, at('/')); await settle(800);
    }
    report.errors = [...new Set(errors)].slice(0, 30);
    fs.writeFileSync(path.join(OUT, 'log.json'), JSON.stringify(log.map((e) => ({ ...e, at: e.at - v0 }))));
    const video = page.video();
    // the film starts at the first painted frame, some time after the page was made, so it
    // is lined up with the clock from its other end
    const v1 = Date.now() - v0;
    await ctx.close(); ctx = null;
    const file = await video.path();
    const len = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]).toString().trim()) * 1000;
    const late = Math.max(0, v1 - len);
    report.film = { ran: v1, long: Math.round(len), late: Math.round(late) };
    // the film: a strip and a clip per hop, cut from the tap
    for (const h of report.hops) {
      if (h.tapAt == null) continue;
      const ss = Math.max(0, (h.tapAt - late) / 1000 - 0.16).toFixed(2);
      try {
        execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-ss', ss, '-i', file, '-t', '1.92', '-vf', 'fps=12.5,scale=150:-1,tile=8x3:padding=4:color=0x666666', '-frames:v', '1', '-q:v', '4', path.join(OUT, 'strips', `${h.name}.jpg`)]);
        execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-ss', ss, '-i', file, '-t', ENGINE === 'chromium' ? '6' : '3', '-an', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '23', path.join(OUT, 'clips', `${h.name}.mp4`)]);
      } catch (e) { h.film = String(e.message).split('\n')[0]; }
    }
  } finally {
    if (ctx) await ctx.close().catch(() => {});
    await browser.close().catch(() => {});
    await removeTrips();
    fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(report, null, 2));
    const cols = ['name', 'reply', 'header', 'title', 'content', 'waiting', 'shift', 'longest', 'bfcache', 'vt', 'scroll'];
    fs.writeFileSync(path.join(OUT, 'report.md'), `# pages · ${report.engine} ${report.version} · ${report.base} · cpu ×${report.cpu}\n\n\`${JSON.stringify(report.features || {})}\`\n\n| ${cols.join(' | ')} |\n|${cols.map(() => '---').join('|')}|\n${report.hops.map((h) => `| ${cols.map((c) => h[c] ?? (h.error && c === 'content' ? h.error.slice(0, 60) : '')).join(' | ')} |`).join('\n')}\n\n${report.facts.map((f) => `- ${JSON.stringify(f)}`).join('\n')}\n\nerrors:\n${(report.errors || []).map((e) => `- ${e}`).join('\n')}\n`);
  }
})().catch((e) => { console.error(e); process.exit(1); });
