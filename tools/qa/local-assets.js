// QA against code that isn't deployed yet: the live site's data, this checkout's page and
// scripts. With LOCAL_ASSETS=1 the walker (walk.js) and the load timer (load.js) open the
// real https://tripmaker.co.il, but its trip page, /js, /css and /vendor answer from
// public/ in this checkout — so a change to the trip page is walked on a branch, before
// it reaches main (and so production). Everything else (/api, images, fonts) is live.
//
// The trip page is built the way routes/pages.js builds it (build screen, Hebrew,
// stamped asset URLs), minus the Open Graph tags, which no browser reads. The service
// worker is blocked: requests it made would not pass through this router.
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', '..');
const PUB = path.join(ROOT, 'public');
const TYPES = { '.jpg': 'image/jpeg', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' };

const on = () => process.env.LOCAL_ASSETS === '1';

function pageHtml(file) {
  const buildBoot = require(path.join(ROOT, 'lib', 'build-boot'));
  const i18n = require(path.join(ROOT, 'lib', 'i18n'));
  const { stampAssets } = require(path.join(ROOT, 'lib', 'asset-version'));
  const raw = buildBoot.inject(fs.readFileSync(path.join(PUB, file), 'utf8'), { trip: file === 'trip.html' });
  return stampAssets(i18n.localizePage(raw, 'he', {}));
}
// the pages this checkout answers for: a trip, and the planning page (its globe)
const PAGE_OF = (pathname) => (/^\/trip\/[\w-]+\/?$/.test(pathname) ? 'trip.html' : /^\/plan\/?$/.test(pathname) ? 'plan.html' : null);

// options for browser.newContext, merged into what the caller passes
const contextOptions = () => (on() ? { serviceWorkers: 'block' } : {});

async function install(ctx, base) {
  if (!on()) return;
  const origin = new URL(base).origin;
  await ctx.route((url) => url.origin === origin && !!PAGE_OF(url.pathname), (route) => {
    if (route.request().resourceType() !== 'document') return route.continue();
    const html = pageHtml(PAGE_OF(new URL(route.request().url()).pathname));
    return route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: html });
  });
  await ctx.route((url) => url.origin === origin && /^\/(js|css|vendor|img)\//.test(url.pathname), (route) => {
    const rel = decodeURIComponent(new URL(route.request().url()).pathname);
    const file = path.join(PUB, rel);
    if (!file.startsWith(PUB + path.sep) || !fs.existsSync(file)) return route.continue();
    return route.fulfill({
      status: 200,
      contentType: TYPES[path.extname(file)] || 'application/octet-stream',
      headers: { 'Cache-Control': 'no-cache' },
      body: fs.readFileSync(file),
    });
  });
}

// what this checkout would answer for a URL (trip page or a /css, /js file), or null
function body(u, base) {
  if (!on()) return null;
  const url = new URL(u);
  if (url.origin !== new URL(base).origin) return null;
  if (PAGE_OF(url.pathname)) return pageHtml(PAGE_OF(url.pathname));
  if (!/^\/(js|css|vendor)\//.test(url.pathname)) return null;
  const file = path.join(PUB, decodeURIComponent(url.pathname));
  if (!file.startsWith(PUB + path.sep) || !fs.existsSync(file)) return null;
  return fs.readFileSync(file, 'utf8');
}

module.exports = { on, install, contextOptions, body };
