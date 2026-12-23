// /days-off — the vacation-days calculator page, and /days-off/embed, the same calculator bare
// for another site's <iframe>.
//
// Why it exists (2026-12-23): no other site links to tripmaker.co.il, and that holds back
// every search we want. Letters asking for links are not something the owner wants to send, so
// this is a thing people link to on their own: every winter Israeli news sites, HR pages and
// blogs answer "how many days off do I need around each holiday", and all of them do it as a
// fixed table. Google already showed /holidays/long-weekends around 6th for "חופש 2027".
// Embed credit is a plain brand link with rel="nofollow": Google treats keyword links spread
// through widgets as link spam, and the page is worth citing without that.
//
// The answers are public/js/days-off.js, drawn here once so the page is whole without scripts.
const seo = require('./seo');
const DO = require('../public/js/days-off.js');

const PATH = '/days-off';
const UPDATED = '2026-12-23';
const TITLE = `מחשבון ימי חופש ${DO.YEAR}: כמה ימים ברצף יוצאים מכל חג | טריפ מייקר`;
const DESCRIPTION = `כמה ימי חופש לקחת ליד כל חג ב-${DO.YEAR} כדי לקבל הכי הרבה ימים ברצף. בוחרים מספר ומקבלים תאריכים לפסח, יום העצמאות, שבועות, ראש השנה, יום כיפור וסוכות.`;

const esc = seo.escapeHtml;
const by = (o) => Object.fromEntries(DO.results(o).map((r) => [r.key, r]));
const range = (r) => `${DO.short(r.from)} עד ${DO.short(r.to)}`;

// the numbers in the text come from the calculator, so they can't disagree with it
const N1 = by({ n: 1 }), N4 = by({ n: 4 }), N5 = by({ n: 5 }), N9 = by({ n: 9 });
const FAQ = [
  [`איזה חג ב-${DO.YEAR} הכי משתלם לחופשה?`,
    `פסח. 4 ימי חופש נותנים ${N4.pesach.days} ימים ברצף, ${range(N4.pesach)}. לסוף שבוע ארוך מספיק יום חופש אחד: ליד יום העצמאות, למשל, הוא נותן ${N1.atzmaut.days} ימים, ${range(N1.atzmaut)}.`],
  ['כמה ימי חופש צריך לסוכות 2027?',
    `חול המועד הוא ראשון עד חמישי, אז 5 ימי חופש נותנים ${N5.sukkot.days} ימים, ${range(N5.sukkot)}. מי שחול המועד סגור אצלו מקבל אותם בלי לקחת אף יום.`],
  ['אפשר לחבר את כל חגי תשרי לחופשה אחת?',
    `כמעט. עם 5 ימי חופש מחברים את ראש השנה ליום כיפור, ${N5.rosh.days} ימים, ${range(N5.rosh)}. עם 9 ימים יוצאים לפני יום כיפור וחוזרים אחרי שמחת תורה, ${N9.kippur.days} ימים, ${range(N9.kippur)}.`],
  ['ערב חג הוא יום חופש?',
    'תלוי במקום העבודה. ברוב המקומות זה יום מקוצר, ובחלקם נספר חצי יום חופש או שהמשרד סגור. המחשבון סופר אותו כיום עבודה מלא, ואפשר לשנות את זה בכפתור.'],
  ['פורים וחנוכה נחשבים?',
    'לא. פורים, חנוכה, ל"ג בעומר ותשעה באב הם ימי עבודה ברוב המקומות, אז המחשבון לא סופר אותם כחופש.'],
];

const controls = `<div class="do-step">
        <span id="do-n-label">עד כמה ימי חופש לקחת לכל חג?</span>
        <div role="group" aria-labelledby="do-n-label">
          <button type="button" aria-label="פחות">−</button><b class="do-n" aria-live="polite">${DO.DEFAULTS.n}</b><button type="button" aria-label="יותר">+</button>
        </div>
      </div>
      <div class="do-opts">
        <button type="button" data-k="mid" aria-pressed="false">חול המועד סגור אצלי</button>
        <button type="button" data-k="eve" aria-pressed="false">לא עובדים בערב חג</button>
        <button type="button" data-k="fri" aria-pressed="false">עובדים בשישי</button>
      </div>`;
const legend = '<p class="do-legend"><span class="is-take">1</span> יום חופש שלוקחים <span>1</span> חג או סוף שבוע</p>';
const app = (target) => `<section class="do-app glass" id="days-off"${target ? ' data-embed' : ''} aria-label="מחשבון ימי חופש">
      ${controls}
      ${legend}
      <ul class="do-list">
      ${DO.listHtml(DO.DEFAULTS, target)}
      </ul>
    </section>`;

const EMBED_CODE = `<iframe src="${seo.SITE}${PATH}/embed" title="מחשבון ימי חופש ${DO.YEAR}" width="100%" height="640" style="border:0;border-radius:16px" loading="lazy"></iframe>
<p>מחשבון: <a href="${seo.SITE}${PATH}" rel="nofollow">טריפ מייקר</a></p>`;

function renderDaysOff() {
  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: `מחשבון ימי חופש ${DO.YEAR}`,
      url: `${seo.SITE}${PATH}`,
      applicationCategory: 'UtilitiesApplication',
      operatingSystem: 'Any',
      inLanguage: 'he',
      dateModified: UPDATED,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'ILS' },
      description: DESCRIPTION,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'דף הבית', item: `${seo.SITE}/` },
        { '@type': 'ListItem', position: 2, name: 'טיסות בחגים', item: `${seo.SITE}/holidays` },
        { '@type': 'ListItem', position: 3, name: 'מחשבון ימי חופש', item: `${seo.SITE}${PATH}` },
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
    },
  ];
  // the fixed table people quote: what each holiday gives for 1, 3 and 5 days
  const cols = [1, 3, 5].map((n) => [n, by({ n })]);
  const cell = (m, h) => { const r = m[h.key]; return `${r.days} ימים<br><small>${range(r)}</small>`; };
  return `${seo.head({ title: TITLE, description: DESCRIPTION, path: PATH, jsonLd })}
  <link rel="stylesheet" href="/css/days-off.css">
  <main class="page-shell seo-article do-page">
    <nav class="seo-crumbs" aria-label="ניווט"><a href="/">דף הבית</a> › <a href="/holidays">טיסות בחגים</a> › <span>מחשבון ימי חופש</span></nav>
    <h1>מחשבון <span class="accent">ימי חופש ${DO.YEAR}</span></h1>
    <p class="seo-lead">כמה ימים ברצף יוצאים מכל חג, ואילו ימים לבקש מהעבודה.</p>

    ${app('')}

    <h2>כל החגים של ${DO.YEAR} בטבלה אחת</h2>
    <div class="guide-tablewrap" tabindex="0" role="group" aria-label="ימים ברצף לפי ימי חופש">
      <table class="guide-table do-table">
        <thead><tr><th>חג</th><th>יום אחד</th><th>3 ימים</th><th>5 ימים</th></tr></thead>
        <tbody>${DO.HOLIDAYS.map((h) => `
          <tr><td><a href="${h.page}">${esc(h.name)}</a></td>${cols.map(([, m]) => `<td>${cell(m, h)}</td>`).join('')}</tr>`).join('')}
        </tbody>
      </table>
    </div>
    <p class="seo-muted">למי שעובד ראשון עד חמישי, כשחול המועד וערב חג הם ימי עבודה.</p>

    <section class="seo-faq">
      <h2>שאלות נפוצות</h2>
      ${FAQ.map(([q, a]) => `
      <details>
        <summary>${esc(q)}</summary>
        <p>${esc(a)}</p>
      </details>`).join('')}
      <details id="embed">
        <summary>אפשר לשים את המחשבון באתר שלי?</summary>
        <p>כן, בחינם. מדביקים את הקוד הזה בעמוד, והמחשבון מופיע בו.</p>
        <pre class="do-code" dir="ltr"><code id="do-embed-code">${esc(EMBED_CODE)}</code></pre>
        <button class="btn btn-ghost" id="do-embed-copy" type="button">העתקת הקוד</button>
      </details>
    </section>
  </main>
  <script defer src="/js/days-off.js"></script>${seo.footer({ href: '/plan', label: 'לתכנן טיול לחג' })}`;
}

// The bare calculator. It carries no session, no header and no analytics, which is why it is
// the one page of the site another site may frame (routes/seo.js lifts the header).
function renderEmbed() {
  return `<!DOCTYPE html>
<html lang="he" dir="rtl">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="robots" content="noindex">
  <title>${esc(TITLE)}</title>
  <link rel="canonical" href="${seo.SITE}${PATH}">
  <link rel="stylesheet" href="/css/style.css">
  <link rel="stylesheet" href="/css/days-off.css">
</head>
<body class="do-embed">
  ${app('_blank')}
  <p class="do-by"><a href="${PATH}" target="_blank" rel="noopener">מחשבון ימי חופש של טריפ מייקר</a></p>
  <script defer src="/js/days-off.js"></script>
</body>
</html>`;
}

module.exports = { PATH, UPDATED, TITLE, FAQ, EMBED_CODE, renderDaysOff, renderEmbed };
