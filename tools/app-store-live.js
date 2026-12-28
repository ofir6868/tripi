// Is the iPhone app's page open in the Israeli App Store? Apple's public lookup, no key.
// Run before filling LIVE_SINCE in lib/app-store.js: node tools/app-store-live.js
// (workflow app-store-live). Exit 1 when the site points at a page that is not there.
const { APP_ID, URL, LIVE_SINCE } = require('../lib/app-store');
(async () => {
  const r = await fetch(`https://itunes.apple.com/lookup?id=${APP_ID}&country=il&t=${Date.now()}`);
  if (!r.ok) throw new Error(`Apple answered ${r.status}`);
  const app = (await r.json()).results[0];
  console.log(app ? `OPEN: "${app.trackName}" ${app.version}, since ${app.releaseDate}, ${app.userRatingCount || 0} ratings` : 'NOT OPEN YET: Apple does not list the app in Israel');
  console.log(LIVE_SINCE ? `The site points to it since ${LIVE_SINCE}` : `The site says nothing of it yet. ${app ? 'Fill in LIVE_SINCE in lib/app-store.js' : ''}`);
  if (LIVE_SINCE && !app) { console.log(`::error::the site links to ${URL}, which is not there`); process.exit(1); }
})().catch((e) => { console.log(`::error::${e.message}`); process.exit(1); });
