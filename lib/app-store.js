// The iPhone app in the App Store, and what the site says about it from the day it is there.
//
// LIVE_SINCE is the one switch: the date the store page opened, '' until then. Approved is
// not open: after "Release" Apple may take a day, and a banner that leads nowhere is worse
// than none. So before filling it in, run the workflow app-store-live (tools/app-store-live.js),
// which asks Apple whether the page is there in Israel, and once the date is in also
// whether the live site says what it should.
//
// With a date in it:
//   - the Hebrew home page and the guides carry Apple's own banner (Safari on an iPhone draws
//     it, only where the app can be had, and remembers who closed it). Not /plan, /my or a
//     trip: somebody in the middle of a trip is not sent away from it, and a guest's trip is
//     kept in the browser, so the app would open without it. Not the English pages: the app
//     is in Hebrew.
//   - /trip-planning-app stops saying there is no store version, and links to it.
// No app-argument in the banner: version 1.0 opens links to files only, so it would be lost.
const LIVE_SINCE = process.env.APP_STORE_SINCE ?? '2026-12-29';
const APP_ID = '6851384193';
const URL = `https://apps.apple.com/il/app/id${APP_ID}`;

const banner = (html, file = '') => (LIVE_SINCE && (file === '' || file === 'index.html') && /<html lang="he"/.test(html)
  ? html.replace(/<meta name="viewport"[^>]*>/, (m) => `${m}\n  <meta name="apple-itunes-app" content="app-id=${APP_ID}">`)
  : html);

// what changes on /trip-planning-app (lib/seo.js APP_PAGE)
const PAGE = {
  updated: LIVE_SINCE,
  title: 'אפליקציה לתכנון טיול בעברית, בחינם | טריפ מייקר',
  description: 'אפליקציה לתכנון טיול בעברית, באייפון מה-App Store ובכל טלפון מהדפדפן: מסלול יום אחר יום עם מפה, הוצאות של כל החבורה, תזכורות ומסמכים. בחינם.',
  lead: 'מסלול, מפה, הוצאות ומסמכים במקום אחד. באייפון מה-App Store, ובכל טלפון גם מהדפדפן.',
  iphone: ['מורידים את טריפ מייקר מה-App Store, בחינם. צריך iOS 17 ומעלה.', 'פותחים ומתכננים, גם בלי חשבון.', 'כבר יש לכם טיולים באתר? נכנסים עם אותו חשבון, והם מופיעים גם באפליקציה.'],
  store: 'באייפון יש לטריפ מייקר אפליקציה ב-App Store: מסך "היום" עם התחנה הבאה, תזכורות מהטלפון עצמו, וכרטיסים שנכנסים לטיול ישר מהמייל. באנדרואיד ובמחשב פותחים את האתר. מי שנוסע איתכם לא צריך להתקין כלום: שולחים קישור לקבוצה, וכל אחד רואה את הטיול בדפדפן.',
  faq: {
    'צריך להוריד משהו מהחנות?': 'לא חייבים. באייפון יש אפליקציה ב-App Store, ובכל טלפון אפשר לפתוח את האתר ולהתחיל.',
    'איך מקבלים התראות באייפון?': 'באפליקציה מה-App Store מפעילים את התזכורות בלשונית "חשבון". מי שנשאר בדפדפן מוסיף את טריפ מייקר למסך הבית ומפעיל שם התראות.',
  },
};
const page = (a) => (LIVE_SINCE ? {
  ...a,
  ...Object.fromEntries(['updated', 'title', 'description', 'lead', 'store'].map((k) => [k, PAGE[k]])),
  install: a.install.map(([h, steps]) => (h === 'באייפון' ? [h, PAGE.iphone, URL] : [h, steps])),
  faq: a.faq.map(([q, t]) => [q, PAGE.faq[q] || t]),
} : a);

module.exports = { LIVE_SINCE, APP_ID, URL, banner, page };
