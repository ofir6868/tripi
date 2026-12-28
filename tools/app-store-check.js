// The switch in lib/app-store.js, both ways. Off: no page says a word about the App Store.
// On: Apple's banner stands on the Hebrew home page and the guides and nowhere else, and
// /trip-planning-app no longer says there is no store version.
const { spawnSync } = require('child_process');
if (!process.argv[2]) {
  const { LIVE_SINCE } = require('../lib/app-store');
  if (LIVE_SINCE && !/^20\d\d-\d\d-\d\d$/.test(LIVE_SINCE)) { console.log(`app-store: LIVE_SINCE is not a date: ${LIVE_SINCE}`); process.exit(1); }
  let bad = 0;
  for (const since of ['', '2027-01-01']) {
    const r = spawnSync(process.execPath, [__filename, since ? 'on' : 'off'], { env: { ...process.env, APP_STORE_SINCE: since }, encoding: 'utf8' });
    if (r.status !== 0) { bad++; process.stdout.write(r.stdout + r.stderr); }
  }
  console.log(bad ? 'app-store: the switch is broken' : `app-store: the switch holds both ways (now ${LIVE_SINCE ? 'on' : 'off'})`);
  process.exit(bad ? 1 : 0);
}
const fs = require('fs');
const path = require('path');
const on = process.argv[2] === 'on';
const shell = require('../lib/page-shell');
const i18n = require('../lib/i18n');
const seo = require('../lib/seo');
const seoEn = require('../lib/seo-en');
const { URL, APP_ID } = require('../lib/app-store');
const TAG = `<meta name="apple-itunes-app" content="app-id=${APP_ID}">`;
let bad = 0;
const must = (ok, what) => { if (!ok) { bad++; console.log(`  ✗ ${process.argv[2]}: ${what}`); } };
const file = (f, lang = 'he') => shell.inject(i18n.localizePage(fs.readFileSync(path.join(__dirname, '../public', f), 'utf8'), lang, { pathHe: '/', pathEn: '/en' }), f);
const count = (html) => html.split(TAG).length - 1;
const rome = seo.BY_SLUG.get('rome');
const shown = { home: file('index.html'), 'the Rome guide': shell.inject(seo.renderDestination(rome, [])), 'the app page': shell.inject(seo.renderAppPage()) };
const never = { '/plan': file('plan.html'), '/my': file('my.html'), 'a trip': file('trip.html'), 'the English home': file('index.html', 'en'), 'the English Rome guide': shell.inject(seoEn.renderDestination(rome)) };
for (const [k, h] of Object.entries(shown)) must(count(h) === (on ? 1 : 0), `${k}: ${count(h)} banners`);
for (const [k, h] of Object.entries(never)) must(!h.includes('apple-itunes-app'), `${k} has the banner`);
const app = shown['the app page'];
must(app.includes(URL) === on, `the app page ${on ? 'has no link to the store' : 'links to a store page that is not open'}`);
must(app.includes('אין לה כרגע גרסה בחנויות') === !on, 'the app page is wrong about the store version');
must(on || !Object.values(shown).some((h) => /apps\.apple\.com/.test(h)), 'a page links to the store');
must(!/undefined/.test(app), '"undefined" on the app page');
for (const m of app.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) JSON.parse(m[1]);
must(/<title>[^<]*אפליקציה לתכנון טיול/.test(app), 'the app page lost its search from the title');
process.exit(bad ? 1 : 0);
