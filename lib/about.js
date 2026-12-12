// About pages: /about (Hebrew) and /en/about (English).
//
// Written for two readers: a traveller who wants to know who is behind the planner, and
// the people at booking sites and affiliate networks who review the site before they
// agree to work with it. They look for three things on one page — what the site is,
// how it earns money (the affiliate disclosure, stated plainly), and how to reach a
// person. Keep every claim here true of the product as it stands: no traffic figures,
// no awards, nothing a reviewer could check and find missing.
const seo = require('./seo');
const i18n = require('./i18n');
const { OPERATOR } = require('./legal');
const seoEn = require('./seo-en');

const { head, footer, escapeHtml: esc, DESTINATIONS } = seo;

const mail = () => `<a href="mailto:${esc(OPERATOR.email)}" dir="ltr">${esc(OPERATOR.email)}</a>`;
const section = (h, body) => `
    <h2>${esc(h)}</h2>
${body}`;
const p = (t) => `    <p>${t}</p>\n`;
const ul = (items) => `    <ul class="seo-list">\n${items.map((i) => `      <li>${i}</li>`).join('\n')}\n    </ul>\n`;

function renderAbout() {
  const path = '/about';
  const title = 'אודות טריפ מייקר | מתכנן טיולים בעברית';
  const description = 'מי אנחנו, מה טריפ מייקר עושה, איך האתר נשאר חינמי (קישורי שותפים, בגילוי נאות) ואיך יוצרים איתנו קשר.';
  const html = `${head({ title, description, path, jsonLd: [{
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'TRIP MAKER',
    url: seo.SITE,
    email: OPERATOR.email,
    areaServed: 'IL',
  }] })}
  <main class="page-shell seo-article legal-page">
    <nav class="seo-crumbs" aria-label="ניווט"><a href="/">דף הבית</a> › <span>אודות</span></nav>
    <h1>אודות <span class="accent">טריפ מייקר</span></h1>
    <p class="seo-lead">טריפ מייקר הוא מתכנן טיולים בעברית. בוחרים יעד ותאריכים, ומקבלים מסלול יום-אחר-יום שאפשר לערוך, לשתף עם החברים בקוד בן 6 ספרות ולקחת לטלפון.</p>
${section('מה עושים כאן', ul([
    '<strong>מסלול שנבנה בשבילכם.</strong> בינה מלאכותית מציעה בוקר, צהריים וערב לכל יום, מקבצת מקומות לפי אזור, ובודקת שעות פתיחה ומרחקים מול מקורות מפה אמיתיים.',
    '<strong>טיול משותף.</strong> כל המשתתפים רואים, עורכים ומצביעים על אותו מסלול, ורושמים הוצאות במקום אחד שמחשב מי חייב למי.',
    '<strong>הכול בטלפון.</strong> כל תחנה נפתחת בניווט בלחיצה, והמסלול עובד גם בלי קליטה.',
    `<strong>מדריכי יעדים.</strong> ${DESTINATIONS.length} יעדים עם מסלולים מוכנים, טיפים ושאלות נפוצות, ב<a href="/destinations">עמוד היעדים</a>.`,
  ]))}
${section('מי אנחנו', p('טריפ מייקר נבנה ומופעל בישראל על ידי צוות קטן של מפתחים שאוהבים לטייל. התחלנו כי תכנון טיול עם חברים נגמר תמיד בעשרה קבצים, שלוש קבוצות וואטסאפ ואקסל שאף אחד לא מעדכן. רצינו מקום אחד שבו המסלול, האנשים והכסף נמצאים יחד.'))}
${section('איך האתר נשאר חינמי', p('השימוש בטריפ מייקר חינמי. חלק מהקישורים באתר, למשל לאתרי הזמנת מלונות, אטרקציות וסיורים, כרטיסי eSIM, השכרת רכב, ביטוח נסיעות ופיצוי על טיסות שהתעכבו, הם <strong>קישורי שותפים</strong> (Affiliate). כשמזמינים דרכם, ייתכן שנקבל עמלה מהאתר החיצוני.') + ul([
    'המחיר שאתם משלמים לא משתנה בגלל זה.',
    'המסלול נבנה לפי היעד, התאריכים והרצונות שלכם. עמלה לא משפיעה על המקומות שמוצעים לכם או על הסדר שלהם.',
    'ההזמנה עצמה נעשית באתר החיצוני ובתנאים שלו. פרטי התשלום שלכם לא עוברים דרכנו.',
  ]) + p('הפרטים המלאים ב<a href="/terms">תנאי השימוש</a> וב<a href="/privacy">מדיניות הפרטיות</a>.'))}
${section('יצירת קשר', p(`שאלה, תקלה, רעיון או הצעה לשיתוף פעולה? כתבו לנו: ${mail()}. אנחנו קוראים כל הודעה.`))}
  </main>${footer({ href: '/plan', label: 'לתכנן טיול עכשיו' })}`;
  return i18n.localizePage(html, 'he', { pathHe: path, pathEn: '/en/about' });
}

// The English page is written for an international reader — above all the partner and
// affiliate teams who review the site and do not read Hebrew — not translated word by word.
function renderAboutEn() {
  const path = '/en/about';
  const title = 'About TripMaker | Collaborative AI trip planner';
  const description = 'Who we are, what TripMaker does, how the site stays free (affiliate links, disclosed) and how to reach us.';
  const html = `${head({ title, description, path, jsonLd: [{
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'TripMaker',
    url: `${seo.SITE}/en`,
    email: OPERATOR.email,
  }] })}
  <main class="page-shell seo-article legal-page">
    <nav class="seo-crumbs" aria-label="Breadcrumbs"><a href="/en">Home</a> › <span>About</span></nav>
    <h1>About <span class="accent">TripMaker</span></h1>
    <p class="seo-lead">TripMaker is a collaborative trip planner, built in Israel and used mostly by Israeli travellers planning trips abroad. Pick a destination and dates, and get a day-by-day itinerary you can edit, share with your group through a 6-digit code and take on your phone.</p>
${section('What it does', ul([
    '<strong>An itinerary built for you.</strong> AI drafts morning, afternoon and evening for each day, groups places by area, and checks opening hours and distances against real map data.',
    '<strong>A shared trip.</strong> Everyone in the group sees, edits and votes on the same plan, and logs expenses in one place that works out who owes whom.',
    '<strong>On your phone.</strong> Every stop opens in navigation with one tap, and the plan works without signal.',
    `<strong>Destination guides.</strong> ${DESTINATIONS.length} destinations with ready itineraries, tips and FAQs on the <a href="/en/destinations">destinations page</a>.`,
  ]))}
${section('Who we are', p('TripMaker is built and run in Israel by a small team of developers who love to travel. We started it because planning a trip with friends always ended in ten files, three group chats and a spreadsheet nobody updated. We wanted one place where the plan, the people and the money live together.'))}
${section('How the site stays free', p('TripMaker is free to use. Some links on the site, for example to hotel booking sites, tours and attractions, eSIMs, car rental, travel insurance and flight delay compensation, are <strong>affiliate links</strong>. If you book through them, we may earn a commission from that site.') + ul([
    'The price you pay does not change.',
    'Itineraries are built from your destination, dates and preferences. Commissions do not decide which places are suggested or in what order.',
    'Bookings happen on the partner\'s own site, under its terms. Your payment details never pass through us.',
  ]))}
${section('Contact', p(`Questions, bugs, ideas or partnership proposals: ${mail()}. A person reads every message.`))}
  </main>${seoEn.footer({ href: '/plan?lang=en', label: 'Plan a trip' })}`;
  return i18n.localizePage(html, 'en', { pathHe: '/about', pathEn: path });
}

module.exports = { renderAbout, renderAboutEn };
