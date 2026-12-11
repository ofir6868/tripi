// Static preview of the UI with the mock API — no database, no keys.
//   node tools/preview/server.js [port]   →  http://localhost:4173/trip/731502
// The service worker is deliberately not served: it would pin a stale shell across edits.
const http = require('http');
const fs = require('fs');
const path = require('path');
const mock = require('./mock-api');
const i18n = require('../../lib/i18n');

// PREVIEW_ROOT=dist/pages serves a built demo instead (STATIC=1 leaves /api to the in-page shim)
const PUB = path.resolve(process.env.PREVIEW_ROOT || path.join(__dirname, '..', '..', 'public'));
const STATIC = !!process.env.STATIC;
const PORT = +(process.argv[2] || process.env.PORT || 4173);
const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json', '.ico': 'image/x-icon', '.woff2': 'font/woff2',
};
const PAGES = { '/': '/index.html', '/my': '/my.html', '/plan': '/plan.html', '/admin': '/admin.html' };

http.createServer((req, res) => {
  let raw = '';
  req.on('data', (c) => { raw += c; });
  req.on('end', () => {
    const url = new URL(req.url, 'http://x');
    if (url.pathname.startsWith('/api/') && !STATIC) {
      let body = null;
      try { body = raw ? JSON.parse(raw) : null; } catch { /* not json */ }
      const r = mock.handle(req.method, req.url, body);
      // MOCK_SLOW_PLAN=4000 makes the planning chat answer the way production does — the
      // opening and every turn take a model call — so its waiting states can be looked at
      const slow = /\/plan$/.test(url.pathname) && req.method !== 'PATCH' ? +(process.env.MOCK_SLOW_PLAN || 0)
        : /\/plan\/build$/.test(url.pathname) ? +(process.env.MOCK_SLOW_BUILD || 0) : 0;
      return setTimeout(() => {
        res.writeHead(r.status, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify(r.body));
      }, slow);
    }
    let p = url.pathname;
    // the English version (lib/i18n.js): /en, or any page with the tm_lang=en cookie
    const en = p === '/en' || /(?:^|;\s*)tm_lang=en\b/.test(req.headers.cookie || '');
    if (p.startsWith('/ltr/css/')) {
      res.writeHead(200, { 'Content-Type': MIME['.css'], 'Cache-Control': 'no-store' });
      return res.end(i18n.ltrCss(p.slice('/ltr/css/'.length)) || '');
    }
    if (p === '/en') p = '/';
    if (/^\/trip\/\d+$/.test(p)) p = '/trip.html';
    if (PAGES[p] || p === '/trip.html') {
      const html = fs.readFileSync(path.join(PUB, PAGES[p] || p), 'utf8');
      res.writeHead(200, { 'Content-Type': MIME['.html'], 'Cache-Control': 'no-store' });
      return res.end(i18n.localizePage(html, en ? 'en' : 'he', p === '/' ? { pathHe: '/', pathEn: '/en' } : {}));
    }
    p = PAGES[p] || p;
    if (p === '/sw.js' && !STATIC) { res.writeHead(404); return res.end(); }
    const file = path.normalize(path.join(PUB, p));
    if (!file.startsWith(PUB) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('not found');
    }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    fs.createReadStream(file).pipe(res);
  });
}).listen(PORT, () => console.log(`preview: http://localhost:${PORT}/trip/${mock.trip.share_code}`));
