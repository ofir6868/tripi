const express = require('express');
const { pool } = require('../lib/db');
const seo = require('../lib/seo');
const legal = require('../lib/legal');
const about = require('../lib/about');
const seoEn = require('../lib/seo-en');
const holidays = require('../lib/seo-holidays');
const months = require('../lib/seo-months');
const i18n = require('../lib/i18n');
const { stampAssets: stamp } = require('../lib/asset-version');
const pageShell = require('../lib/page-shell');
const { renderLlms } = require('../lib/llms');

// Crawlable marketing pages. Everything here is plain server-rendered HTML: the
// product's pages draw themselves in JavaScript, so these are the only URLs on the
// site where a crawler finds Hebrew text about destinations. See lib/seo.js.
const router = express.Router();
const stampAssets = (html) => stamp(pageShell.inject(html));

const DAY = 60 * 60 * 24;
// these pages are cached for a day, which makes stamping their asset URLs matter more
// than anywhere else: a day-old page must not ask for a day-old stylesheet
//
// Vercel-CDN-Cache-Control lets Vercel's own edge keep the page too, so a crawler walking
// the destination pages is answered there instead of waking a function — and, for
// /destinations/:slug, the database. Vercel drops that cache on every deploy, so a new
// commit's asset stamps are never served from an old copy.
const edge = (res) => res.set('Vercel-CDN-Cache-Control', `max-age=${DAY}`);
const send = (res, html) => edge(res).set('Cache-Control', `public, max-age=${DAY}`).type('html').send(stampAssets(html));
// Published-trip pages change when their owner edits or unpublishes, so they keep an hour.
const HOUR = 60 * 60;
const sendHour = (res, html) => res.set('Vercel-CDN-Cache-Control', `max-age=${HOUR}`)
  .set('Cache-Control', `public, max-age=${HOUR}`).type('html').send(stampAssets(html));

// Published trips with enough stops to be a page (seo.MIN_STOPS) — the same rule the
// page itself uses for noindex. Best-effort: the sitemap still answers without the database.
async function indexableTrips(limit) {
  try {
    const { rows } = await pool.query(
      `SELECT t.id, to_char(t.created_at, 'YYYY-MM-DD') AS lastmod
       FROM trips t
       WHERE t.is_public = true AND NOT t.is_draft
         AND (SELECT count(*) FROM trip_items i WHERE i.trip_id = t.id) >= $1
       ORDER BY t.likes DESC, t.id DESC LIMIT $2`,
      [seo.MIN_STOPS, limit]
    );
    return rows;
  } catch { return []; }
}

router.get('/sitemap.xml', async (_req, res) => {
  const trips = await indexableTrips(2000);
  // an hour, not a day, outside Vercel: a proxy in front keeps the copy, and crawlers and
  // tools/indexnow.js should see a new page the same hour it ships
  edge(res).set('Cache-Control', `public, max-age=${HOUR}`).type('application/xml')
    .send(seo.renderSitemap(trips).replace('</urlset>', `${holidays.sitemapUrls()}\n${months.sitemapUrls()}\n</urlset>`));
});

router.get('/llms.txt', (_req, res) => {
  edge(res).set('Cache-Control', `public, max-age=${DAY}`).type('text/plain; charset=utf-8').send(renderLlms());
});

router.get('/about', (_req, res) => send(res, about.renderAbout()));
router.get('/en/about', (_req, res) => send(res, about.renderAboutEn()));
router.get('/terms', (_req, res) => send(res, legal.renderTerms()));
router.get('/privacy', (_req, res) => send(res, legal.renderPrivacy()));
router.get('/accessibility', (_req, res) => send(res, legal.renderAccessibility()));
router.get('/credits', (_req, res) => send(res, legal.renderCredits()));

// The Hebrew guides name their English siblings (hreflang he/en/x-default) and carry the
// language switch; the English ones are lib/seo-en.js. x-default stays Hebrew.
const withEn = (html, pathHe, pathEn) => i18n.localizePage(html, 'he', { pathHe, pathEn });
router.get('/destinations', (_req, res) => send(res, withEn(seo.renderHub(), '/destinations', '/en/destinations')));
router.get('/en/destinations', (_req, res) => send(res, seoEn.renderHub()));
router.get('/en/destinations/:slug', (req, res, next) => {
  const d = seo.BY_SLUG.get(req.params.slug);
  if (!d) return next();
  // a place added in Hebrew before its English text exists: the Hebrew page, not a 404
  if (!seoEn.hasEn(d)) return res.redirect(302, `/destinations/${d.slug}`);
  send(res, seoEn.renderDestination(d));
});

router.get('/destinations/:slug', async (req, res, next) => {
  const d = seo.BY_SLUG.get(req.params.slug);
  if (!d) return next();
  // public trips for this place give the page something a guide can't: real
  // itineraries. Best-effort — the page reads fine without the database.
  let trips = [];
  try {
    const { rows } = await pool.query(
      `SELECT id, owner_id, title, destination, country, description, cover_image, days, emoji
       FROM trips WHERE is_public = true AND NOT is_draft AND (destination ILIKE $1 OR country ILIKE $1)
       ORDER BY likes DESC, id LIMIT 4`,
      [`%${d.dest}%`]
    );
    trips = rows;
  } catch { /* render without trips */ }
  send(res, seoEn.hasEn(d) ? withEn(seo.renderDestination(d, trips), `/destinations/${d.slug}`, seoEn.pathEn(d)) : seo.renderDestination(d, trips));
});

// The gallery as crawlable pages (lib/seo.js, "Published trips as pages"). Only a
// published, non-draft trip answers; anything else is a plain 404, so a numeric id
// reveals nothing about trips that aren't public.
const TRIP_COLS = 'id, owner_id, title, destination, country, description, cover_image, days, emoji, likes';
router.get('/itineraries', async (_req, res) => {
  let trips = [];
  try {
    const { rows } = await pool.query(
      `SELECT ${TRIP_COLS} FROM trips t
       WHERE t.is_public = true AND NOT t.is_draft
         AND (SELECT count(*) FROM trip_items i WHERE i.trip_id = t.id) >= $1
       ORDER BY t.likes DESC, t.id DESC LIMIT 60`,
      [seo.MIN_STOPS]
    );
    trips = rows;
  } catch { /* render the empty state */ }
  sendHour(res, seo.renderItineraryHub(trips));
});

async function publicTrip(idParam) {
  if (!/^\d{1,9}$/.test(idParam)) return null;
  const { rows } = await pool.query(
    `SELECT ${TRIP_COLS}, share_code FROM trips WHERE id = $1 AND is_public = true AND NOT is_draft`,
    [Number(idParam)]
  );
  return rows[0] || null;
}

router.get('/itineraries/:id', async (req, res, next) => {
  let t;
  try { t = await publicTrip(req.params.id); } catch (err) { return next(err); }
  if (!t) return next();
  delete t.share_code; // the page never carries it — only /open below uses it
  // stop titles, times and areas only: a gallery viewer already sees these, and nothing
  // else (no notes, prices, coordinates) goes into a page a search engine keeps
  const { rows: items } = await pool.query(
    `SELECT day_number, time_label, title, area FROM trip_items
     WHERE trip_id = $1 ORDER BY day_number, time_label NULLS LAST, sort_order, id LIMIT 400`,
    [t.id]
  );
  sendHour(res, seo.renderItinerary(t, items));
});

// "Open in the app" from an itinerary page: the app's trip page is keyed by the share
// code, which the itinerary page leaves out of its HTML. Public trips only; not cached at
// the edge (a trip unpublished later must stop resolving), and robots.txt keeps crawlers out.
router.get('/itineraries/:id/open', async (req, res, next) => {
  let t;
  try { t = await publicTrip(req.params.id); } catch (err) { return next(err); }
  if (!t) return next();
  res.set('Cache-Control', 'no-store').set('X-Robots-Tag', 'noindex').redirect(302, `/trip/${encodeURIComponent(t.share_code)}${req.query.copy === '1' ? '?copy=1' : ''}`);
});

// Israeli-holiday pages (lib/seo-holidays.js): /holidays and /holidays/pesach and so on.
router.get('/holidays', (_req, res) => send(res, holidays.renderHolidayHub()));
const daysOff = require('../lib/seo-days-off');
router.get(daysOff.PATH, (_req, res) => send(res, daysOff.renderDaysOff()));
// the one page another site may put in a frame: it holds no session and nothing to press by
// mistake (server.js keeps every other page out of foreign frames)
router.get(`${daysOff.PATH}/embed`, (_req, res) => {
  res.removeHeader('X-Frame-Options');
  res.set('Content-Security-Policy', "frame-ancestors *; base-uri 'self'; object-src 'none'").set('X-Robots-Tag', 'noindex');
  // stamped but not given the site's own header and shell: this is a part of someone else's page
  edge(res).set('Cache-Control', `public, max-age=${DAY}`).type('html').send(stamp(daysOff.renderEmbed()));
});
router.get('/holidays/:slug', (req, res, next) => {
  const h = Object.prototype.hasOwnProperty.call(holidays.HOLIDAYS, req.params.slug) && holidays.HOLIDAYS[req.params.slug];
  if (!h) return next();
  send(res, holidays.renderHoliday(h));
});

// "לאן לטוס החודש" (lib/seo-months.js): /where-to-fly puts the current month first, and
// /where-to-fly/january … december. The hub keeps a day like the rest: at the turn of a
// month it may name the old one for a few hours.
router.get('/where-to-fly', (_req, res) => send(res, months.renderMonthHub()));
router.get('/where-to-fly/:slug', (req, res, next) => {
  const m = Object.prototype.hasOwnProperty.call(months.MONTHS, req.params.slug) && months.MONTHS[req.params.slug];
  if (!m) return next();
  send(res, months.renderMonth(m));
});

router.get('/routes/:slug', (req, res, next) => {
  const r = seo.ROUTES[req.params.slug];
  if (!r) return next();
  send(res, seo.renderRoute(r));
});

router.get(`/${seo.AI_PAGE.slug}`, (_req, res) => send(res, seo.renderAiPage()));
router.get(`/${seo.APP_PAGE.slug}`, (_req, res) => send(res, seo.renderAppPage()));
for (const a of Object.values(seo.AUDIENCES)) {
  router.get(`/${a.slug}`, (_req, res) => send(res, seo.renderAudience(a)));
}

module.exports = router;
