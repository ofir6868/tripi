// The "לאן לטוס החודש" pages (lib/seo-months.js) send people to a destination in a given
// month, so the worst bug they can have is a destination out of season. This reads each
// destination's own `season` line in lib/seo.js and fails if a month page lists it in a
// month that line doesn't cover; then renders every page and the hub, and checks their
// JSON-LD parses and the sitemap names them.
const m = require('../lib/seo-months');
const seo = require('../lib/seo');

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

let n = 0;
m.ORDER.forEach((slug, idx) => {
  const page = m.MONTHS[slug];
  for (const g of page.groups) for (const s of g.dests) {
    n++;
    const d = seo.BY_SLUG.get(s);
    if (!d) { fail(`${slug}: no destination "${s}"`); continue; }
    if (!monthsOf(d.season).has(idx + 1)) fail(`${slug}: ${s} is out of season ("${d.season}")`);
  }
  const html = m.renderMonth(page);
  for (const ld of html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g) || []) {
    try { JSON.parse(ld.replace(/^<script[^>]*>|<\/script>$/g, '')); } catch { fail(`${slug}: JSON-LD does not parse`); }
  }
  if (!html.includes(`<link rel="canonical" href="${seo.SITE}/where-to-fly/${slug}">`)) fail(`${slug}: canonical`);
  if (!m.sitemapUrls().includes(`/where-to-fly/${slug}<`)) fail(`${slug}: sitemap`);
});
// the hub puts the month of Israel's clock first: 23:30 UTC on Jan 31 is already February here
const feb = m.currentMonth(new Date('2027-01-31T23:30:00Z'));
if (feb.slug !== 'february') fail(`current month at 01:30 on Feb 1 in Israel is ${feb.slug}`);
if (!m.renderMonthHub(new Date('2027-07-10T12:00:00Z')).includes('החודש: יולי')) fail('hub: current month');
console.log(`months: ${m.ORDER.length} pages, ${n} destinations in season${bad ? `, ${bad} problems` : ''}`);
process.exit(bad ? 1 : 0);
