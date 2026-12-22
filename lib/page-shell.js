// What every page carries so that going from one to the next has no seams (Dec 22):
//   - js/page-shell.js, inlined first in <head>: it must run before the first frame;
//   - the page's backdrop and its header, first in <body>: the backdrop was added by
//     common.js and the header drawn by it, both after every deferred script had run, so
//     each page opened flat and headless and then filled in;
//   - on the pages that draw a traveller's own things (/my, the trips on the home page, a
//     trip's hero), a line right after that part that puts back what it last looked like.
// The file is read from public/ (Vercel ships it with the function: vercel.json includeFiles).
const fs = require('fs');
const path = require('path');
const { VERSION } = require('./asset-version');

const FILE = path.join(__dirname, '..', 'public', 'js', 'page-shell.js');
let cached = '';
function headScript() {
  if (cached && process.env.NODE_ENV === 'production') return cached;
  // the comments are for us: they don't travel with every page
  cached = fs.readFileSync(FILE, 'utf8')
    .split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('//')).join('\n')
    .replace('__V__', VERSION);
  return cached;
}

const after = (html, anchor, code) => {
  const i = html.indexOf(anchor);
  return i < 0 ? html : html.slice(0, i + anchor.length) + `\n<script>${code}</script>` + html.slice(i + anchor.length);
};

// file: which page this is ('my.html', …); a page built from code passes nothing
function inject(html, file = '') {
  let out = String(html)
    .replace(/<meta name="viewport"[^>]*>/, (m) => `${m}\n<script>${headScript()}</script>`)
    .replace(/<body([^>]*)>/, (m) => `${m}\n<div class="atmosphere"></div><script>TMShell.head()</script>`);
  if (file === 'my.html') out = after(after(out, '<!-- /my-sub -->', "TMShell.put('my-sub')"), '<!-- /my-wrap -->', "TMShell.put('my')");
  if (file === 'index.html') out = after(out, '<!-- /home-trips -->', "document.documentElement.classList.contains('tm-mine')&&TMShell.put('home')");
  if (file === 'trip.html') out = after(out, '<!-- /trip-hero -->', 'TMShell.trip()');
  return out;
}

module.exports = { inject };
