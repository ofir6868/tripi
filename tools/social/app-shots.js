#!/usr/bin/env node
// Screenshots of the real TripMaker app for the Instagram slides (make-post.js): a
// phone-sized browser opens tripmaker.co.il, does a few clicks, and keeps one screen.
// The slides then show that screen inside a phone, so the app in a post is the app.
//
// A shot spec:
//   { url: '/plan' | 'trip:<words>',   'trip:' = a published gallery trip whose title or
//                                        destination holds one of the words (any if none)
//     steps: [{ click: '#view-toggle button[data-v="map"]' }, { scroll: 600 }, { scrollTo: '.tt-foldall', offset: 80 }, { wait: 1500 },
//             { type: { into: '.pc-compose input', text: '…' } }],
//     storage: { tm_tt_panels: { weather: true } },   localStorage before the page loads
//     hide: ['.cookie', ...] }          elements to hide before the picture
//
// Only public pages are opened: the home page, the planner, and trips their owners
// published to the gallery. No sign-in, nothing is written.
//
// `node tools/social/app-shots.js --discover <dir>` takes a full set of screens for
// choosing what to show (used once, by hand, from the make-post workflow).
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const SITE = process.env.SITE || 'https://tripmaker.co.il';
const PHONE = { width: 390, height: 844 };

async function galleryTrip(words) {
  const html = await (await fetch(SITE + '/itineraries')).text();
  const cards = [...html.matchAll(/href="\/itineraries\/(\d+)"[\s\S]{0,600}?<\/a>/g)]
    .map((m) => ({ id: m[1], text: m[0].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ') }));
  if (!cards.length) throw new Error('no published trips on /itineraries');
  const want = (words || '').split(/[,|]/).map((w) => w.trim()).filter(Boolean);
  const hit = want.length ? cards.find((c) => want.some((w) => c.text.includes(w))) : null;
  return { id: (hit || cards[0]).id, all: cards };
}

async function resolveUrl(url) {
  if (!url.startsWith('trip:')) return SITE + url;
  const { id } = await galleryTrip(url.slice(5));
  return `${SITE}/itineraries/${id}/open`; // redirects to the trip's own app page
}

async function phoneContext(browser) {
  return browser.newContext({
    viewport: PHONE, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: 'he-IL',
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
  });
}

async function settle(pg, ms = 1200) {
  await pg.waitForLoadState('networkidle', { timeout: 20000 }).catch(() => {});
  await pg.evaluate(() => document.fonts && document.fonts.ready).catch(() => {});
  await pg.waitForTimeout(ms);
}

async function runSteps(pg, steps = []) {
  for (const s of steps) {
    if (s.click) { await pg.locator(s.click).first().click({ timeout: 10000 }); await settle(pg, 800); }
    if (s.clickText) { await pg.getByText(s.clickText, { exact: false }).first().click({ timeout: 10000 }); await settle(pg, 800); }
    if (s.scroll != null) { await pg.evaluate((y) => window.scrollTo(0, y), s.scroll); await pg.waitForTimeout(500); }
    if (s.scrollTo) { // put an element `offset` px under the top of the screen
      await pg.evaluate(({ sel, off }) => {
        const e = document.querySelector(sel);
        if (!e) throw new Error('not on the page: ' + sel);
        window.scrollTo(0, e.getBoundingClientRect().top + window.scrollY - off);
      }, { sel: s.scrollTo, off: s.offset || 0 });
      await pg.waitForTimeout(700);
    }
    if (s.type) { // a message typed into a box and sent with Enter, as a person would (the /plan chat with צפי)
      const f = pg.locator(s.type.into).first();
      await f.click({ timeout: 10000 });
      await f.pressSequentially(s.type.text, { delay: 25 });
      await pg.keyboard.press('Enter');
      await settle(pg, 800);
    }
    if (s.wait) await pg.waitForTimeout(s.wait);
  }
}

// hide what would only clutter a screen in a post: install prompts, toasts, push cards
const CLUTTER = ['.toast', '#install-banner', '.install-banner', '.push-card', '[data-push-card]', '.cookie-banner', '#ask-ai-pill'];

async function shoot(browser, spec, dir) {
  fs.mkdirSync(dir, { recursive: true });
  const key = crypto.createHash('sha1').update(JSON.stringify(spec)).digest('hex').slice(0, 16);
  const file = path.join(dir, `app-${key}.png`);
  const ctx = await phoneContext(browser);
  // a visitor who has seen the trip before: no first-visit cards over the screen
  await ctx.addInitScript((store) => {
    try {
      localStorage.setItem('tm_trips_seen', JSON.stringify(Array(5).fill(location.pathname)));
      for (const [k, v] of Object.entries(store)) localStorage.setItem(k, JSON.stringify(v));
    } catch (_) { /* a screen without them */ }
  }, spec.storage || {});
  const pg = await ctx.newPage();
  await pg.goto(await resolveUrl(spec.url), { waitUntil: 'domcontentloaded', timeout: 45000 });
  await settle(pg, 2000);
  await runSteps(pg, spec.steps);
  await pg.addStyleTag({ content: [...CLUTTER, ...(spec.hide || [])].join(',') + '{display:none!important}' });
  // a trip's join code lets whoever has it into the trip: a post never shows a real one
  await pg.evaluate(() => {
    for (const el of document.querySelectorAll('body *')) {
      if (el.children.length) continue;
      const t = el.textContent.trim();
      if (/(^|\D)\d{6}(\D|$)/.test(t)) el.textContent = t.replace(/(^|\D)\d{6}(?=\D|$)/g, '$1••••••');
    }
  });
  await pg.waitForTimeout(400);
  await pg.screenshot({ path: file, type: 'png' });
  await ctx.close();
  return file;
}

async function discover(browser, dir) {
  fs.mkdirSync(dir, { recursive: true });
  const { id, all } = await galleryTrip('');
  fs.writeFileSync(path.join(dir, 'gallery.txt'), all.map((c) => `${c.id}\t${c.text.slice(0, 120)}`).join('\n') + '\n');
  const ctx = await phoneContext(browser);
  const pg = await ctx.newPage();
  const take = async (name, full = true) => { await pg.screenshot({ path: path.join(dir, name + '.png'), fullPage: full }); };
  for (const [name, url] of [['home', '/'], ['plan', '/plan']]) {
    await pg.goto(SITE + url, { waitUntil: 'domcontentloaded' }); await settle(pg, 2500); await take(name);
  }
  // three published trips, so there is a choice of destination
  for (const c of all.slice(0, 3)) {
    await pg.goto(`${SITE}/itineraries/${c.id}/open`, { waitUntil: 'domcontentloaded' }); await settle(pg, 3000);
    await take(`trip-${c.id}`, false);
    await take(`trip-${c.id}-full`);
    const buttons = await pg.evaluate(() => [...document.querySelectorAll('button, a')]
      .filter((b) => b.offsetParent).map((b) => `${b.id ? '#' + b.id : b.className.split(' ')[0]}\t${(b.textContent || b.title || '').trim().replace(/\s+/g, ' ').slice(0, 50)}`));
    fs.writeFileSync(path.join(dir, `trip-${c.id}-buttons.txt`), buttons.join('\n') + '\n');
    for (const sel of ['#view-toggle button[data-v="map"]', '#recs-btn']) {
      const b = pg.locator(sel).first();
      if (await b.isVisible().catch(() => false)) {
        await b.click().catch(() => {}); await settle(pg, 2500);
        await take(`trip-${c.id}-${sel.replace(/\W+/g, '-')}`, false);
        await pg.goto(`${SITE}/itineraries/${c.id}/open`, { waitUntil: 'domcontentloaded' }); await settle(pg, 2000);
      }
    }
  }
  await ctx.close();
  console.log(`discover: ${fs.readdirSync(dir).length} files`);
}

module.exports = { shoot, discover, galleryTrip, SITE };

if (require.main === module) {
  (async () => {
    const { chromium } = require('playwright');
    const browser = await chromium.launch();
    try {
      const i = process.argv.indexOf('--discover');
      if (i > 0) await discover(browser, path.resolve(process.argv[i + 1] || 'social-out/app-discover'));
      else console.log('usage: app-shots.js --discover <dir>');
    } finally { await browser.close(); }
  })().catch((e) => { console.error('app-shots: ' + (e.stack || e)); process.exit(1); });
}
