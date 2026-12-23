// /days-off tells people which days to ask off work, so a wrong date is its worst bug. This
// re-derives every holiday from Intl's Hebrew calendar, compares with /holidays, recounts
// answers worked out by hand on the 2027 calendar, and renders both pages.
const DO = require('../public/js/days-off.js');
const page = require('../lib/seo-days-off');
const seo = require('../lib/seo');
const { HOLIDAYS: PAGES } = require('../lib/seo-holidays');

let bad = 0;
const fail = (m) => { bad++; console.log(`  ✗ ${m}`); };
const heb = new Intl.DateTimeFormat('en-u-ca-hebrew', { day: 'numeric', month: 'long', timeZone: 'UTC' });
const next = (iso, k) => new Date(Date.parse(`${iso}T12:00:00Z`) + k * 864e5).toISOString().slice(0, 10);
const pageDates = new Set(Object.values(PAGES).flatMap((p) => p.dates.flatMap((r) => [r.from, r.to])));

for (const h of DO.HOLIDAYS) {
  for (const iso of h.off) {
    const got = heb.format(new Date(`${iso}T12:00:00Z`));
    if (got !== h.hebrew[iso]) fail(`${h.name}: ${iso} is ${got}, the calculator says ${h.hebrew[iso]}`);
    if (!pageDates.has(iso)) fail(`${h.name}: ${iso} is not a date on the holiday pages`);
  }
  for (const iso of h.eve) if (!h.off.includes(next(iso, 1))) fail(`${h.name}: ${iso} is not the day before a holiday`);
  for (const iso of h.mid) if (iso <= h.off[0] || iso >= h.off[h.off.length - 1]) fail(`${h.name}: ${iso} is outside the holiday`);
}

const want = (label, opts, key, from, to, cost) => {
  const r = DO.results(opts).find((x) => x.key === key);
  const s = r && `${r.from}..${r.to} for ${r.cost}`;
  if (s !== `${from}..${to} for ${cost}`) fail(`${label}: got ${s}, counted ${from}..${to} for ${cost}`);
};
want('Independence Day, one day (Thu)', { n: 1 }, 'atzmaut', '2027-05-12', '2027-05-15', 1);
want('Pesach, four days (Sun-Tue, Thu)', { n: 4 }, 'pesach', '2027-04-22', '2027-05-01', 4);
want('Sukkot, five days (Sun-Thu)', { n: 5 }, 'sukkot', '2027-10-15', '2027-10-23', 5);
want('Sukkot, hol hamoed closed, none', { n: 0, mid: true }, 'sukkot', '2027-10-15', '2027-10-23', 0);
want('Rosh Hashana to Yom Kippur, five days', { n: 5 }, 'rosh', '2027-10-01', '2027-10-11', 5);
want('Yom Kippur to Simchat Torah, nine days', { n: 9 }, 'kippur', '2027-10-08', '2027-10-23', 9);
want('Shavuot, none, Fridays worked', { n: 0, fri: true }, 'shavuot', '2027-06-11', '2027-06-12', 0);

const html = page.renderDaysOff();
for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) JSON.parse(m[1]);
for (const [name, h] of [['page', html], ['embed', page.renderEmbed()]]) if (/undefined|NaN/.test(h)) fail(`${name}: "undefined" or NaN`);
if (!html.includes(`<link rel="canonical" href="${seo.SITE}/days-off">`)) fail('no canonical');
if (!seo.renderSitemap().includes('/days-off</loc>')) fail('missing from the sitemap');
if (!page.renderEmbed().includes('content="noindex"')) fail('the embed must stay out of search');
if (!/rel="nofollow"/.test(page.EMBED_CODE)) fail('the embed credit link must be nofollow');
console.log(bad ? `days off: ${bad} problem(s)` : `days off: ${DO.HOLIDAYS.length} holidays match the Hebrew calendar, 7 answers recounted`);
process.exit(bad ? 1 : 0);
