// The "לאן לטוס החודש" pages (lib/seo-months.js) send people to a destination in a given
// month, so the worst bug they can have is a destination out of season. This reads each
// destination's own `season` line in lib/seo.js and fails if a month page lists it in a
// month that line doesn't cover; then renders every page and the hub, and checks their
// JSON-LD parses and the sitemap names them.
const m = require('../lib/seo-months');
const seo = require('../lib/seo');
const facts = require('../lib/month-facts');

let bad = 0;
const fail = (s) => { bad++; console.log(`  ✗ ${s}`); };
const NAMES = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];

// "אפריל–יוני, ספטמבר–אוקטובר" · "כל השנה; הכי טוב …" · "מאי–ספטמבר; סקי בחורף" → months 1..12
function monthsOf(season) {
  const out = new Set();
  for (const part of String(season).replace(/\([^)]*\)/g, '').split(/[,;]/)) {
    if (/כל השנה/.test(part)) for (let i = 1; i <= 12; i++) out.add(i);
    if (/בחורף/.test(part)) [12, 1, 2, 3].forEach((i) => out.add(i));
    const found = [];
    const re = new RegExp(NAMES.join('|'), 'g');
    let x;
    while ((x = re.exec(part))) found.push({ n: NAMES.indexOf(x[0]) + 1, at: x.index, len: x[0].length });
    for (let k = 0; k < found.length; k++) {
      const a = found[k], b = found[k + 1];
      if (b && /^\s*–\s*$/.test(part.slice(a.at + a.len, b.at))) {
        for (let i = a.n; ; i = (i % 12) + 1) { out.add(i); if (i === b.n) break; }
        k++;
      } else out.add(a.n);
    }
  }
  return out;
}

// a reason belongs to one month: the same line on two pages makes them one page
const whys = new Map();
let n = 0;
m.ORDER.forEach((slug, idx) => {
  const page = m.MONTHS[slug];
  for (const g of page.groups) for (const s of m.destsOf(g)) {
    n++;
    if (g.rows && !facts.WEATHER[s]) fail(`${slug}: ${s} has no weather in lib/month-facts.js`);
    const d = seo.BY_SLUG.get(s);
    if (!d) { fail(`${slug}: no destination "${s}"`); continue; }
    if (!g.cold && !monthsOf(d.season).has(idx + 1)) fail(`${slug}: ${s} is out of season ("${d.season}")`);
  }
  const html = m.renderMonth(page);
  for (const ld of html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g) || []) {
    try { JSON.parse(ld.replace(/^<script[^>]*>|<\/script>$/g, '')); } catch { fail(`${slug}: JSON-LD does not parse`); }
  }
if (/undefined|NaN/.test(html)) fail(`${slug}: "undefined" in the page`);
  if (/טסים בה/.test(html)) fail(`${slug}: "בה" before a holiday's name`);
  if (m.isFull(page)) {
    const title = m.titleOf(page), desc = m.descOf(page);
    if (title.length > 65) fail(`${slug}: title is ${title.length} chars`);
    if (desc.length > 160) fail(`${slug}: description is ${desc.length} chars`);
    for (const g of page.groups) for (const [s, why] of g.rows || []) {
      if (whys.has(why)) fail(`${slug}: the reason for ${s} is already on ${whys.get(why)}`);
      whys.set(why, slug);
    }
  }
  if (!html.includes(`<link rel="canonical" href="${seo.SITE}/where-to-fly/${slug}">`)) fail(`${slug}: canonical`);
  if (!m.sitemapUrls().includes(`/where-to-fly/${slug}<`)) fail(`${slug}: sitemap`);
});
// the hub puts the month of Israel's clock first: 23:30 UTC on Jan 31 is already February here
const feb = m.currentMonth(new Date('2027-01-31T23:30:00Z'));
if (feb.slug !== 'february') fail(`current month at 01:30 on Feb 1 in Israel is ${feb.slug}`);
if (!m.renderMonthHub(new Date('2027-07-10T12:00:00Z')).includes('החודש: יולי')) fail('hub: current month');
// "איפה חם עכשיו" has an answer in every month of the year
m.ORDER.forEach((slug, i) => {
  const html = m.renderMonthHub(new Date(Date.UTC(2027, i, 15, 12)));
  if (m.warmNow(m.MONTHS[slug]).length < 2) fail(`hub in ${slug}: ${m.warmNow(m.MONTHS[slug]).length} warm places`);
  if (/undefined|NaN/.test(html)) fail(`hub in ${slug}: "undefined" in the page`);
});
// a dated question leaves with its year
const after = m.renderMonth(m.MONTHS.august, new Date('2027-09-05T12:00:00Z'));
if (/ליקוי|ב-?2027/.test(after)) fail('August 2028 still speaks of the 2027 eclipse');
if (!m.renderMonth(m.MONTHS.august, new Date('2027-07-05T12:00:00Z')).includes('id="eclipse"')) fail('August 2027 without the eclipse');
if (m.renderMonth(m.MONTHS.february, new Date('2027-03-05T12:00:00Z')).includes('ב-2027?')) fail('February 2028 still answers about 2027');
// the year in the title rolls over when the month has passed, by Israel's clock
if (m.yearOf(m.MONTHS.january, new Date('2026-12-23T12:00:00Z')) !== 2027) fail('January 2027 from December 2026');
if (m.yearOf(m.MONTHS.january, new Date('2027-01-31T21:00:00Z')) !== 2027) fail('January is still 2027 on its last evening');
if (m.yearOf(m.MONTHS.january, new Date('2027-01-31T23:30:00Z')) !== 2028) fail('January turns to 2028 on February 1');
// a seasonal route shows only in its months, and the destination's own guide doesn't say otherwise
const { GUIDES } = require('../lib/seo-guides');
for (const [slug, f] of Object.entries(facts.FLIGHT)) {
  if (f.months && NAMES.some((_, i) => !!facts.flightIn(slug, i) !== f.months.includes(i + 1))) fail(`${slug}: shown as non-stop outside its months`);
  const line = ((GUIDES[slug] || {}).facts || []).map((r) => r[1]).find((t) => /(בלי|אין) קו ישיר/.test(t));
  if (line) fail(`${slug}: non-stop on the month pages, "${line}" in its guide`);
}
// routes open and close: look at the list again twice a year (a note, not a failure)
if (Date.now() - Date.parse(facts.CHECKED) > 183 * 864e5) console.log(`  note: flight hours in lib/month-facts.js were last checked on ${facts.CHECKED}`);
console.log(`months: ${m.ORDER.length} pages, ${n} destinations in season${bad ? `, ${bad} problems` : ''}`);
process.exit(bad ? 1 : 0);
