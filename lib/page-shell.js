// What every page carries so that going from one to the next has no seams (Dec 22):
//   - js/page-shell.js, inlined first in <head>: it must run before the first frame;
//   - the page's backdrop and its header, at the top of <body>: the backdrop was added by
//     common.js and the header drawn by it, both after every deferred script had run, so
//     each page opened flat and headless and then filled in;
//   - on the pages that draw a traveller's own things (/my, the trips on the home page, a
//     trip's hero), that part as it last looked (the same line does the header).
// The file is read from public/ (Vercel ships it with the function: vercel.json includeFiles).
const fs = require('fs');
const path = require('path');
const { VERSION } = require('./asset-version');
const appStore = require('./app-store');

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
  let out = appStore.banner(String(html), file)
    .replace(/<meta name="viewport"[^>]*>/, (m) => `${m}\n<script>${headScript()}</script>`)
    .replace(/<body([^>]*)>/, (m) => `${m}\n<div class="atmosphere"></div>`);
  // One script a page, right after the part the first frame shows and never before it: an
  // inline script waits for the styles, and whatever stands after it isn't parsed until
  // they are here, which is exactly when a browser may draw its first frame
  const [anchor, code] = {
    'my.html': ['<!-- /my-wrap -->', "TMShell.head();TMShell.put('my-sub','my-sub');TMShell.put('my','my-wrap')"],
    'index.html': ['<!-- /home-trips -->', "TMShell.head();document.documentElement.classList.contains('tm-mine')&&TMShell.put('home','home-trips')"],
    'trip.html': ['<!-- /trip-hero -->', 'TMShell.head();TMShell.trip()'],
  }[file] || [];
  if (anchor && out.includes(anchor)) return after(out, anchor, code);
  return after(out, '<div class="atmosphere"></div>', 'TMShell.head()');
}

module.exports = { inject };
