// Every destination page renders, every guide page carries its day-by-day block, and every
// JSON-LD block on them parses. A typo in lib/seo-guides*.js should fail here, not in
// Google's rich-results report a week later.
const seo = require('../lib/seo');
const { GUIDES } = require('../lib/seo-guides');

let bad = 0;
const fail = (m) => { bad++; console.log(`  ✗ ${m}`); };
for (const d of seo.DESTINATIONS) {
  const html = seo.renderDestination(d, []);
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try { JSON.parse(m[1]); } catch (e) { fail(`${d.slug}: JSON-LD does not parse (${e.message})`); }
  }
  if (!html.includes(`<link rel="canonical" href="${seo.SITE}/destinations/${d.slug}">`)) fail(`${d.slug}: no canonical`);
  if (GUIDES[d.slug]) {
    if (!html.includes('id="itinerary"')) fail(`${d.slug}: guide without its itinerary`);
    if (!html.includes('"TouristTrip"')) fail(`${d.slug}: guide without TouristTrip schema`);
    if (/undefined/.test(html)) fail(`${d.slug}: "undefined" in the page`);
  }
}
const sitemap = seo.renderSitemap();
for (const slug of Object.keys(GUIDES)) {
  if (!sitemap.includes(`/destinations/${slug}</loc><lastmod>`)) fail(`${slug}: guide missing from the sitemap with a lastmod`);
}
console.log(bad ? `seo: ${bad} problem(s)` : `seo: ${seo.DESTINATIONS.length} pages, ${Object.keys(GUIDES).length} guides render and parse`);
process.exit(bad ? 1 : 0);
