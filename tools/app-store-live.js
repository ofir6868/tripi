// Is the iPhone app's page open in the Israeli App Store? The page itself is what a visitor
// lands on, so it decides; Apple's public lookup runs hours behind it (Dec 29 2026: the page
// was up and the lookup still said 0) and is only told beside it. No key.
// Run before filling LIVE_SINCE in lib/app-store.js: node tools/app-store-live.js
// (workflow app-store-live). Exit 1 when the site points at a page that is not there.
const { APP_ID, URL, LIVE_SINCE } = require('../lib/app-store');
(async () => {
  // as a computer: an iPhone is sent on to the App Store app itself (itms-appss://), which has no page to read
  const r = await fetch(URL, { headers: { 'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15' } });
  const html = await r.text();
  if (!r.ok && r.status !== 404) throw new Error(`Apple answered ${r.status}`);
  const title = (html.match(/<title>([^<]*)<\/title>/) || [])[1] || '';
  const open = r.ok && r.url.includes(`id${APP_ID}`) && /TripMaker/.test(title);
  console.log(open ? `OPEN: ${title.trim()}` : `NOT OPEN YET: ${r.status} ${title.trim()}`);
  const l = await fetch(`https://itunes.apple.com/lookup?id=${APP_ID}&country=il&t=${Date.now()}`).then((x) => x.json()).catch(() => null);
  const app = l && l.results && l.results[0];
  console.log(app ? `lookup: ${app.version}, since ${app.releaseDate}, ${app.userRatingCount || 0} ratings` : 'lookup: does not list it yet');
  console.log(LIVE_SINCE ? `The site points to it since ${LIVE_SINCE}` : `The site says nothing of it yet.${open ? ' Fill in LIVE_SINCE in lib/app-store.js' : ''}`);
  if (LIVE_SINCE && !open) { console.log(`::error::the site links to ${URL}, which is not there`); process.exit(1); }
})().catch((e) => { console.log(`::error::${e.message}${e.cause ? ` (${e.cause.code || ''} ${e.cause.message || ''})` : ''}`); process.exit(1); });
