const express = require('express');
const fs = require('fs');
const path = require('path');
const { pool } = require('../lib/db');
const { stampAssets } = require('../lib/asset-version');

const router = express.Router();

// Every page is served from here rather than by express.static's directory index,
// because every page has to leave with its asset URLs stamped (lib/asset-version).
// Read once in production; re-read in dev, so an edit shows up without a restart.
const pageCache = new Map();
function readPage(file) {
  if (!pageCache.has(file) || process.env.NODE_ENV !== 'production') {
    pageCache.set(file, stampAssets(fs.readFileSync(path.join(__dirname, '..', 'public', file), 'utf8')));
  }
  return pageCache.get(file);
}
const sendPage = (res, file) => res.type('html').send(readPage(file));

// pretty routes — /trip/:code gets Open Graph tags injected so WhatsApp/social previews
// show the trip cover, title and code
const escapeHtml = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[c]));
router.get('/trip/:code', async (req, res) => {
  let html = readPage('trip.html');
  try {
    const { rows } = await pool.query(
      'SELECT title, destination, description, cover_image, days, start_date, destinations, share_code, emoji, is_draft FROM trips WHERE share_code = $1',
      [req.params.code]
    );
    const t = rows[0];
    if (t) {
      const title = `${t.emoji || '🧭'} ${t.title} · TRIP MAKER`;
      // A draft is shared too now (the route can be sent to friends before the trip is
      // saved), so it gets the same preview; only the join code, which a draft has not
      // revealed yet, stays out of the text.
      const desc = (t.is_draft
        ? `${t.destination} · ${t.days} ימים · המסלול המלא, יום אחרי יום`
        : `${t.destination} · ${t.days} ימים · קוד טיול ${t.share_code}`) +
        (t.description ? ` — ${t.description.slice(0, 120)}` : '');
      {
        // absolute, self-describing URL: the share link is forwarded by people, not
        // crawled from a sitemap, so it has to name the host it was actually served from
        const origin = `${req.headers['x-forwarded-proto'] || req.protocol}://${req.get('host')}`;
        // a trip with no cover of its own still deserves a picture in the chat it lands in
        const img = t.cover_image || 'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=1200&h=630&q=80';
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
          .replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(title)}</title>${og}`);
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
router.get('/', (_req, res) => sendPage(res, 'index.html'));
router.get('/plan', (_req, res) => sendPage(res, 'plan.html'));
router.get('/my', (_req, res) => sendPage(res, 'my.html'));
router.get('/admin', (_req, res) => sendPage(res, 'admin.html'));
router.get('/admin/google', (_req, res) => sendPage(res, 'admin-google.html'));
router.get('/admin/connectors', (_req, res) => sendPage(res, 'admin-connectors.html'));

module.exports = router;
