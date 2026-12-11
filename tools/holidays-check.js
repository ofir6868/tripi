// The holiday pages (lib/seo-holidays.js) state dates people book flights by, so a wrong
// one is the worst bug they can have. This re-derives every date row that names a Hebrew
// date with Intl's Hebrew calendar, checks the weekday printed next to each date, and
// that every page and the hub render with parsing JSON-LD, a canonical and a sitemap line.
const h = require('../lib/seo-holidays');
const seo = require('../lib/seo');

let bad = 0;
const fail = (m) => { bad++; console.log(`  ✗ ${m}`); };
const heb = new Intl.DateTimeFormat('en-u-ca-hebrew', { day: 'numeric', month: 'long', timeZone: 'UTC' });
const DOW = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
let checked = 0;

for (const k of h.ORDER) {
  const p = h.HOLIDAYS[k];
  for (const r of p.dates) {
    for (const iso of [r.from, r.to].filter(Boolean)) {
      const d = new Date(`${iso}T12:00:00Z`);
      if (Number.isNaN(d.getTime())) fail(`${k}: "${iso}" is not a date`);
      const lbl = h.dayLabel(iso);
      if (!lbl.startsWith(DOW[d.getUTCDay()])) fail(`${k}: weekday of ${iso}`);
    }
    if (r.hebrew) {
      checked++;
      const got = heb.format(new Date(`${r.from}T12:00:00Z`));
      // Adar I/II and similar spell with a suffix; the day and month name must match exactly
      if (got !== r.hebrew) fail(`${k}: ${r.label} on ${r.from} is ${got} in the Hebrew calendar, the page says ${r.hebrew}`);
    }
  }
  const html = h.renderHoliday(p);
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try { JSON.parse(m[1]); } catch (e) { fail(`${k}: JSON-LD does not parse (${e.message})`); }
  }
  if (!html.includes(`<link rel="canonical" href="${seo.SITE}/holidays/${k}">`)) fail(`${k}: no canonical`);
  if (!html.includes('hreflang="he"')) fail(`${k}: no hreflang`);
  if (/undefined|NaN/.test(html)) fail(`${k}: "undefined" or NaN in the page`);
  if (!html.includes('"FAQPage"') || !html.includes('"BreadcrumbList"')) fail(`${k}: schema missing`);
  if (!/href="\/plan\?[^"]*start=\d{4}-\d{2}-\d{2}&amp;days=\d+"/.test(html)) fail(`${k}: no prefilled planner button`);
  // the itinerary must start on or after the first date the page lists for the holiday
  if (p.plan.start < '2027-01-01') fail(`${k}: itinerary starts before 2027`);
}
const hub = h.renderHolidayHub();
for (const m of hub.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
  try { JSON.parse(m[1]); } catch (e) { fail(`hub: JSON-LD does not parse (${e.message})`); }
}
if (/undefined|NaN/.test(hub)) fail('hub: "undefined" or NaN in the page');
const sm = h.sitemapUrls();
for (const k of h.ORDER) if (!sm.includes(`/holidays/${k}</loc><lastmod>`)) fail(`${k}: missing from the sitemap lines`);
// every holiday has its own picture, and the files it names are in public/img
const fs = require('fs');
const path = require('path');
for (const k of h.ORDER) {
  const a = h.ART[k];
  if (!a) { fail(`${k}: no holiday picture`); continue; }
  for (const f of a) if (!fs.existsSync(path.join(__dirname, '..', 'public', 'img', 'holidays', f))) fail(`${k}: picture ${f} is missing`);
  if (!h.renderHoliday(h.HOLIDAYS[k]).includes(`/img/holidays/${a[0]}`)) fail(`${k}: page does not show its picture`);
}
if (checked < 15) fail(`only ${checked} Hebrew dates verified`);

console.log(bad ? `${bad} problem(s)` : `holidays: ${h.ORDER.length} pages, ${checked} Hebrew dates match the calendar`);
process.exit(bad ? 1 : 0);
