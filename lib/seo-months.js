// "לאן לטוס החודש": /where-to-fly and /where-to-fly/<month> (added 2026-12-11).
//
// Why: "לאן לטוס בינואר", "לאן לטוס בפברואר" and so on are among the travel searches
// Israelis make most, and the answer is a season, not a destination: where it is warm,
// where the snow is good, which city is at its best before the crowds. Each page answers
// that for one month with the destinations that are in season then, grouped by the kind
// of trip, and links to their guides. The hub puts the current month first, so the same
// address ("/where-to-fly") is always "this month" — the link a monthly post points to.
//
// Rules for this file:
//   · A destination goes on a month only if its own `season` line in lib/seo.js covers
//     that month. tools/months-check.js reads both and fails the build on a mismatch, so
//     a page can't send people somewhere in its rainy season.
//   · No prices and no opening hours: they go stale. Temperatures are multi-year averages
//     and flight hours carry the day they were checked (lib/month-facts.js).
//   · A month with `rows` in its groups has the full layout: the short answer on top, then
//     every place with its weather, its flight and one reason that is true in that month
//     only. The reason is written by hand per month, never copied to another one: twelve
//     pages that say the same thing are one page. A `cold` group is a city people go to in
//     its cold season on purpose; the page says how cold, and months-check lets it pass.
//   · Each month has one picture of צפי in a place in season (tools/site-art/draw.js),
//     no text in it; the Hebrew title stays in HTML.
//   · Literal requires only: this runs inside the Vercel function (tools/check.js).
const seo = require('./seo');

const { WEATHER, FLIGHT, CHECKED, hoursText, rainText } = require('./month-facts');

const { SITE, escapeHtml, head, footer, BY_SLUG, destCard, planHref } = seo;
const UPDATED = '2026-12-11';
const HUB_UPDATED = '2026-12-24';

const ORDER = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];

// in: the month as the sentence needs it ("בינואר"); holiday: a /holidays page for that month
const MONTHS = {
  january: {
    name: 'ינואר', in: 'בינואר', updated: '2026-12-23',
    card: 'שמש רחוקה, שלג קרוב',
    title: (y) => `לאן לטוס בינואר ${y}? איפה חם, איפה יש שלג וכמה שעות טיסה`,
    description: (t, f) => `דובאי: ${t('dubai')} מעלות ו-${f('dubai')} טיסה. תאילנד: ${t('thailand')} מעלות ויבש. שלג בבנסקו ובגאורגיה. 19 יעדים לינואר עם מזג האוויר, זמן הטיסה מישראל ולמי כל יעד מתאים.`,
    intro: 'בינואר בוחרים כיוון אחד: שמש, שלג או עיר. לים חם טסים רחוק, השלג קרוב, ובערים של אירופה קר אבל התורים קצרים.',
    top: [['חם וקרוב', 'dubai', 'warm'], ['ים חם', 'thailand', 'warm'], ['שלג', 'bansko', 'snow'], ['עיר נעימה', 'athens', 'city']],
    groups: [
      { id: 'warm', h: 'איפה חם בינואר', p: 'קרוב לישראל אין בינואר ים חם. דובאי וטנריף נעימות לשבת בחוץ, ולים של ממש טסים רחוק, לעונה היבשה של אסיה, מזרח אפריקה ומרכז אמריקה.', rows: [
        ['dubai', 'חמים ונעים לטייל ברגל ובמדבר. הים קריר, בסביבות 21 מעלות.'],
        ['tenerife', 'האי החמים של אירופה בחורף. הדרום שמשי, הצפון ירוק וגשום יותר.'],
        ['zanzibar', 'החלון היבש בין שתי עונות הגשם: חם, לח וחופים לבנים.'],
        ['thailand', 'העונה היבשה. בפוקט ובקראבי הים בשיא, ובקוסמוי עוד יורד גשם בתחילת החודש.'],
        ['sri-lanka', 'החופים של הדרום והמערב בעונה. את המזרח משאירים לקיץ.'],
        ['philippines', 'העונה היבשה בפלאוואן ובבורקאי, ונוח לקפוץ בין איים.'],
        ['mexico', 'קנקון והריביירה מאיה בלי הלחות הכבדה של הקיץ.'],
        ['costa-rica', 'בצד של האוקיינוס השקט כמעט לא יורד גשם. בצד הקריבי כן, כל השנה.'],
        ['argentina', 'קיץ בפטגוניה: ימים ארוכים ושבילי הטרקים פתוחים. זה גם השיא שלה, אז מזמינים מוקדם.'],
      ] },
      { id: 'snow', h: 'איפה יש שלג בינואר', p: 'ינואר הוא אמצע עונת הסקי. בתחילת החודש האתרים עוד מלאים מחופשת סוף השנה, ומהשבוע השני נרגע.', rows: [
        ['bansko', 'אתר הסקי הקל להגעה: נוחתים בסופיה ונוסעים כשעתיים וחצי. טוב לפעם ראשונה.'],
        ['georgia', 'הסקי הוא בגודאורי, כשעתיים וחצי נסיעה מטביליסי, ושם קר בהרבה מאשר בעיר.'],
        ['dolomites', 'אתרים גדולים שמחוברים זה לזה, והנוף הכי יפה לגלוש מולו.'],
        ['switzerland', 'רכבות עד לתוך עיירות הסקי, ויש מה לעשות גם למי שלא גולש.'],
        ['iceland', 'באים לזוהר הצפוני ולמערות הקרח. יש רק כמה שעות אור ביום.'],
      ] },
      { id: 'city', cold: true, h: 'אירופה בינואר: ערים', p: 'קר, ולכן פחות תיירים. ככל שיורדים דרומה נעים יותר ללכת ברגל. אורזים שכבות ומתכננים מקום סגור אחד לכל יום.', rows: [
        ['athens', 'האקרופוליס בלי החום ובלי התורים של הקיץ.'],
        ['barcelona', 'הרבה ימי שמש לגאודי ולשווקים. לחוף מגיעים רק כדי ללכת.'],
        ['rome', 'נעים בצהריים וקר בערב. הוותיקן הרבה פחות צפוף.'],
        ['vienna', 'עונת הנשפים והקונצרטים, ובתי קפה שנעים להיתקע בהם.'],
        ['budapest', 'טובלים במרחצאות החמים בחוץ כשהאוויר סביב האפס.'],
      ] },
    ],
    faq: [
      ['איפה חם בינואר וקרוב לישראל?', 'דובאי: כ-24 מעלות ביום, בערך 3 שעות טיסה. קפריסין קרובה יותר, אבל עם כ-17 מעלות ביום היא נעימה ולא חמה. לים חם טסים לזנזיבר, כ-6 שעות, או לתאילנד.'],
      ['לאן לטוס בינואר עם ילדים?', 'לשמש, דובאי: טיסה קצרה והרבה מה לעשות גם בפנים. לשלג, בנסקו: בית ספר לסקי לילדים ונסיעה אחת משדה התעופה. בינואר אין חופשה בבתי הספר בישראל, אז אלה ימים שמוציאים על חשבון הלימודים.'],
      ['מתי בינואר הכי כדאי לטוס?', 'מהשבוע השני. בימים הראשונים אירופה עוד בחופשת סוף השנה, ואתרי הסקי והטיסות מלאים. אחר כך יש יותר מקום, חוץ מהיעדים שבשיא העונה שלהם, כמו תאילנד ופטגוניה.'],
      ['ינואר טוב לתאילנד?', 'כן, זו העונה היבשה כמעט בכל המדינה. בצפון קריר בלילות, בפוקט ובקראבי הים רגוע, ורק במפרץ, בקוסמוי ובקופנגן, תחילת החודש עוד יכולה להיות גשומה.'],
    ],
  },
  february: {
    name: 'פברואר', in: 'בפברואר', updated: '2026-12-23',
    card: 'שיא הסקי, והמזרח בעונה',
    title: (y) => `לאן לטוס בפברואר ${y}? שיא הסקי, איפה חם וקרנבל בוונציה`,
    description: (t, f) => `פברואר הוא שיא הסקי והחודש היבש של המזרח. וייטנאם ${t('vietnam')} מעלות, דובאי ${t('dubai')} מעלות ו-${f('dubai')} טיסה. מזג אוויר, זמני טיסה מישראל ולמי כל יעד מתאים.`,
    intro: 'פברואר חזק בשני קצוות: הכי הרבה שלג באתרי הסקי, והכי מעט גשם בתאילנד, בקמבודיה ובלאוס. בין לבין, ונציה מתחפשת.',
    top: [['שלג', 'dolomites', 'snow'], ['ים חם', 'thailand', 'east'], ['חם וקרוב', 'dubai', 'near'], ['קרנבל', 'venice', 'near']],
    groups: [
      { id: 'snow', h: 'סקי בפברואר', p: 'בדרך כלל השלג בשיא, והימים כבר ארוכים יותר מאשר בינואר. החיסרון: בתי הספר באירופה יוצאים לחופשת חורף בפברואר, כל אזור בשבוע אחר, ואז האתרים באלפים מלאים.', rows: [
        ['georgia', 'גודאורי רחוקה מחופשות החורף שממלאות את האלפים בפברואר.'],
        ['bansko', 'שבוע סקי שלם מבסיס אחד. בסופי שבוע מגיעים גם המקומיים, אז גולשים באמצע השבוע.'],
        ['dolomites', 'שמש על הפסגות ומסלולים ארוכים. בודקים לפני שמזמינים מתי חופשת הקרנבל באיטליה.'],
        ['switzerland', 'הגובה שומר על שלג טוב גם בשבוע חם. את צרמט וסנט מוריץ סוגרים חודשים מראש.'],
      ] },
      { id: 'east', h: 'המזרח בלי גשם', p: 'מהחודשים היבשים בשנה בדרום-מזרח אסיה, ולכן הזמן הטוב לחבר שתיים או שלוש מדינות לטיול אחד.', rows: [
        ['vietnam', 'הדרום חם ויבש. בהאנוי ובמפרץ האלונג קריר ואפור, אז אורזים גם מעיל.'],
        ['cambodia', 'אנגקור ביובש מלא. יוצאים בזריחה, כי בצהריים כבר חם מאוד.'],
        ['laos', 'ימים חמים, ערבים קרירים ונהר רגוע לשייט ללואנג פרבאנג.'],
        ['thailand', 'גם קוסמוי וקופנגן כבר התייבשו, אז כל האיים פתוחים בפניכם.'],
        ['sri-lanka', 'רכבת בין מטעי התה, ואחריה חוף במיריסה או באונוואטונה.'],
        ['philippines', 'אחד החודשים הבהירים בפלאוואן, לפני החום של אפריל.'],
      ] },
      { id: 'latin', h: 'אמריקה הלטינית', p: 'יבש במרכז אמריקה ובקולומביה, סוף הקיץ בפטגוניה, ובבוליביה דווקא הגשם הוא הסיבה לבוא.', rows: [
        ['bolivia', 'שכבת מים דקה על מישור המלח הופכת אותו למראה. חלק מהדרכים נסגרות אחרי גשם חזק.'],
        ['colombia', 'קרטחנה והחוף הקריבי בחודש היבש ביותר שלהם.'],
        ['guatemala', 'ימים בהירים להרי הגעש ולאגם אטיטלן, וקר בלילה בגובה.'],
        ['chile', 'עדיין קיץ בטורס דל פיינה. את הלינה בפארק מזמינים הרבה מראש.'],
        ['mexico', 'עונת הלווייתנים בבאחה קליפורניה, וחופים יבשים ביוקטן.'],
      ] },
      { id: 'near', cold: true, h: 'קרוב: שמש, קרנבל וערים', p: 'לסופ"ש או לשבוע קצר. חם באמת יש רק בדובאי ובטנריף, ובשאר לובשים מעיל ונהנים מהעיר.', rows: [
        ['dubai', 'עוד נעים בחוץ כל היום, לפני שמתחיל החום של אפריל.'],
        ['tenerife', 'שמש לחוף בדרום, ולפעמים שלג על הטיידה מעליו.'],
        ['venice', 'הקרנבל: מסכות ותלבושות בכל כיכר. מזמינים לינה מוקדם, או ישנים במסטרה.'],
        ['cyprus', 'הגבעות ירוקות, שקדיות בפריחה, ומזג אוויר לטיול ברגל. לים עוד קר.'],
        ['rome', 'העיר ברגל, בלי התור הארוך לקולוסיאום.'],
      ] },
    ],
    faq: [
      ['מתי הקרנבל בוונציה ב-2027?', 'מ-23 בינואר עד 9 בפברואר 2027, והסוף הוא החלק הגדול. הקרנבל בניס מתחיל כשוונציה מסיימת, מ-9 עד 28 בפברואר. את התוכנייה בודקים באתר של כל קרנבל לפני שמזמינים.', 2027],
      ['מתי ראש השנה הסיני ב-2027?', 'בשבת, 6 בפברואר 2027, וזה גם הטט בווייטנאם. בימים שסביבו שם הרבה עסקים סגורים והרכבות והטיסות הפנימיות מלאות, אז מזמינים אותן מראש או מגיעים אחרי.', 2027],
      ['לאן לטוס בפברואר עם ילדים?', 'לשלג, בנסקו או גודאורי: טיסה קצרה ובית ספר לסקי. לשמש, דובאי. בפברואר אין חופשה בבתי הספר בישראל, אבל באירופה כן, אז באלפים בודקים קודם אילו שבועות עמוסים.'],
      ['איפה הכי חם בפברואר?', 'מהיעדים שבעונה: קמבודיה, וייטנאם הדרומית ותאילנד, עם 33 עד 34 מעלות ביום וכמעט בלי גשם. הכי קרוב: דובאי, עם כ-26 מעלות.'],
    ],
  },
  march: {
    name: 'מרץ', in: 'במרץ',
    card: 'סאקורה, ואביב ראשון בליסבון',
    intro: 'מרץ הוא חודש מעבר: באירופה האביב רק מתחיל, ובאסיה זה אחד החודשים הכי טובים בשנה. בסוף מרץ פורחת הסאקורה ביפן, בנפאל נפתחת עונת הטרקים של האביב, ובוייטנאם עוד יבש ונעים.',
    groups: [
      { h: 'אביב באסיה', p: 'הסאקורה ביפן (סוף מרץ ותחילת אפריל, ומזמינים מוקדם), טרקים בנפאל, וייטנאם לפני החום.', dests: ['japan', 'nepal', 'vietnam'] },
      { h: 'חם ורחוק', p: 'הסוף של העונה היבשה במזרח ובמרכז אמריקה, כשרוב המטיילים כבר חזרו.', dests: ['thailand', 'philippines', 'sri-lanka', 'mexico', 'costa-rica', 'cambodia'] },
      { h: 'קרוב ונעים', p: 'ליסבון נכנסת לעונה, טנריף נעימה, ודובאי בחודש האחרון שלה לפני החום.', dests: ['lisbon', 'tenerife', 'dubai'] },
    ],
    faq: [
      ['לאן לטוס במרץ?', 'ליפן בסוף החודש לסאקורה, לנפאל ולוייטנאם, או קרוב יותר לליסבון, טנריף ודובאי.'],
      ['מתי הסאקורה ביפן?', 'בטוקיו ובקיוטו בדרך כלל בסוף מרץ ובתחילת אפריל, והתאריך זז כל שנה לפי מזג האוויר. מזמינים מוקדם, כי זה השבוע הכי מבוקש בשנה שם.'],
      ['מרץ טוב לאירופה?', 'לערים בדרום, כמו ליסבון, כן. בצפון ובמרכז אירופה עוד קריר וגשום, והאביב מתחיל באמת באפריל.'],
    ],
  },
  april: {
    name: 'אפריל', in: 'באפריל', holiday: 'pesach', updated: '2026-12-23',
    card: 'האביב של אירופה, והצבעונים',
    title: (y) => `לאן לטוס באפריל ${y}? אביב באירופה, צבעונים ופסח`,
    description: (t, f) => `רומא ${t('rome')} מעלות, אתונה ${t('athens')} מעלות ורק ${f('athens')} טיסה, וצבעונים ליד אמסטרדם. 14 יעדים לאפריל ולפסח, עם מזג אוויר, גשם, זמני טיסה מישראל ולמי הם מתאימים.`,
    intro: 'באפריל אירופה נפתחת: 16 עד 20 מעלות ברוב הערים, ימים ארוכים ופחות עומס מבקיץ. הים עוד קר כמעט בכל מקום קרוב, אז זה חודש של ערים, פריחה וטיולים ברגל.',
    top: [['עיר באביב', 'rome', 'city'], ['צבעונים', 'amsterdam', 'city'], ['קרוב', 'cyprus', 'near'], ['סאקורה', 'japan', 'far']],
    groups: [
      { id: 'city', h: 'ערים באביב', p: 'הדרום חמים והצפון עוד הפכפך: ברומא מסתובבים בחולצה, ובאמסטרדם לוקחים מעיל דק ומטרייה.', rows: [
        ['rome', 'שולחנות בחוץ מהבוקר עד הערב, ופארק וילה בורגזה בפריחה.'],
        ['florence', 'טוסקנה ירוקה, ואפשר לצאת ליום בגבעות של קיאנטי.'],
        ['madrid', 'שמשי ויבש יחסית, והרטירו מלא במקומיים.'],
        ['paris', 'הדובדבנים פורחים ליד האייפל ובפארק דה סו. בערב עוד קריר.'],
        ['amsterdam', 'שיא הצבעונים בדרך כלל באמצע אפריל, בשדות ובגני קויקנהוף.'],
        ['prague', 'עצי הפרי של גבעת פטרין פורחים מעל העיר, לפני התיירות של הקיץ.'],
      ] },
      { id: 'near', h: 'קרוב, גם עם ילדים', p: 'טיסה קצרה ומקום לרוץ בחוץ. לים נכנסים האמיצים, ולבריכה מחוממת כולם.', rows: [
        ['cyprus', 'שדות פרחים, חופים ריקים, ושעה בטיסה. הכי פשוט עם קטנים.'],
        ['athens', 'האקרופוליס לפני החום, ויום אחד ליד הים בגליפאדה.'],
        ['malta', 'ולטה, מדינה העתיקה ויום בגוזו, בלי השמש החזקה של הקיץ.'],
        ['budapest', 'גן החיות, האי מרגיט והמרחצאות, הכול במרחק נסיעה קצרה.'],
      ] },
      { id: 'far', h: 'רחוק', p: 'אם כבר טסים לשבועיים, אלה המקומות שאפריל הוא חודש טוב בהם.', rows: [
        ['japan', 'סוף הסאקורה בקיוטו בתחילת החודש, והפריחה ממשיכה צפונה עד הוקאידו.'],
        ['nepal', 'עונת הטרקים של האביב: חם בעמקים, רודודנדרונים בדרך, וקצת אובך על הנוף.'],
        ['bali', 'הגשמים נרגעים, הכול ירוק, והעומס של יולי עוד רחוק.'],
        ['vietnam', 'המרכז, הוי אן ודא נאנג, במיטבו. בדרום כבר חם מאוד.'],
      ] },
    ],
    faq: [
      ['לאן לטוס בפסח 2027?', 'ליל הסדר ב-21 באפריל 2027 וחול המועד מ-23 עד 27. עם ילדים: קפריסין, אתונה או מלטה. לעיר: רומא או מדריד. יש לנו עמוד שלם על פסח, עם חופשת בתי הספר, ימי החופש ומסלול מוכן.', 2027],
      ['מתי רואים צבעונים בהולנד?', 'בדרך כלל מסוף מרץ עד סוף אפריל, והשיא סביב אמצע אפריל, לפי מזג האוויר. את מצב הפריחה בודקים באתר של קויקנהוף לפני שיוצאים.'],
      ['מתי קויקנהוף פתוח ב-2027?', 'מ-18 במרץ עד 9 במאי 2027, לפי אתר הגנים. מגיעים לפני 10:30 או אחרי 16:00 כדי לתפוס פחות אנשים.', 2027],
      ['אפשר לשחות באפריל?', 'קרוב לישראל עוד לא ממש. בקפריסין, ביוון ובמלטה נעים על החוף, אבל המים קרים. לים חם באפריל טסים לבאלי.'],
      ['יש עוד סאקורה ביפן באפריל 2027?', 'לפי התחזית מאמצע דצמבר, השיא בקיוטו סביב 1 באפריל ובטוקיו ב-27 במרץ, כלומר מוקדם מהרגיל. בסאפורו שבהוקאידו השיא צפוי סביב 23 באפריל. התחזית מתעדכנת עד הפריחה.', 2027],
    ],
  },
  may: {
    name: 'מאי', in: 'במאי', holiday: 'long-weekends', updated: '2026-12-23',
    card: 'הים נפתח, לפני הקיץ',
    title: (y) => `לאן לטוס במאי ${y}? איים לפני העומס, ערים ומזג אוויר`,
    description: (t, f) => `כרתים ${t('crete')} מעלות וכמעט בלי גשם, סנטוריני ${f('santorini')} טיסה, ברצלונה ${t('barcelona')} מעלות. 15 יעדים למאי, לפני העומס והחום של הקיץ, עם זמני טיסה מישראל.`,
    intro: 'מאי הוא חודש האיזון של אירופה: 20 עד 25 מעלות, האיים כבר פתוחים, והמשפחות עוד לא הגיעו. הים עצמו רענן, ומתחמם ממש רק ביוני.',
    top: [['אי', 'crete', 'islands'], ['לזוג', 'santorini', 'islands'], ['עיר', 'barcelona', 'city'], ['טרק', 'peru', 'far']],
    groups: [
      { id: 'islands', h: 'איים וחופים, לפני העומס', p: 'המלונות והמעבורות עובדים, והחופים פנויים. מי שרגיש לקור טובל בסוף החודש ולא בתחילתו.', rows: [
        ['crete', 'ערוץ שומריה נפתח בדרך כלל בתחילת החודש, ובצהריים חם מספיק לחוף.'],
        ['santorini', 'השקיעה באיה בלי להידחק, והליכה מפירה לאיה בלי לסבול מהשמש.'],
        ['corfu', 'אחד האיים הירוקים ביוון, ועכשיו הוא גם פורח.'],
        ['croatia', 'חומות דוברובניק לפני החום של יולי. המים בסביבות 19 מעלות.'],
        ['montenegro', 'מפרץ קוטור ירוק, ובהרי דורמיטור עוד נשארו כתמי שלג.'],
        ['amalfi-coast', 'עונת הלימונים, ושביל האלים לפני החום.'],
      ] },
      { id: 'city', h: 'ערים', p: 'גם הצפון סוף סוף נעים: פארקים, נהרות ושקיעה אחרי שמונה בערב.', rows: [
        ['barcelona', 'חוף וגאודי באותו יום, בלי הצפיפות של יולי.'],
        ['porto', 'טעימות יין לאורך הדואורו. ליד האוקיינוס יש רוח, אז לוקחים שכבה.'],
        ['london', 'תצוגת הפרחים בצ׳לסי, ופארקים שמלאים אחרי העבודה.'],
        ['berlin', 'גני הבירה נפתחים והאגמים מסביב לעיר מתעוררים.'],
        ['vienna', 'גני שנברון בפריחה, ובתי הקפה חוזרים למדרכה.'],
        ['krakow', 'העיר העתיקה בחוץ, ויום בהרי הטטרה, שם עוד יכול להיות שלג.'],
      ] },
      { id: 'far', h: 'רחוק', p: 'תחילת העונה היבשה בהרי האנדים ובאינדונזיה.', rows: [
        ['peru', 'מאצ׳ו פיצ׳ו ירוק אחרי הגשמים ולפני השיא של יוני עד אוגוסט. קר בלילה.'],
        ['bolivia', 'מישור המלח מתייבש לרצפה הלבנה המפורסמת. בלילה מתחת לאפס.'],
        ['bali', 'יבש, לא לח מדי, והגלים בצד המערבי מצוינים.'],
      ] },
    ],
    faq: [
      ['לאן לטוס ביום העצמאות 2027?', 'יום העצמאות ברביעי, 12 במאי 2027, אז עם יום חופש אחד בחמישי מקבלים ארבעה ימים: אתונה, כרתים או סנטוריני בטיסה של כשעתיים. התאריכים והמסלול בעמוד של הסופ"שים הארוכים.', 2027],
      ['הים ביוון כבר חם במאי?', 'רענן. בתחילת החודש רוב האנשים נכנסים ויוצאים, ובסופו כבר שוחים בכיף, קודם כול בכרתים. למים חמים באמת מחכים לסוף יוני.'],
      ['מאי עדיף על יוני?', 'לטיול ברגל, לערים ולמי שלא אוהב חום, כן. למי שבא בעיקר לשחות, יוני עדיף: המים חמים יותר והחופש הגדול עוד לא התחיל.'],
      ['לאן לטוס במאי כשרוצים שקט?', 'קורפו, מונטנגרו ופורטו: פחות מטיילים מאשר בסנטוריני ובברצלונה, ומזג אוויר דומה.'],
    ],
  },
  june: {
    name: 'יוני', in: 'ביוני', holiday: 'long-weekends', updated: '2026-12-24',
    card: 'ים, הרים וימים ארוכים',
    title: (y) => `לאן לטוס ביוני ${y}? איים, הרים וערים לפני החופש הגדול`,
    description: (t, f) => `רודוס ${t('rhodes')} מעלות ו${f('rhodes')} טיסה, פריז ${t('paris')} מעלות, שווייץ ${t('switzerland')} מעלות. 16 יעדים ליוני, לפני העומס של החופש הגדול, עם מזג אוויר וזמני טיסה מישראל.`,
    intro: 'ביוני הכול כבר פתוח והמשפחות עוד בבית: ים שנעים לשחות בו, ערים עם אור עד תשע בערב, והרים שהשלג יורד מהם. מאמצע החודש התיכוניסטים בחופש, אז המחצית הראשונה שקטה יותר.',
    top: [['אי קרוב', 'rhodes', 'islands'], ['הרים', 'switzerland', 'nature'], ['עיר', 'paris', 'city'], ['רחוק', 'bali', 'far']],
    groups: [
      { id: 'islands', h: 'איים וחופים', p: 'קיץ מלא ביום וערבים נעימים. בדרום יוון המים כבר חמימים, ובאדריאטי הם מתחממים לקראת סוף החודש.', rows: [
        ['rhodes', 'עיר עתיקה מוקפת חומה, חופים בשני הצדדים, ואחת הטיסות הקצרות לאי.'],
        ['mykonos', 'המסיבות כבר התחילו, והרוח החזקה של יולי ואוגוסט עוד לא.'],
        ['santorini', 'השמש שוקעת סביב שמונה וחצי, אז יש יום שלם לחופים לפני איה.'],
        ['albania', 'קסמיל והימארה לפני אוגוסט, החודש שבו כל אלבניה יורדת לים.'],
        ['croatia', 'שייט בין האיים ליד דוברובניק, כשהמים כבר מזמינים.'],
        ['montenegro', 'בוקר בים בבודווה, ואחר הצהריים קריר יותר בהרי לובצ׳ן.'],
      ] },
      { id: 'nature', h: 'הרים וטבע', p: 'השבילים נפתחים מלמטה למעלה. במחצית השנייה של החודש כבר אפשר לעלות גבוה.', rows: [
        ['iceland', 'כמעט לא מחשיך בכלל. הדרכים בפנים הארץ נפתחות בהדרגה, לפי השלג.'],
        ['georgia', 'קזבגי וסוונטי ירוקים ופורחים. בטביליסי כבר חם, בהרים נעים.'],
        ['switzerland', 'המפלים בשיא ורכבות ההרים עובדות. על השבילים הגבוהים עוד יכול להיות שלג.'],
        ['dolomites', 'פריחה באחו של אלפה די סיוזי. רוב הרכבלים נפתחים סביב אמצע החודש.'],
      ] },
      { id: 'city', h: 'ערים', p: 'הימים הארוכים בשנה, ועדיין לא החום של יולי.', rows: [
        ['paris', 'ערבים ארוכים לאורך הסן, וב-21 ביוני חג המוזיקה ממלא את הרחובות.'],
        ['london', 'אור עד אחרי תשע בערב, אז מספיקים מוזיאון, פארק ופאב באותו יום.'],
        ['budapest', 'מרחצאות בחוץ, ברים בחצרות, ושיט על הדנובה כשמתקרר.'],
      ] },
      { id: 'far', h: 'רחוק', p: 'העונה היבשה מדרום לקו המשווה, לפני שיא התיירות.', rows: [
        ['bali', 'יבש ופחות לח, ועוד לפני המטיילים של יולי ואוגוסט.'],
        ['peru', 'אינטי ריימי, חג השמש של קוסקו, ב-24 ביוני. קר מאוד בלילה.'],
        ['zanzibar', 'הגשמים הכבדים של האביב נגמרו. טוב לחבר עם ספארי בטנזניה.'],
      ] },
    ],
    faq: [
      ['מתי מתחיל החופש הגדול ב-2027?', 'החטיבות והתיכונים יוצאים ב-21 ביוני, והגנים והיסודי ב-1 ביולי. מי שלא תלוי בבית ספר טס לפני 21 ביוני.', 2027],
      ['לאן לטוס בשבועות 2027?', 'שבועות ביום שישי, 11 ביוני 2027, אז מערב החג בחמישי ועד מוצאי שבת זה סופ"ש ארוך: רודוס, סנטוריני או בודפשט. התאריכים והמסלול בעמוד של הסופ"שים הארוכים.', 2027],
      ['איפה הים כבר חם ביוני?', 'ברודוס, בכרתים ובקפריסין שוחים בכיף כל החודש. בקרואטיה ובמונטנגרו עדיף המחצית השנייה.'],
      ['מתי נפתחים הטרקים בדולומיטים?', 'רוב הרכבלים והבקתות נפתחים בין אמצע יוני לסוף החודש, ועד אז חלק מהשבילים הגבוהים עוד מושלגים.'],
      ['יוני טוב לאיסלנד?', 'כן, זו תחילת העונה: ימים כמעט בלי חושך וכביש טבעת פתוח. את הזוהר הצפוני לא רואים בקיץ, כי לא חשוך מספיק.'],
    ],
  },
  july: {
    name: 'יולי', in: 'ביולי', holiday: 'summer', updated: '2026-12-24',
    card: 'לברוח מהחום להרים',
    title: (y) => `לאן לטוס ביולי ${y}? איפה לא חם, ים והרים עם ילדים`,
    description: (t, f) => `איפה נעים ביולי: שווייץ ${t('switzerland')} מעלות, אמסטרדם ${t('amsterdam')}, איסלנד ${t('iceland')}. ולים: רודוס, ${f('rhodes')} טיסה. 17 יעדים עם מזג אוויר, גשם וזמני טיסה מישראל.`,
    intro: 'ביולי כל הארץ בחופש, ובים התיכון 30 מעלות ומעלה. מי שבורח מהחום עולה להרים או צפונה, ומי שרוצה ים בוחר אי עם רוח ומזמין מוקדם.',
    top: [['הרים', 'switzerland', 'mountains'], ['ים קרוב', 'rhodes', 'sea'], ['עיר נעימה', 'amsterdam', 'city'], ['רחוק', 'bali', 'far']],
    groups: [
      { id: 'mountains', h: 'הרים ואגמים, בלי החום', p: 'קיץ ירוק, 15 עד 23 מעלות בגובה, עם מסלולים קצרים שגם ילדים הולכים בהם. לוקחים מעיל גשם דק.', rows: [
        ['switzerland', 'שוחים באגם בבוקר ועולים ברכבת הר אחר הצהריים.'],
        ['dolomites', 'כל הבקתות פתוחות. יוצאים מוקדם, כי סופות הרעמים מגיעות אחר הצהריים.'],
        ['georgia', 'עולים לקזבגי ולסוונטי, שם נעים. בטביליסי עצמה חם, אז לא נשארים הרבה.'],
        ['black-forest', 'אגם טיטיזה, מגלשות הרים ופארקים לילדים. גשם קצר הוא חלק מהיום.'],
        ['iceland', 'הפאפינים על הצוקים עד אמצע אוגוסט, וגם פנים הארץ פתוח.'],
      ] },
      { id: 'sea', h: 'ים', p: 'חם, ולכן מתכננים חוף בבוקר ובערב, וצל או בריכה בצהריים. זה שיא העונה.', rows: [
        ['rhodes', 'חוף רדוד לילדים בפליראקי, ורוח לגולשים בפרסוניסי.'],
        ['crete', 'אי גדול מספיק כדי להתרחק מהעומס, עם רוח שמקלה על החום.'],
        ['corfu', 'מפרצונים ירוקים בפליאוקסטריצה, והמים שם קרירים גם ביולי.'],
        ['montenegro', 'ים בבודווה, ולילה או שניים בז׳בליאק שבהרים כדי להתקרר.'],
        ['batumi', 'ים, גן בוטני וגאורגיה הירוקה מסביב. לח, ולפעמים יורד גשם חזק וקצר.'],
      ] },
      { id: 'city', h: 'ערים שנעים ללכת בהן', p: 'בדרום אירופה הצהריים כבדים. בצפון מסתובבים כל היום.', rows: [
        ['amsterdam', 'סירה בתעלות ויום בחוף זנדפורט, במרחק נסיעה קצרה ברכבת.'],
        ['london', 'מוזיאונים בצהריים, תיאטרון פתוח בפארק בערב. לוקחים ז׳קט.'],
        ['berlin', 'הברלינאים שוחים באגמים, בוואנזה ובשלכטנזה, ואפשר להצטרף.'],
      ] },
      { id: 'far', h: 'רחוק', p: 'חורף יבש ונוח מדרום לקו המשווה, ובהרי האנדים.', rows: [
        ['bali', 'אמצע העונה היבשה וגם העומס הגדול. באובוד ובמונדוק רגוע יותר.'],
        ['zanzibar', 'הימים הכי נעימים באי, ובאותו זמן הנדידה הגדולה בצפון הסרנגטי.'],
        ['peru', 'השיא של מאצ׳ו פיצ׳ו. כרטיסים ורכבת סוגרים חודשים מראש.'],
        ['ecuador', 'העונה היבשה בהרים, קוטופקסי וקילוטואה, וגלפגוס קריר ומלא חיים.'],
      ] },
    ],
    faq: [
      ['מתי החופש הגדול ב-2027?', 'הגנים והיסודי מ-1 ביולי, החטיבות והתיכונים כבר מ-21 ביוני, וחוזרים ב-1 בספטמבר. יש לנו עמוד שלם על החופש הגדול עם ילדים.', 2027],
      ['לאן לטוס ביולי כשלא רוצים חום?', 'להרים, שווייץ, הדולומיטים והיער השחור, או צפונה לאיסלנד, ללונדון ולאמסטרדם. בכולם פחות מ-25 מעלות ביום ממוצע.'],
      ['לאן לטוס ביולי עם ילדים?', 'לטבע: היער השחור, שווייץ או הרי גאורגיה. לים: רודוס וכרתים, בטיסה של עד שעתיים, עם חוף רדוד ומלונות עם בריכה.'],
      ['יולי טוב לבאלי?', 'כן, יבש ופחות לח מבחורף. זה גם אחד החודשים העמוסים שם, אז מזמינים מקום לישון מוקדם.'],
      ['איפה יש פחות עומס ביולי?', 'רחוק מהאיים המפורסמים: היער השחור, מונטנגרו בהרים וגאורגיה. בסנטוריני, בדוברובניק ובברצלונה זה שיא השיא.'],
    ],
  },
  august: {
    name: 'אוגוסט', in: 'באוגוסט', holiday: 'summer',
    card: 'צפון אירופה, הרים ושמש רחוקה',
    intro: 'אוגוסט הוא החודש הכי עמוס והכי חם של הקיץ. הטריק הוא לטוס צפונה: לונדון, אמסטרדם, ברלין וקרקוב נעימות עכשיו, וההרים בשיא. מי שטס רחוק, וייטנאם מתחילה עונה טובה, ובזנזיבר ובבאלי עדיין יבש.',
    groups: [
      { h: 'ערים בצפון', p: 'הקיץ שם נעים ללכת ברגל, עם ימים ארוכים וערבים בחוץ.', dests: ['london', 'amsterdam', 'berlin', 'krakow', 'munich', 'warsaw'] },
      { h: 'הרים', p: 'החודש הכי בטוח לשבילים הגבוהים, כשכל הרכבלים פתוחים.', dests: ['switzerland', 'dolomites', 'georgia', 'iceland', 'black-forest'] },
      { h: 'רחוק', p: 'העונה היבשה בבאלי ובזנזיבר, והעונה הטובה של מרכז וייטנאם.', dests: ['bali', 'zanzibar', 'vietnam', 'peru'] },
    ],
    faq: [
      ['לאן לטוס באוגוסט?', 'צפונה: לונדון, אמסטרדם, ברלין וקרקוב. או להרים: שווייץ, הדולומיטים, גאורגיה ואיסלנד.'],
      ['לאן לטוס באוגוסט עם ילדים?', 'להרים ולאגמים, או לעיר בצפון אירופה עם פארקים. יש לנו עמוד שלם על החופש הגדול עם ילדים, עם מסלול מוכן.'],
      ['אוגוסט טוב לאיי יוון?', 'אפשר, אבל זה השיא: הכי חם, הכי צפוף והכי יקר. מי שגמיש בתאריכים, ספטמבר נעים יותר באותם איים.'],
    ],
  },
  september: {
    name: 'ספטמבר', in: 'בספטמבר',
    card: 'האביב השני של אירופה',
    intro: 'ספטמבר הוא החודש שאנשים שמכירים את אירופה מחכים לו: הים עוד חם מכל הקיץ, החופש הגדול נגמר והעומס ירד. האיים, החופים והערים של הדרום נעימים שוב, וגם ההרים עוד פתוחים.',
    groups: [
      { h: 'איים וחופים', p: 'הים הכי חם של השנה, ובלי הצפיפות של אוגוסט.', dests: ['santorini', 'mykonos', 'croatia', 'albania', 'amalfi-coast', 'sicily'] },
      { h: 'ערים', p: 'סוף החום: שוב נעים ללכת ברגל כל היום.', dests: ['rome', 'barcelona', 'lisbon', 'porto', 'paris', 'madrid'] },
      { h: 'רחוק', p: 'הסוף של העונה היבשה בבאלי ובפרו, ומרכז וייטנאם בעונה.', dests: ['bali', 'vietnam', 'peru', 'zanzibar'] },
    ],
    faq: [
      ['לאן לטוס בספטמבר?', 'לאיי יוון, קרואטיה, אלבניה, חוף אמלפי וסיציליה, או לערים: רומא, ברצלונה, ליסבון ופריז.'],
      ['הים עוד חם בספטמבר?', 'כן, בספטמבר הים באגן הים התיכון חם יותר מאשר ביוני, כי הוא התחמם כל הקיץ.'],
      ['ספטמבר טוב לטיול עם ילדים?', 'שנת הלימודים מתחילה, אז רוב המשפחות טסות בחגי תשרי. יש לנו עמוד על סוכות וחגי תשרי עם ילדים.'],
    ],
  },
  october: {
    name: 'אוקטובר', in: 'באוקטובר', holiday: 'tishrei',
    card: 'חגי תשרי, איים והימלאיה',
    intro: 'אוקטובר הוא חודש החגים, ובחו"ל הוא עדיין חודש טוב לים: כרתים, רודוס, קפריסין ומלטה עוד חמים. הערים של אירופה נעימות, ורחוק יותר נפתחת העונה הכי טובה בנפאל, ובהודו ויפן מתחילה עונת הסתיו.',
    groups: [
      { h: 'ים בסוף העונה', p: 'עוד חם לשחות, והצפיפות של הקיץ כבר מאחור. טוב במיוחד עם ילדים בחול המועד.', dests: ['crete', 'rhodes', 'cyprus', 'malta', 'tenerife', 'sicily'] },
      { h: 'ערים בסתיו', p: 'אחד החודשים הכי טובים ללכת ברגל באירופה.', dests: ['rome', 'barcelona', 'athens', 'prague', 'budapest', 'florence'] },
      { h: 'רחוק', p: 'נפאל בשיא העונה, ותחילת העונה בהודו וביפן.', dests: ['nepal', 'japan', 'india', 'vietnam'] },
    ],
    faq: [
      ['לאן לטוס באוקטובר?', 'לאיים שעוד חמים: כרתים, רודוס, קפריסין ומלטה. לערים: רומא, ברצלונה, פראג ובודפשט. ורחוק: נפאל, יפן והודו.'],
      ['לאן לטוס בסוכות עם ילדים?', 'יש לנו עמוד שלם על חגי תשרי, עם התאריכים, כמה ימי חופש צריך ומסלול מוכן לכרתים עם ילדים.'],
      ['אוקטובר טוב לטרק בנפאל?', 'כן, אוקטובר ונובמבר הם העונה הכי טובה לטרקים בנפאל: אחרי המונסון, עם שמיים בהירים ונוף פתוח להרים.'],
    ],
  },
  november: {
    name: 'נובמבר', in: 'בנובמבר',
    card: 'שלכת ביפן, והמזרח נפתח',
    intro: 'בנובמבר אירופה כבר נכנסת לחורף, וזה הזמן לכיוונים אחרים. ביפן פורחת השלכת, בתאילנד ובמזרח מתחילה העונה היבשה, ודובאי חוזרת להיות נעימה. מי שרוצה עיר, ניו יורק בסתיו היא אחת היפות שיש.',
    groups: [
      { h: 'סתיו', p: 'שלכת ביפן (בקיוטו בדרך כלל בסוף החודש), וניו יורק בסוף הסתיו.', dests: ['japan', 'new-york', 'nepal'] },
      { h: 'המזרח נפתח', p: 'תחילת העונה היבשה, לפני השיא של דצמבר.', dests: ['thailand', 'india', 'laos', 'cambodia', 'mexico', 'guatemala'] },
      { h: 'שמש קרובה', p: 'דובאי בתחילת העונה, קפריסין בסופה, וטנריף כל השנה.', dests: ['dubai', 'cyprus', 'tenerife'] },
    ],
    faq: [
      ['לאן לטוס בנובמבר?', 'ליפן לשלכת, לניו יורק, לתאילנד ולהודו בתחילת העונה היבשה, או לשמש קרובה בדובאי ובקפריסין.'],
      ['מתי השלכת ביפן?', 'בקיוטו ובטוקיו בדרך כלל מאמצע נובמבר ועד תחילת דצמבר, ובצפון ובהרים מוקדם יותר.'],
      ['נובמבר טוב לתאילנד?', 'כן, נובמבר הוא תחילת העונה היבשה ברוב תאילנד, לפני השיא והמחירים של דצמבר וינואר.'],
    ],
  },
  december: {
    name: 'דצמבר', in: 'בדצמבר', holiday: 'hanukkah',
    card: 'שווקי חג המולד, שלג ושמש רחוקה',
    intro: 'דצמבר הוא חנוכה, ובאירופה הוא חודש שווקי חג המולד: ערים מוארות, יין חם ולפעמים שלג. מי שמעדיף שמש, דובאי ותאילנד בשיא העונה, ובסוף החודש נפתחת עונת הסקי.',
    groups: [
      { h: 'שווקי חג המולד', p: 'ערים מוארות וקרות. מתאים לסופ"ש ארוך, ובחנוכה גם עם ילדים.', dests: ['vienna', 'prague', 'munich', 'krakow', 'london', 'new-york'] },
      { h: 'שמש', p: 'שיא העונה בדובאי ובמזרח, וזנזיבר ביובש של דצמבר.', dests: ['dubai', 'thailand', 'sri-lanka', 'philippines', 'mexico', 'zanzibar'] },
      { h: 'שלג', p: 'פתיחת עונת הסקי, בשלג הראשון.', dests: ['bansko', 'georgia', 'switzerland'] },
    ],
    faq: [
      ['לאן לטוס בדצמבר?', 'לשווקי חג המולד בווינה, פראג, מינכן וקרקוב, לשמש בדובאי ובתאילנד, או לסקי בבנסקו ובגאורגיה.'],
      ['לאן לטוס בחנוכה עם ילדים?', 'יש לנו עמוד שלם על חנוכה, עם התאריכים, חופשת בתי הספר ויעדים לילדים.'],
      ['מתי נפתחים שווקי חג המולד?', 'ברוב הערים בסוף נובמבר, והם נסגרים סביב חג המולד או מעט אחריו. כל עיר מפרסמת את התאריכים שלה באתר העירייה.'],
    ],
  },
};
for (const slug of ORDER) MONTHS[slug].slug = slug;

// A picture per month (tools/site-art/draw.js): files named by their content, so a
// redrawn picture is a new address (public/ is served immutable). Empty until drawn:
// the page then uses its first destination's photo.
const ART = {
  'january': ['january-8098c8c1.webp', 'january-480-a026e93a.webp'],
  'february': ['february-61480c6c.webp', 'february-480-7103afd8.webp'],
  'march': ['march-c6d2c41f.webp', 'march-480-5e2c6276.webp'],
  'april': ['april-c71f0d24.webp', 'april-480-04ce72f4.webp'],
  'may': ['may-7be56f46.webp', 'may-480-5510bc68.webp'],
  'june': ['june-c42041b0.webp', 'june-480-2bf73f14.webp'],
  'july': ['july-9eaf0ef5.webp', 'july-480-3461cf32.webp'],
  'august': ['august-a1949ed7.webp', 'august-480-b36145a4.webp'],
  'september': ['september-1a351cb4.webp', 'september-480-a40516fd.webp'],
  'october': ['october-0d9506b0.webp', 'october-480-df4f9d7a.webp'],
  'november': ['november-9e20af70.webp', 'november-480-376eca5f.webp'],
  'december': ['december-f1849229.webp', 'december-480-9efbdc0f.webp'],
};
const artOf = (m, small) => (ART[m.slug] ? `${SITE}/img/months/${ART[m.slug][small ? 1 : 0]}` : null);
// Without a drawing: a real photo of one of the month's places, the first one that no
// earlier month already shows (Santorini fits May, June and September; it opens only one).
const GUIDE_PHOTOS = require('./seo-guide-photos');
const photoOf = (d) => {
  if (!d) return null;
  if (d.image) return d.image.replace(/w=\d+/, 'w=1600');
  const g = (GUIDE_PHOTOS[d.slug] || [])[0];
  return g ? g.src.replace(/w=\d+/, 'w=1600').replace(/h=\d+/, 'h=900') : null;
};
const PHOTO = {};
{
  const used = new Set();
  for (const slug of ORDER) {
    const all = MONTHS[slug].groups.flatMap((g) => g.dests || g.rows.map((r) => r[0])).map((s) => photoOf(BY_SLUG.get(s))).filter(Boolean);
    const pick = all.find((u) => !used.has(u.split('?')[0])) || all[0] || null;
    if (pick) used.add(pick.split('?')[0]);
    PHOTO[slug] = pick;
  }
}
const heroOf = (m) => (ART[m.slug] ? artOf(m) : PHOTO[m.slug]);
const thumbOf = (m) => artOf(m, true) || (heroOf(m) || '').replace(/w=\d+/, 'w=480').replace(/h=\d+/, 'h=320');

const pathOf = (m) => `/where-to-fly/${m.slug}`;
const HOLIDAY_NAMES = { pesach: 'פסח', 'long-weekends': 'החגים והסופ"שים הארוכים של האביב', summer: 'החופש הגדול', tishrei: 'סוכות וחגי תשרי', hanukkah: 'חנוכה' };

// The month in Israel right now (the server runs in UTC; a month turns at midnight here)
const currentMonth = (now = new Date()) => {
  const m = Number(new Intl.DateTimeFormat('en-US', { month: 'numeric', timeZone: 'Asia/Jerusalem' }).format(now));
  return MONTHS[ORDER[m - 1]];
};

const linkTo = (m) => ({ path: pathOf(m), label: `לאן לטוס ${m.in}` });
// The month people plan for now: from the 10th on, the next one
const nextUp = (now = new Date()) => {
  const day = Number(new Intl.DateTimeFormat('en-US', { day: 'numeric', timeZone: 'Asia/Jerusalem' }).format(now));
  const i = ORDER.indexOf(currentMonth(now).slug);
  return linkTo(MONTHS[ORDER[(i + (day >= 10 ? 1 : 0)) % 12]]);
};
// the months whose page has this place in season (a cold city break is not a "good month")
const monthsOf = (slug) => ORDER.map((k) => MONTHS[k])
  .filter((m) => m.groups.some((g) => !g.cold && (g.dests || g.rows.map((r) => r[0])).includes(slug))).map(linkTo);

const breadcrumbs = (items) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${SITE}${path}` })),
});
const faqLd = (faq) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
});

// The year a month page is about: the next time that month comes round in Israel, so the
// page renames itself when the month is over (people search "לאן לטוס בינואר 2027").
function yearOf(m, now = new Date()) {
  const [mo, y] = new Intl.DateTimeFormat('en-US', { month: 'numeric', year: 'numeric', timeZone: 'Asia/Jerusalem' }).format(now).split('/').map(Number);
  return y + (ORDER.indexOf(m.slug) + 1 < mo ? 1 : 0);
}
// a question with a year in it ([q, a, 2027]) is on the page only while the page is about that year
const faqOf = (m, now) => m.faq.filter(([, , y]) => !y || y === yearOf(m, now));
const isFull = (m) => m.groups.some((g) => g.rows);
const destsOf = (g) => g.dests || g.rows.map((r) => r[0]);
const updatedOf = (m) => m.updated || UPDATED;

const titleOf = (m, now) => (m.title ? m.title(yearOf(m, now)) : `לאן לטוס ${m.in}? יעדים לפי עונה, חם, שלג וערים | טריפ מייקר`);
const highOf = (m) => (slug) => Math.round(WEATHER[slug].max[ORDER.indexOf(m.slug)]);
const descOf = (m) => (m.description ? m.description(highOf(m), (slug) => hoursText(FLIGHT[slug].h)) : `לאן לטוס ${m.in}: ${m.card}. היעדים שבעונה ${m.in}, לפי סוג הטיול, עם מדריך ומסלול לכל יעד.`);

// degrees read left to right even inside a Hebrew line: "-3°", never "3-°"
const deg = (n) => `<span dir="ltr">${Math.round(n) || 0}°</span>`;
const flightText = (slug) => (FLIGHT[slug] ? `${hoursText(FLIGHT[slug].h)}` : 'עם עצירה');

function placeTable(m, g) {
  const i = ORDER.indexOf(m.slug);
  return `<table class="month-table">
        <thead><tr><th scope="col">יעד</th><th scope="col">ביום ובלילה</th><th scope="col">טיסה</th><th scope="col">${g.rows[0][1] ? escapeHtml(`למה ${m.in}`) : 'מסלול'}</th></tr></thead>
        <tbody>${g.rows.map(([slug, why]) => {
    const d = BY_SLUG.get(slug), w = WEATHER[slug], f = FLIGHT[slug];
    const rain = g.id !== 'snow' && w.wet ? rainText(w.wet[i]) : null;
    const img = seo.cardImage(d);
    const sub = [w.at !== d.dest ? w.at : null, rain].filter(Boolean).join(' · ');
    return `
          <tr>
            <th scope="row"><a href="/destinations/${d.slug}">${img ? `<img src="${escapeHtml(img.replace(/w=\d+/, 'w=200').replace(/&h=\d+/, ''))}" alt="" width="64" height="64" loading="lazy" decoding="async">` : ''}<span class="mt-place"><b>${escapeHtml(d.dest)}</b>${sub ? `<small>${escapeHtml(sub)}</small>` : ''}</span></a></th>
            <td class="mt-temp"><b>${deg(w.max[i])}</b> <small>${deg(w.min[i])}</small></td>
            <td class="mt-fly"><b>${escapeHtml(flightText(slug))}</b>${f && f.to ? ` <small>ל${escapeHtml(f.to.replace(/^ו(?!ו)/, 'וו'))}</small>` : ''}</td>
            <td class="mt-why">${why ? `${escapeHtml(why)} ` : ''}<a href="${planHref(d)}" data-ev="month_build_chip" data-dest="${escapeHtml(d.slug)}">לבנות מסלול</a></td>
          </tr>`;
  }).join('')}
        </tbody>
      </table>`;
}

const topTiles = (m) => {
  const i = ORDER.indexOf(m.slug);
  return `<nav class="month-top" aria-label="${escapeHtml(`${m.name} בקצרה`)}">
      ${m.top.map(([label, slug, id]) => `<a class="glass" href="#${id}"><span>${escapeHtml(label)}</span><strong>${escapeHtml(BY_SLUG.get(slug).dest)}, ${deg(WEATHER[slug].max[i])}</strong><small>${escapeHtml(FLIGHT[slug] ? `${hoursText(FLIGHT[slug].h)} טיסה` : 'עם עצירה')}</small></a>`).join('\n      ')}
    </nav>`;
};

function renderMonth(m, now = new Date()) {
  const full = isFull(m);
  const faq = faqOf(m, now);
  const path = pathOf(m);
  const url = `${SITE}${path}`;
  const hero = heroOf(m);
  const i = ORDER.indexOf(m.slug);
  const prev = MONTHS[ORDER[(i + 11) % 12]], next = MONTHS[ORDER[(i + 1) % 12]];
  const jsonLd = [
    breadcrumbs([['דף הבית', '/'], ['לאן לטוס החודש', '/where-to-fly'], [m.name, path]]),
    {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: `לאן לטוס ${m.in}${full ? ` ${yearOf(m, now)}` : ''}`,
      description: descOf(m),
      ...(hero ? { image: [hero] } : {}),
      datePublished: UPDATED,
      dateModified: updatedOf(m),
      inLanguage: 'he-IL',
      mainEntityOfPage: { '@type': 'WebPage', '@id': url },
      author: { '@type': 'Organization', name: 'טריפ מייקר', url: SITE },
      publisher: { '@type': 'Organization', name: 'טריפ מייקר', url: SITE },
    },
    faqLd(faq),
  ];
  return `${head({ title: titleOf(m, now), description: descOf(m), path, jsonLd, image: hero || undefined })}
  ${hero ? `<div class="seo-hero${full ? ' month-hero' : ''}" style="background-image:url('${escapeHtml(hero)}')" aria-hidden="true"></div>` : ''}
  <main class="page-shell seo-article seo-guide">
    <nav class="seo-crumbs" aria-label="ניווט"><a href="/">דף הבית</a> › <a href="/where-to-fly">לאן לטוס החודש</a> › <span>${escapeHtml(m.name)}</span></nav>
    <h1>לאן לטוס <span class="accent">${escapeHtml(m.in)}${full ? ` ${yearOf(m, now)}` : ''}?</span></h1>
    <p class="guide-byline">מדריך טריפ מייקר · עודכן ${escapeHtml(updatedOf(m).split('-').reverse().join('.'))}</p>

    <p class="seo-lead">${escapeHtml(m.intro)}</p>
${full ? `    ${topTiles(m)}` : ''}
${m.groups.map((g) => (g.rows ? `
    <section class="guide-sec" id="${g.id}">
      <h2>${escapeHtml(g.h)}</h2>
      <p>${escapeHtml(g.p)}</p>
      ${placeTable(m, g)}
    </section>` : `
    <section class="guide-sec">
      <h2>${escapeHtml(g.h)}</h2>
      <p>${escapeHtml(g.p)}</p>
      <div class="dest-grid">${g.dests.map((s) => destCard(BY_SLUG.get(s))).join('')}
      </div>
      <p class="month-build-h">או ישר למסלול: בוחרים יעד, וצפי בונה אותו יום אחרי יום.</p>
      <nav class="guide-toc month-build" aria-label="${escapeHtml(`לבנות מסלול: ${g.h}`)}">
        ${g.dests.map((s) => BY_SLUG.get(s)).map((d) => `<a href="${planHref(d)}" data-ev="month_build_chip" data-dest="${escapeHtml(d.slug)}">✨ ${escapeHtml(seo.tripPhrase(d.dest).replace(/^טיול /, "מסלול "))}</a>`).join('\n        ')}
      </nav>
    </section>`)).join('')}
${full ? `
    <p class="month-src">מזג האוויר הוא ממוצע רב-שנתי של תחנות מדידה. שעות הטיסה הן לטיסה ישירה מתל אביב, נכון ל-${escapeHtml(CHECKED.split('-').reverse().join('.'))}. קווים נפתחים ונסגרים, אז בודקים לפני שמזמינים.</p>` : ''}
${m.holiday ? `
    <div class="seo-cta glass guide-cta">
      <div>
        <strong>טסים ב${escapeHtml(HOLIDAY_NAMES[m.holiday])}?</strong>
        <span>התאריכים, חופשת בתי הספר, כמה ימי חופש צריך ומסלול מוכן.</span>
      </div>
      <a class="btn btn-ghost" href="/holidays/${escapeHtml(m.holiday)}">לעמוד של החג</a>
    </div>` : ''}

    <section class="seo-faq" id="faq">
      <h2>שאלות נפוצות</h2>
      ${faq.map(([q, a]) => `
      <details>
        <summary>${escapeHtml(q)}</summary>
        <p>${escapeHtml(a)}</p>
      </details>`).join('')}
    </section>

    <nav class="month-nav" aria-label="חודשים">
      <a href="${pathOf(prev)}">→ ${escapeHtml(prev.name)}</a>
      <a href="/where-to-fly">כל החודשים</a>
      <a href="${pathOf(next)}">${escapeHtml(next.name)} ←</a>
    </nav>
  </main>${footer({ href: '/plan', label: 'לתכנן טיול' })}`;
}

// "איפה קיץ עכשיו": the places in season this month where it is 24° or more by day and not
// in the rains, the nearest flight first
function warmNow(m) {
  const i = ORDER.indexOf(m.slug);
  const inSeason = new Set(m.groups.filter((g) => !g.cold).flatMap(destsOf));
  return [...inSeason].filter((s) => WEATHER[s] && WEATHER[s].max[i] >= 24 && WEATHER[s].wet && WEATHER[s].wet[i] < 8)
    .sort((a, b) => ((FLIGHT[a] || { h: 99 }).h - (FLIGHT[b] || { h: 99 }).h) || WEATHER[b].max[i] - WEATHER[a].max[i]).slice(0, 6);
}

function renderMonthHub(now = new Date()) {
  const path = '/where-to-fly';
  const cur = currentMonth(now);
  const warm = warmNow(cur);
  const i = ORDER.indexOf(cur.slug);
  const rest = [...ORDER.slice(i + 1), ...ORDER.slice(0, i)].map((k) => MONTHS[k]);
  const faq = [
    ['לאן לטוס החודש?', `החודש זה ${cur.name}: ${cur.card}. בעמוד של ${cur.name} יש את כל היעדים שבעונה, לפי סוג הטיול.`],
    ['איך בוחרים לאן לטוס לפי חודש?', 'קודם מחליטים מה רוצים: ים, שלג, עיר או טיול ארוך. אחר כך בודקים איפה זו העונה הנכונה, כי אותו יעד יכול להיות מושלם בחודש אחד וגשום או עמוס בחודש אחר.'],
    ['אפשר לבנות מסלול בחינם?', 'כן. בטריפ מייקר בוחרים יעד ותאריכים, וה-AI בונה מסלול יום-אחר-יום עם מפה ושעות. הבנייה, העריכה והשיתוף בחינם.'],
  ];
  const jsonLd = [
    breadcrumbs([['דף הבית', '/'], ['לאן לטוס החודש', path]]),
    {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: 'לאן לטוס בכל חודש — טריפ מייקר',
      itemListElement: ORDER.map((k, n) => ({ '@type': 'ListItem', position: n + 1, name: `לאן לטוס ${MONTHS[k].in}`, url: `${SITE}${pathOf(MONTHS[k])}` })),
    },
    faqLd(faq),
  ];
  const card = (m) => `
      <a class="dest-card glass" href="${pathOf(m)}">
        ${thumbOf(m) ? `<img class="dest-card-bg" src="${escapeHtml(thumbOf(m))}" alt="" aria-hidden="true" loading="lazy" decoding="async">` : ''}
        <span class="dest-card-name">${escapeHtml(m.name)}</span>
        <span class="dest-card-meta">${escapeHtml(m.card)}</span>
      </a>`;
  const hero = heroOf(cur);
  return `${head({
    title: 'לאן לטוס החודש? איפה חם עכשיו והיעדים שבעונה | טריפ מייקר',
    description: `איפה קיץ עכשיו? ${warm.slice(0, 3).map((s) => `${BY_SLUG.get(s).dest} ${highOf(cur)(s)} מעלות`).join(', ')}. לאן לטוס ${cur.in} ובכל חודש בשנה: איפה חם, איפה יש שלג ואיזו עיר בשיא שלה.`,
    path,
    jsonLd,
    image: hero || undefined,
  })}
  ${hero ? `<div class="seo-hero" style="background-image:url('${escapeHtml(hero)}')" aria-hidden="true"></div>` : ''}
  <main class="page-shell seo-article">
    <nav class="seo-crumbs" aria-label="ניווט"><a href="/">דף הבית</a> › <span>לאן לטוס החודש</span></nav>
    <h1>לאן לטוס <span class="accent">החודש?</span></h1>
    <p class="seo-lead">כל יעד טוב בחודש אחר. כאן כל חודש בשנה, עם היעדים שבעונה בו: איפה חם, איפה יש שלג, ואיזו עיר בשיא שלה לפני שכולם מגיעים.</p>

    <div class="seo-cta glass guide-cta month-now">
      <div>
        <strong>החודש: ${escapeHtml(cur.name)}</strong>
        <span>${escapeHtml(cur.card)}.</span>
      </div>
      <a class="btn btn-amber" href="${pathOf(cur)}">לאן לטוס ${escapeHtml(cur.in)}</a>
    </div>

${warm.length ? `    <section class="guide-sec" id="warm">
      <h2>איפה חם עכשיו</h2>
      <p>${escapeHtml(`יעדים שבעונה ${cur.in}, עם 24 מעלות ומעלה ביום. הטיסה הקצרה ביותר ראשונה.`)}</p>
      ${placeTable(cur, { id: 'warm', rows: warm.map((s) => [s, '']) })}
    </section>
` : ''}
    <h2>החודשים הבאים</h2>
    <div class="dest-grid holiday-grid">${rest.map(card).join('')}
    </div>

    <section class="seo-faq">
      <h2>שאלות נפוצות</h2>
      ${faq.map(([q, a]) => `
      <details>
        <summary>${escapeHtml(q)}</summary>
        <p>${escapeHtml(a)}</p>
      </details>`).join('')}
    </section>
  </main>${footer({ href: '/plan', label: 'לתכנן טיול' })}`;
}

const sitemapUrls = () => [
  `  <url><loc>${SITE}/where-to-fly</loc><lastmod>${HUB_UPDATED}</lastmod><changefreq>monthly</changefreq><priority>0.9</priority></url>`,
  ...ORDER.map((k) => `  <url><loc>${SITE}${pathOf(MONTHS[k])}</loc><lastmod>${updatedOf(MONTHS[k])}</lastmod><changefreq>yearly</changefreq><priority>0.8</priority></url>`),
].join('\n');

module.exports = { warmNow, MONTHS, ORDER, ART, UPDATED, yearOf, nextUp, monthsOf, destsOf, isFull, titleOf, descOf, renderMonth, renderMonthHub, sitemapUrls, pathOf, currentMonth, heroOf };
