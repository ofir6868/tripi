// /eclipse-2027 sends people to stand somewhere at a certain minute, so a slip in a table is
// its worst bug: the order of the times, the text against the tables, the links and the dates.
const e = require('../lib/seo-eclipse');
const seo = require('../lib/seo');
const { MONTHS } = require('../lib/seo-months');

let bad = 0;
const fail = (m) => { bad++; console.log(`  ✗ ${m}`); };
const min = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };

if (new Date(`${e.DAY}T12:00:00Z`).getUTCDay() !== 1) fail('2 August 2027 is not a Monday');
for (const [city, a, b, c, p] of e.ISRAEL) {
  if (!(min(a) < min(b) && min(b) < min(c)) || min(c) - min(a) < 150 || min(c) - min(a) > 165) fail(`${city}: times out of order`);
  if (p < 74 || p > 90) fail(`${city}: ${p}% covered, Israel is between 75 and 89`);
}
e.SPAIN.forEach(([town, len, at], i) => {
  if (i && min(len) > min(e.SPAIN[i - 1][1])) fail(`${town}: the table is not longest first`);
  if (min(at) < min('10:45') || min(at) > min('10:49')) fail(`${town}: darkness at ${at}`);
});
const NAMES = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
for (const [d] of e.WEEK) {
  const [, day, mon] = d.match(/(\d+)\.(\d+)$/);
  if (!d.includes(NAMES[new Date(Date.UTC(2027, mon - 1, day)).getUTCDay()])) fail(`wrong weekday: ${d}`);
}
const html = e.renderEclipse();
for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) JSON.parse(m[1]);
if (/undefined|NaN|\[object/.test(html)) fail('"undefined" on the page');
if (/[–—]/.test(html.slice(html.indexOf('<main'), html.indexOf('</main>')))) fail('a dash in the text');
for (const [, , peak] of [e.ISRAEL[0]]) if (!e.FAQ[0][1].includes(peak)) fail('the answer about Tel Aviv disagrees with the table');
if (!e.FAQ[1][1].includes(`${e.ISRAEL.find((r) => r[0] === 'אילת')[4]}% באילת`)) fail('the answer about Eilat disagrees with the table');
for (const [, id] of html.matchAll(/href="#([a-z]+)"/g)) if (!html.includes(`id="${id}"`)) fail(`#${id} leads nowhere`);
if (e.TITLE.length > 75) fail(`title is ${e.TITLE.length} characters`);
if (!html.includes(`<link rel="canonical" href="${seo.SITE}${e.PATH}">`)) fail('no canonical');
if (!seo.renderSitemap().includes(`${e.PATH}</loc>`)) fail('missing from the sitemap');
if (MONTHS.august.event.more[0] !== e.PATH) fail('the August page does not lead here');

if (bad) { console.log(`eclipse-check: ${bad} problem(s)`); process.exit(1); }
console.log(`eclipse-check: ok (${e.ISRAEL.length} cities, ${e.SPAIN.length} towns)`);
