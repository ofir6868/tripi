const express = require('express');
const fs = require('fs');
const path = require('path');
const { pool } = require('../lib/db');
const { stampAssets, VERSION } = require('../lib/asset-version');
const i18n = require('../lib/i18n');
const buildBoot = require('../lib/build-boot');
const pageShell = require('../lib/page-shell');
const { codeMiss } = require('../lib/rate-limit');
const months = require('../lib/seo-months');

const router = express.Router();

// Every page is served from here rather than by express.static's directory index,
// because every page has to leave with its asset URLs stamped (lib/asset-version).
// Read once in production; re-read in dev, so an edit shows up without a restart.
// One copy per language: the English version is the same page translated on the way out
// (lib/i18n.js), and `paths` names its Hebrew/English addresses when it has both.
const pageCache = new Map();
function readPage(file, lang = 'he', paths = {}) {
  const key = `${file}|${lang}|${paths.pathEn || ''}`;
  if (!pageCache.has(key) || process.env.NODE_ENV !== 'production') {
    let raw = fs.readFileSync(path.join(__dirname, '..', 'public', file), 'utf8');
    // the build screen, painted with the page itself (lib/build-boot.js)
    if (file === 'plan.html' || file === 'trip.html') raw = buildBoot.inject(raw, { trip: file === 'trip.html' });
    const page = i18n.localizePage(raw, lang, paths);
    // the reset page stands alone: no header, no snapshots, nothing that reads its address
    pageCache.set(key, stampAssets(file === 'reset.html' ? page : pageShell.inject(page, file)));
  }
  return pageCache.get(key);
}
// the same address answers in two languages, so no shared cache may keep one for both
const sendPage = (req, res, file, paths) => {
  res.set('Vary', 'Cookie, Accept-Language');
  let html = readPage(file, i18n.langOf(req), paths);
  // the home page also names the month people plan for now ("לאן לטוס בינואר"): on send,
  // not in the kept copy, which outlives the month
  if (file === 'index.html' && i18n.langOf(req) === 'he') {
    const m = months.nextUp();
    html = html.replace('<nav class="home-kinds" aria-label="לפי סוג טיול">', (a) => `${a}\n      <a href="${m.path}">${m.label}</a>`);
  }
  res.type('html').send(html);
};

// pretty routes — /trip/:code gets Open Graph tags injected so WhatsApp/social previews
// show the trip cover, title and code
const escapeHtml = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[c]));
// A trip saved without a cover still has a destination: the guide photo of the first one
// whose name the trip names, cropped by the photo CDN to the 1200x630 a chat preview uses.
const { DESTINATIONS } = require('../lib/seo');
const GUIDE_PHOTOS = require('../lib/seo-guide-photos');
const BY_NAME = [...DESTINATIONS].sort((a, b) => b.dest.length - a.dest.length); // "ניו יורק" before "יורק"
function destPhoto(t) {
  const names = [t.destination, ...(Array.isArray(t.destinations) ? t.destinations.map((d) => d && d.name) : [])].filter(Boolean).join(' ');
  const d = BY_NAME.find((x) => names.includes(x.dest));
  if (!d) return null;
  if (d.image) return `${d.image.split('?')[0]}?auto=format&fit=crop&w=1200&h=630&q=80`;
  const g = (GUIDE_PHOTOS[d.slug] || {})[0];
  return g ? g.src.replace(/h=\d+/, 'h=630') : null;
}
router.get('/trip/:code', async (req, res) => {
  const lang = i18n.langOf(req);
  res.set('Vary', 'Cookie, Accept-Language');
  let html = readPage('trip.html', lang);
  try {
    const { rows } = await pool.query(
      'SELECT title, destination, description, cover_image, days, start_date, destinations, share_code, emoji, is_draft FROM trips WHERE share_code = $1',
      [req.params.code]
    );
    const t = rows[0];
    // a code that names no trip is a guess until proven otherwise: the page still loads
    // (the app shows its own "not found"), but the miss counts against the same
    // enumeration allowance as every other door that takes a code (lib/rate-limit.js)
    if (!t) codeMiss(req);
    if (t) {
      const title = `${t.emoji || '🧭'} ${t.title} · TRIP MAKER`;
      // A draft is shared too now (the route can be sent to friends before the trip is
      // saved), so it gets the same preview; only the join code, which a draft has not
      // revealed yet, stays out of the text.
      const desc = (lang === 'en'
        ? (t.is_draft
          ? `${t.destination} · ${t.days} days · the full itinerary, day by day`
          : `${t.destination} · ${t.days} days · trip code ${t.share_code}`)
        : (t.is_draft
          ? `${t.destination} · ${t.days} ימים · המסלול המלא, יום אחרי יום`
          : `${t.destination} · ${t.days} ימים · קוד טיול ${t.share_code}`)) +
        (t.description ? ` — ${t.description.slice(0, 120)}` : '');
      {
        // absolute, self-describing URL: the share link is forwarded by people, not
        // crawled from a sitemap, so it has to name the host it was actually served from
        const origin = `${req.headers['x-forwarded-proto'] || req.protocol}://${req.get('host')}`;
        // a trip with no cover of its own still deserves a picture in the chat it lands in
        // — its destination's own photo when there is a guide for it, the generic one last
        const img = t.cover_image || destPhoto(t) || 'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=1200&h=630&q=80';
        const og = `
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="TRIP MAKER">
  <meta property="og:locale" content="he_IL">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(desc)}">
  ${img ? `<meta property="og:image" content="${escapeHtml(img)}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${escapeHtml(t.destination)}">
  <meta name="twitter:image" content="${escapeHtml(img)}">` : ''}
  <meta property="og:url" content="${escapeHtml(origin)}/trip/${escapeHtml(t.share_code)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(title)}">
  <meta name="twitter:description" content="${escapeHtml(desc)}">
  <meta name="description" content="${escapeHtml(desc)}">`;
        // anchor on the tag shape, not on its text — a rebrand rewrote the title once
        // already, and a silent no-op here costs every WhatsApp preview the product has
        html = html
          // a function, not a string: a title holding $' or $& is a replacement pattern
          // in a string, and pasted the rest of the page into <title>
          .replace(/<title>[\s\S]*?<\/title>/, () => `<title>${escapeHtml(title)}</title>${og}`);
      }

      // trips longer than a week open in the calendar view — tell the page how many
      // days, which weekday day 1 falls on, and whether its cells carry an area
      // stripe, so the placeholder is the right shape before the trip is fetched
      if (t.days > 7) {
        const dow = t.start_date ? ` data-skl-dow="${new Date(t.start_date).getDay()}"` : '';
        const dests = Array.isArray(t.destinations) ? t.destinations.filter((d) => d && d.name) : [];
        const areas = dests.length > 1 ? ` data-skl-areas="${dests.length}"` : '';
        html = html.replace('<div id="days-container">', `<div id="days-container" data-skl-days="${t.days}"${dow}${areas}>`);
      }
    }
  } catch { /* serve the plain page on any error */ }
  res.type('html').send(html);
});
// The trip page with no trip in it: the same document /trip/CODE answers with, minus the
// share tags only a chat preview reads. The service worker keeps it, so a tap on a trip
// opens the page at once and only the trip itself is fetched (sw.js, "the pages").
router.get('/shell/trip', (req, res) => {
  res.set('X-Robots-Tag', 'noindex');
  sendPage(req, res, 'trip.html');
});
const HOME = { pathHe: '/', pathEn: '/en' };
// The Hebrew home page is Hebrew for everyone who hasn't chosen English — a crawler has no
// cookie, so it always gets the Hebrew page here and the English one at /en.
router.get('/', (req, res) => {
  // ?lang=he is a link's own say ("עב" on an English page) and beats the stored English
  const wantsHe = /[?&]lang=he\b/.test(req.originalUrl);
  if (wantsHe) res.cookie('tm_lang', 'he', { maxAge: 365 * 864e5, sameSite: 'lax', path: '/' });
  if (!wantsHe && /(?:^|;\s*)tm_lang=en\b/.test(req.headers.cookie || '')) {
    res.set('Vary', 'Cookie');
    return res.redirect(302, '/en' + (req.originalUrl.includes('?') ? req.originalUrl.slice(req.originalUrl.indexOf('?')) : ''));
  }
  req._tmLang = 'he';
  sendPage(req, res, 'index.html', HOME);
});
// opening /en is choosing English: the app pages after it (/plan, /my, a trip) follow
router.get(['/en', '/en/'], (req, res) => {
  if (/[?&]lang=he\b/.test(req.originalUrl)) return res.redirect(302, '/?lang=he');
  res.cookie('tm_lang', 'en', { maxAge: 365 * 864e5, sameSite: 'lax', path: '/' });
  sendPage(req, res, 'index.html', HOME);
});
router.get('/plan', (req, res) => {
  // the planner opened on a place, in English: search engines listed one copy per place, ahead
  // of the English guide that answers the search. The planner itself (/plan?lang=en) stays listed
  if (req.query.dest && req.query.lang === 'en') res.set('X-Robots-Tag', 'noindex');
  sendPage(req, res, 'plan.html');
});
router.get('/my', (req, res) => sendPage(req, res, 'my.html'));
// the link in the "שכחתי סיסמה" mail (lib/password-reset.js): the secret is after the #
router.get('/reset', (req, res) => {
  res.set({ 'X-Robots-Tag': 'noindex', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' });
  sendPage(req, res, 'reset.html');
});
router.get('/admin', (req, res) => { req._tmLang = 'he'; sendPage(req, res, 'admin.html'); });
router.get('/admin/google', (req, res) => { req._tmLang = 'he'; sendPage(req, res, 'admin-google.html'); });
router.get('/admin/connectors', (req, res) => { req._tmLang = 'he'; sendPage(req, res, 'admin-connectors.html'); });

// The stylesheets of the English version: the RTL files mirrored (lib/i18n.js flipCss).
// Same version stamp as the originals, so the same caching rules hold.
router.get('/ltr/css/:file', (req, res, next) => {
  const css = i18n.ltrCss(req.params.file);
  if (css == null) return next();
  res.type('css');
  res.set('Vercel-CDN-Cache-Control', 'max-age=31536000'); // as in server.js: the deploy's own bytes
  res.set('Cache-Control', req.query.v === VERSION ? 'public, max-age=31536000, immutable' : 'no-cache');
  res.send(css);
});

module.exports = router;
