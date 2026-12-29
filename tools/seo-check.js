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
    for (const l of GUIDES[d.slug].sections.flatMap((s) => s.links || [])) if (!html.includes(`href="${l.url}"`)) fail(`${d.slug}: the link to ${l.url} did not land in its paragraph`);
    if (/undefined/.test(html)) fail(`${d.slug}: "undefined" in the page`);
  }
}
// The English siblings (lib/seo-en.js): every one renders, parses, points back to its
// Hebrew page, and has no Hebrew left in what a reader sees.
const seoEn = require('../lib/seo-en');
for (const d of seo.DESTINATIONS.filter(seoEn.hasEn)) {
  const html = seoEn.renderDestination(d);
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try { JSON.parse(m[1]); } catch (e) { fail(`en/${d.slug}: JSON-LD does not parse (${e.message})`); }
  }
  if (!html.includes(`<link rel="canonical" href="${seo.SITE}/en/destinations/${d.slug}">`)) fail(`en/${d.slug}: no canonical`);
  if (!html.includes(`hreflang="he" href="${seo.SITE}/destinations/${d.slug}"`)) fail(`en/${d.slug}: no Hebrew alternate`);
  if (!html.includes('<html lang="en" dir="ltr">')) fail(`en/${d.slug}: not marked English`);
  if (/undefined/.test(html)) fail(`en/${d.slug}: "undefined" in the page`);
  // a table, a list or a tip written for the English guide has to reach its page (2026-12-29)
  for (const s of (seoEn.EN[d.slug].guide?.sections || [])) {
    const parts = [...(s.table ? s.table.rows.map((r) => r[0]) : []), ...(s.list || []), ...(s.tip ? [s.tip] : [])];
    const lost = parts.find((t) => !html.includes(seo.escapeHtml(t)) && !html.includes(t));
    if (lost) fail(`en/${d.slug}: "${lost.slice(0, 40)}" is written but not on the page`);
  }
  const seen = html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ');
  const he = seen.match(/\S*[\u0590-\u05FF]\S*/);
  if (he) fail(`en/${d.slug}: Hebrew left on the page ("${he[0]}")`);
}
// The home page is the page for "מתכנן טיולים AI"; /ai-trip-planner is for how to plan with
// one. Two pages with the same title split the same search between them (2026-12-22).
{
  const html = seo.renderAiPage();
  const title = (h) => (h.match(/<title>([^<]+)<\/title>/) || [])[1] || '';
  const home = title(require('fs').readFileSync(require('path').join(__dirname, '../public/index.html'), 'utf8'));
  if (/undefined/.test(html)) fail('ai-trip-planner: "undefined" in the page');
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) JSON.parse(m[1]);
  if (!/action="\/plan"/.test(html)) fail('ai-trip-planner: the planner box is gone');
  if (!home.includes('מתכנן טיולים')) fail('home: the title no longer says מתכנן טיולים');
  if (title(html).includes('מתכנן טיולים')) fail('ai-trip-planner: its title competes with the home page');
}
// /trip-planning-app answers "אפליקציה לתכנון טיול" and leaves "מתכנן טיולים" to the home page
{
  const html = seo.renderAppPage();
  const title = (html.match(/<title>([^<]+)<\/title>/) || [])[1] || '';
  if (/undefined/.test(html)) fail('trip-planning-app: "undefined" in the page');
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) JSON.parse(m[1]);
  if (!title.includes('אפליקציה לתכנון טיול')) fail('trip-planning-app: the title lost its search');
  if (/מתכנן טיולים|AI/.test(title)) fail('trip-planning-app: its title competes with the home page');
  if (!/action="\/plan"/.test(html)) fail('trip-planning-app: the planner box is gone');
}
const sitemap = seo.renderSitemap();
if (!sitemap.includes('/trip-planning-app</loc>')) fail('trip-planning-app is missing from the sitemap');
if (!sitemap.includes('/en/destinations/rome</loc>')) fail('the English guides are missing from the sitemap');
for (const slug of Object.keys(GUIDES)) {
  if (!sitemap.includes(`/destinations/${slug}</loc><lastmod>`)) fail(`${slug}: guide missing from the sitemap with a lastmod`);
}
// an English page that lags behind its Hebrew guide is not an error (it shows the short
// English page meanwhile), but it is listed so the English text gets brought up to date
const enMissing = seo.DESTINATIONS.filter((d) => !seoEn.hasEn(d)).map((d) => d.slug);
const enNote = [seoEn.STALE.length && `English guide behind the Hebrew: ${seoEn.STALE.join(', ')}`, enMissing.length && `no English page yet: ${enMissing.join(', ')}`].filter(Boolean).join('; ');
console.log(bad ? `seo: ${bad} problem(s)` : `seo: ${seo.DESTINATIONS.length} pages (+${seo.DESTINATIONS.length - enMissing.length} English), ${Object.keys(GUIDES).length} guides render and parse${enNote ? ` (note: ${enNote})` : ''}`);
process.exit(bad ? 1 : 0);
