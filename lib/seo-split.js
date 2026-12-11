// /split — "מחשבון התחשבנות בטיול": a free who-owes-whom calculator that needs no
// account, no trip and no server.
//
// Why it exists (2026-12-11): almost all of TripMaker's visitors come from Google, and a
// month brought about eighty people. A guide page is read once; a settle-up calculator is
// used at the END of every group trip — and its result is sent to the group's WhatsApp
// chat. So every use puts a tripmaker.co.il link in front of the four to ten people who
// will plan the next trip together. That is distribution that runs by itself.
//
// Rules this page keeps:
// - The whole bill lives in the URL hash (public/js/split.js), never on our server: a
//   group's spending is theirs, nobody signs in, and a shared link opens the same bill
//   for everyone in the chat. Nothing is stored, so nothing can leak.
// - The math is the trip page's own (computeMoney in public/js/trip-modals.js): biggest
//   debtor pays biggest creditor until every balance is zero, so the calculator and the
//   product never disagree about who owes whom.
// - The page is server-rendered Hebrew with FAQ schema, like every other page in lib/seo.js:
//   the calculator draws itself in JavaScript, the text around it is what search reads.
const seo = require('./seo');

const PATH = '/split';
const TITLE = 'מחשבון התחשבנות בטיול: מי חייב למי | חלוקת הוצאות בין חברים · TRIP MAKER';
const DESCRIPTION = 'מחשבון חלוקת הוצאות חינמי לטיול עם חברים: מוסיפים מי שילם על מה, ומקבלים את מספר ההעברות הקטן ביותר שסוגר את החשבון. בלי הרשמה, בלי אפליקציה, ושולחים לקבוצה בוואטסאפ בלחיצה.';

const FAQ = [
  ['איך מחשבים מי חייב למי אחרי טיול?',
    'לכל אחד סוכמים כמה שילם, ומורידים את החלק שלו בכל הוצאה שהוא שותף בה. מי שיצא במינוס חייב, מי שיצא בפלוס צריך לקבל. אחר כך החייב הגדול מעביר לנושה הגדול, וחוזרים על זה עד שכולם מאוזנים. כך יוצא המספר הקטן ביותר של העברות.'],
  ['מה אם לא כולם השתתפו בכל הוצאה?',
    'בכל הוצאה מסמנים בין מי היא מתחלקת. ארוחה שרק שלושה אכלו מתחלקת רק ביניהם, והמחשבון מחשב לכל אחד את החלק שלו בנפרד.'],
  ['צריך להירשם או להוריד אפליקציה?',
    'לא. המחשבון עובד בדפדפן, בלי הרשמה. החשבון נשמר בקישור עצמו ולא אצלנו, ומי שמקבל את הקישור רואה בדיוק את אותו חשבון ויכול לתקן אותו.'],
  ['איך שולחים את החשבון לקבוצה?',
    'לוחצים "שליחה לקבוצה בוואטסאפ". נשלחת הודעה עם מי מעביר למי וכמה, וקישור לחשבון המלא, כך שכל אחד יכול לבדוק את ההוצאות בעצמו.'],
  ['מה ההבדל בין זה לבין ספליטוויז?',
    'הרעיון זהה: מי שילם, בין מי מתחלק, ומינימום העברות. כאן אין חשבון, אין פרסומות ואין הגבלה על מספר ההוצאות. מי שמתכנן את הטיול הבא ב-TRIP MAKER מקבל את אותה התחשבנות בתוך דף הטיול, ליד המסלול.'],
  ['אפשר לחשב בדולרים או ביורו?',
    'כן. בוחרים מטבע אחד לחשבון כולו. אם שילמתם בכמה מטבעות, הכי פשוט להמיר כל הוצאה למטבע אחד לפני שמזינים אותה.'],
];

function renderSplit() {
  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: 'מחשבון התחשבנות בטיול',
      url: `${seo.SITE}${PATH}`,
      applicationCategory: 'FinanceApplication',
      operatingSystem: 'Any',
      inLanguage: 'he',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'ILS' },
      description: DESCRIPTION,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'דף הבית', item: `${seo.SITE}/` },
        { '@type': 'ListItem', position: 2, name: 'מחשבון התחשבנות', item: `${seo.SITE}${PATH}` },
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
    },
  ];
  const esc = seo.escapeHtml;
  return `${seo.head({ title: TITLE, description: DESCRIPTION, path: PATH, jsonLd })}
  <link rel="stylesheet" href="/css/split.css">
  <main class="page-shell seo-article split-page">
    <nav class="seo-crumbs" aria-label="ניווט"><a href="/">דף הבית</a> › <span>מחשבון התחשבנות</span></nav>
    <h1>מחשבון התחשבנות בטיול: מי חייב למי</h1>
    <p class="seo-lead">מוסיפים מי היה בטיול ומי שילם על מה, ומקבלים את מספר ההעברות הקטן ביותר שסוגר את החשבון. חינם, בלי הרשמה, ושולחים לקבוצה בלחיצה.</p>

    <div id="split-shared" class="split-shared glass" hidden>
      <strong>קיבלתם חשבון מהקבוצה</strong>
      <span>אפשר לבדוק כל הוצאה ולתקן. כל שינוי נשמר בקישור החדש ששולחים בחזרה.</span>
    </div>

    <section class="split-app glass" id="split-app" aria-label="המחשבון">
      <div class="split-row split-head">
        <h2>מי היה בטיול</h2>
        <label class="split-cur">מטבע
          <select id="split-cur">
            <option value="₪">₪ שקל</option>
            <option value="$">$ דולר</option>
            <option value="€">€ יורו</option>
            <option value="£">£ ליש"ט</option>
          </select>
        </label>
      </div>
      <div class="split-people" id="split-people"></div>
      <form class="split-add-person" id="split-add-person" autocomplete="off">
        <input id="split-person-name" maxlength="24" placeholder="שם (למשל: נועה)" aria-label="שם של מי שהיה בטיול">
        <button class="btn btn-ghost" type="submit">הוספה</button>
      </form>

      <h2>הוצאות</h2>
      <div id="split-expenses" class="split-expenses"></div>
      <button class="btn btn-ghost split-add-exp" id="split-add-exp" type="button">+ הוצאה</button>

      <h2>מי מעביר למי</h2>
      <div id="split-result" class="split-result" aria-live="polite"></div>

      <div class="split-share">
        <button class="btn btn-amber" id="split-wa" type="button">שליחה לקבוצה בוואטסאפ</button>
        <button class="btn btn-ghost" id="split-copy" type="button">העתקת קישור</button>
        <button class="btn btn-ghost split-reset" id="split-reset" type="button">חשבון חדש</button>
      </div>
      <p class="split-note">החשבון נשמר בקישור ובדפדפן שלכם בלבד. לא אצלנו.</p>
    </section>

    <div class="seo-cta glass">
      <div>
        <strong>הטיול הבא? מתכננים אותו ביחד</strong>
        <span>ב-TRIP MAKER המסלול, ההצבעות וההוצאות של כל החבורה יושבים בדף אחד, ומי חייב למי מתעדכן לבד.</span>
      </div>
      <a class="btn btn-amber" href="/plan" data-split-cta="plan">לתכנן טיול חדש</a>
    </div>

    <h2>איך המחשבון עובד</h2>
    <ol class="seo-steps">
      <li><strong>מוסיפים את החבורה.</strong> שם אחד לכל מי שהיה בטיול.</li>
      <li><strong>מזינים כל הוצאה.</strong> כמה, מי שילם, ובין מי היא מתחלקת. ברירת המחדל היא כולם.</li>
      <li><strong>מקבלים את ההעברות.</strong> המחשבון מקזז הכל ומראה מי מעביר למי, במספר ההעברות הקטן ביותר.</li>
      <li><strong>שולחים לקבוצה.</strong> הודעה אחת בוואטסאפ עם הסכומים וקישור לחשבון המלא.</li>
    </ol>

    <h2>למה דווקא מינימום העברות</h2>
    <p>בטיול של שש חברות, אם כל אחת מחזירה לכל אחת את החלק שלה, יוצאות עד 15 העברות בביט. המחשבון מקזז קודם: מי ששילמה הרבה וגם חייבת קצת מקבלת רק את ההפרש. ברוב החבורות זה נגמר בשלוש או ארבע העברות.</p>

    <h2>טיפים להתחשבנות בלי ריבים</h2>
    <ul class="seo-list">
      <li><strong>רושמים באותו ערב.</strong> קבלה שנשכחת בכיס זוכרים אחרת אחרי שבוע.</li>
      <li><strong>מטבע אחד לחשבון.</strong> מה ששולם ביורו ממירים לשקלים לפי השער של אותו יום, או משאירים את כל החשבון ביורו.</li>
      <li><strong>הוצאה של חלק מהחבורה מתחלקת רק ביניהם.</strong> מי שלא שתה לא משלם על הבר.</li>
      <li><strong>סוגרים לפני הטיסה הביתה.</strong> כשכולם עוד ביחד, קל לשאול "על מה זה היה".</li>
    </ul>
${FAQ.length ? `
    <section class="seo-faq">
      <h2>שאלות נפוצות</h2>
      ${FAQ.map(([q, a]) => `
      <details>
        <summary>${esc(q)}</summary>
        <p>${esc(a)}</p>
      </details>`).join('')}
    </section>` : ''}

    <h2>עוד לטיול עם חברים</h2>
    <ul class="seo-list">
      <li><a href="/friends"><strong>תכנון טיול חברים</strong></a>: מסלול משותף שכולם עורכים, והצבעות על אטרקציות.</li>
      <li><a href="/destinations"><strong>מדריכי יעדים</strong></a>: כמה ימים, מתי לנסוע ומסלול יום אחרי יום.</li>
      <li><a href="/itineraries"><strong>מסלולים של מטיילים</strong></a>: טיולים אמיתיים שאפשר לפתוח ולהעתיק.</li>
    </ul>
  </main>
  <script defer src="/js/split.js"></script>${seo.footer({ href: '/plan', label: 'לתכנן את הטיול הבא' })}`;
}

module.exports = { PATH, renderSplit, FAQ };
