// /llms.txt (https://llmstxt.org): a plain-text map of the site for AI assistants
// and AI search (ChatGPT search, Gemini, Perplexity). Built from the same lists as
// the sitemap (lib/seo.js), so a new guide shows up here by itself.
// Literal requires only: this runs inside the Vercel function.
const seo = require('./seo');
const holidays = require('./seo-holidays');

const SITE = seo.SITE;
const strip = (t) => String(t || '').replace(/\s*\|\s*טריפ מייקר\s*$/, '').replace(/\s+/g, ' ').trim();
const line = (path, title, desc) => `- [${strip(title)}](${SITE}${path}): ${strip(desc)}`;

// A destination without its own description falls back to the start of its intro.
const firstSentences = (t) => {
  const text = strip(t);
  if (text.length <= 200) return text;
  const cut = text.slice(0, 200);
  const end = cut.lastIndexOf('. ');
  return end > 60 ? cut.slice(0, end + 1) : `${cut.slice(0, cut.lastIndexOf(' '))}…`;
};

function renderLlms() {
  const audiences = [...Object.values(seo.AUDIENCES), seo.AI_PAGE, seo.APP_PAGE];
  return [
    '# טריפ מייקר · TRIP MAKER',
    '',
    '> טריפ מייקר (TRIP MAKER) הוא מתכנן טיולים בעברית, בחינם ובלי הרשמה: עונים על כמה שאלות, וה-AI בונה מסלול טיול יום-אחר-יום עם אטרקציות, מסעדות ומלונות מקובצים לפי אזור. כל טיול מקבל קוד שיתוף בן 6 ספרות, החברים עורכים ומצביעים יחד, וכל תחנה נפתחת בגוגל מפות. נבנה לטלפון וניתן להתקנה כאפליקציה.',
    '',
    'TRIP MAKER is a free Hebrew-language AI trip planner for Israeli travellers: day-by-day itineraries, a 6-digit share code for friends to edit together, and Google Maps links for every stop.',
    '',
    '## Main pages',
    line('/', 'דף הבית', 'מה טריפ מייקר עושה ואיך מתחילים'),
    line('/plan', 'תכנון טיול חדש', 'האשף שבונה מסלול טיול תוך דקה'),
    line('/destinations', 'מדריכי יעדים', `${seo.DESTINATIONS.length} יעדים עם מסלול מוצע, עונה ומה לראות`),
    line('/itineraries', 'מסלולים של מטיילים', 'טיולים שמטיילים פרסמו'),
    line('/days-off', 'מחשבון ימי חופש 2027', 'כמה ימים ברצף יוצאים מכל חג לפי מספר ימי החופש שלוקחים'),
    line('/eclipse-2027', 'ליקוי חמה 2 באוגוסט 2027', 'שעות לכל עיר בישראל, איפה הליקוי מלא בדרום ספרד, ומסלול של שבוע סביבו'),
    line('/split', 'מחשבון התחשבנות בטיול', 'מי חייב למי אחרי טיול עם חברים'),
    '',
    '## Guides by trip type',
    ...audiences.map((a) => line(`/${a.slug}`, a.title, a.description)),
    '',
    '## Trips by Israeli holiday',
    line('/holidays', 'לאן לטוס בחגים 2027', 'תאריכי החגים של 2027, ימי חופש וחופשות בתי הספר'),
    ...holidays.ORDER.map((k) => holidays.HOLIDAYS[k]).map((h) => line(holidays.pathOf(h), h.title, h.description)),
    '',
    '## Long-trip routes',
    ...Object.values(seo.ROUTES).map((r) => line(`/routes/${r.slug}`, r.title, r.description)),
    '',
    '## Destinations',
    ...seo.DESTINATIONS.map((d) => line(`/destinations/${d.slug}`, d.title, d.description || firstSentences(d.intro))),
    '',
    '## Optional',
    `- [Sitemap](${SITE}/sitemap.xml)`,
    `- [תנאי שימוש](${SITE}/terms)`,
    `- [מדיניות פרטיות](${SITE}/privacy)`,
    '',
  ].join('\n');
}

module.exports = { renderLlms };
