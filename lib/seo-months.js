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
//   · No prices, no temperatures, no opening hours: they go stale or vary by year. The
//     pages speak of seasons ("עונה יבשה", "לפני העומס של הקיץ"), which don't.
//   · Each month has one picture of צפי in a place in season (tools/site-art/draw.js),
//     no text in it; the Hebrew title stays in HTML.
//   · Literal requires only: this runs inside the Vercel function (tools/check.js).
const seo = require('./seo');

const { SITE, escapeHtml, head, footer, BY_SLUG, destCard, planHref } = seo;
const UPDATED = '2026-12-11';

const ORDER = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];

// in: the month as the sentence needs it ("בינואר"); holiday: a /holidays page for that month
const MONTHS = {
  january: {
    name: 'ינואר', in: 'בינואר',
    card: 'שמש רחוקה, שלג קרוב',
    intro: 'ינואר הוא חודש של שני כיוונים: או מזרחה ודרומה, לעונה היבשה של תאילנד וסרי לנקה, או צפונה לשלג. באירופה זה חורף אמיתי, ואחרי החגים הערים שקטות. מי שרוצה שמש בלי טיסה ארוכה, דובאי בשיא העונה שלה.',
    groups: [
      { h: 'חם ורחוק', p: 'העונה היבשה בדרום-מזרח אסיה ובמרכז אמריקה: ים, חופים ומעט גשם. בפטגוניה זה אמצע הקיץ, החודשים היחידים שבהם נוח ללכת שם.', dests: ['thailand', 'sri-lanka', 'philippines', 'mexico', 'costa-rica', 'argentina'] },
      { h: 'סקי ושלג', p: 'אמצע עונת הסקי. בנסקו וגאורגיה הן האפשרויות הקרובות, והאלפים והדולומיטים למי שרוצה אתר גדול.', dests: ['bansko', 'georgia', 'dolomites', 'switzerland'] },
      { h: 'שמש בלי טיסה ארוכה', p: 'דובאי נעימה עכשיו לשבת בחוץ, וטנריף היא האי של "כל השנה" באירופה.', dests: ['dubai', 'tenerife'] },
    ],
    faq: [
      ['לאן לטוס בינואר כשרוצים חם?', 'תאילנד, סרי לנקה (החוף הדרום-מערבי), הפיליפינים, מקסיקו וקוסטה ריקה בעונה היבשה. קרוב יותר: דובאי, שנעימה מאוד בינואר.'],
      ['לאן לטוס בינואר לסקי?', 'בנסקו בבולגריה וגודאורי בגאורגיה הן האפשרויות הקרובות, והאלפים והדולומיטים לאתרים הגדולים. ינואר הוא אמצע העונה בכולם.'],
      ['ינואר זה זמן טוב לאירופה?', 'לערים כן, אם לא מפריע קור: אחרי החגים יש פחות תיירים ותורים קצרים. לחופים ולאיים זה לא הזמן.'],
    ],
  },
  february: {
    name: 'פברואר', in: 'בפברואר',
    card: 'שיא הסקי, והמזרח בעונה',
    intro: 'פברואר הוא שיא עונת הסקי ועדיין העונה היבשה כמעט בכל המזרח. זה גם חודש טוב לטיול ארוך: בוייטנאם מתחילה העונה הטובה, ובבוליביה מישורי המלח מכוסים מים ומשקפים את השמיים.',
    groups: [
      { h: 'סקי', p: 'שיא העונה והשלג. מי שטס עם ילדים בודק את חופשת החורף של בתי הספר באירופה, כי אז האתרים מלאים.', dests: ['bansko', 'georgia', 'switzerland', 'dolomites'] },
      { h: 'המזרח בעונה היבשה', p: 'שמש, ים ומקדשים, בלי המונסון. זה גם זמן טוב לחבר שתיים-שלוש מדינות לטיול אחד.', dests: ['thailand', 'vietnam', 'laos', 'cambodia', 'sri-lanka', 'philippines'] },
      { h: 'אמריקה הלטינית', p: 'העונה היבשה במרכז אמריקה וקולומביה, הקיץ בפטגוניה, ומישור המלח של אויוני במראה המראה.', dests: ['mexico', 'guatemala', 'colombia', 'costa-rica', 'bolivia', 'chile'] },
    ],
    faq: [
      ['לאן לטוס בפברואר?', 'לסקי (בנסקו, גאורגיה, האלפים), למזרח בעונה היבשה (תאילנד, וייטנאם, סרי לנקה), או לאמריקה הלטינית. קרוב ושמשי: דובאי.'],
      ['לאן לטוס בפברואר עם ילדים?', 'לסקי באתר קרוב כמו בנסקו, או לשמש בדובאי. כדאי לבדוק מתי חופשות החורף באירופה, כי אז אתרי הסקי בשיא.'],
      ['פברואר טוב לוייטנאם?', 'כן, פברואר עד אפריל הם מהחודשים הטובים לוייטנאם, כשבצפון עוד קריר ובדרום חם ויבש.'],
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
    name: 'אפריל', in: 'באפריל', holiday: 'pesach',
    card: 'האביב של אירופה, והצבעונים',
    intro: 'אפריל פותח את אירופה: ימים ארוכים, אביב, ועוד לפני החום והתורים של הקיץ. בהולנד פורחים הצבעונים, ברומא ובפריז נעים ללכת כל היום. החודש הזה הוא גם פסח, אז כל הארץ טסה באותו שבוע וסוגרים טיסות מוקדם.',
    groups: [
      { h: 'ערים באביב', p: 'החודש הכי טוב ללכת ברגל: לא חם, לא קר, ופחות עומס מהקיץ.', dests: ['rome', 'paris', 'amsterdam', 'madrid', 'florence', 'prague'] },
      { h: 'קרוב, עם ילדים', p: 'טיסה קצרה, ים ראשון ומקום לרוץ בחוץ.', dests: ['cyprus', 'malta', 'athens', 'budapest'] },
      { h: 'רחוק', p: 'תחילת אפריל עוד סאקורה ביפן, נפאל בשיא עונת האביב, ובבאלי מתחילה העונה היבשה.', dests: ['japan', 'nepal', 'bali', 'vietnam'] },
    ],
    faq: [
      ['לאן לטוס באפריל?', 'לערי אירופה באביב: רומא, פריז, אמסטרדם בעונת הצבעונים, מדריד ופראג. קרוב עם ילדים: קפריסין ומלטה. רחוק: יפן, נפאל ובאלי.'],
      ['מתי רואים צבעונים בהולנד?', 'מסוף מרץ ועד סוף אפריל, והשיא בדרך כלל באמצע אפריל. גני קויקנהוף פתוחים רק בעונה הזו.'],
      ['לאן לטוס בפסח?', 'יש לנו עמוד שלם על זה, עם תאריכי החג, חופשת בתי הספר ומסלול מוכן לחול המועד.'],
    ],
  },
  may: {
    name: 'מאי', in: 'במאי', holiday: 'long-weekends',
    card: 'הים נפתח, לפני הקיץ',
    intro: 'מאי הוא אולי החודש הכי טוב לאירופה כולה: האיים והחופים נפתחים, הערים בשיא האביב, והמחירים והעומס של יולי-אוגוסט עוד לא הגיעו. רחוק יותר, בפרו ובבוליביה מתחילה העונה היבשה.',
    groups: [
      { h: 'איים וחופים, לפני העומס', p: 'הים כבר טוב לשחייה ברוב המקומות, והאיים עוד שקטים.', dests: ['santorini', 'crete', 'croatia', 'montenegro', 'corfu', 'amalfi-coast'] },
      { h: 'ערים', p: 'ברצלונה ופורטו לפני החום, וצפון אירופה בשיא האביב שלה.', dests: ['barcelona', 'porto', 'london', 'berlin', 'vienna', 'krakow'] },
      { h: 'רחוק', p: 'פרו ובוליביה בתחילת העונה היבשה, ובאלי באמצע שלה.', dests: ['peru', 'bolivia', 'bali'] },
    ],
    faq: [
      ['לאן לטוס במאי?', 'לאיים של יוון וקרואטיה לפני העומס, לברצלונה, פורטו ולונדון, או רחוק לפרו ולבאלי.'],
      ['הים ביוון כבר חם במאי?', 'בסוף מאי רוב האנשים כבר שוחים, אבל המים עוד קרירים יותר מאשר ביולי. בתחילת החודש זה תלוי בכמה אתם רגילים לים קר.'],
      ['איך לנצל את הסופ"ש הארוך של מאי?', 'יש לנו עמוד על החגים והסופ"שים הארוכים, עם כמה ימי חופש כל אחד דורש ולאן מספיקים להגיע.'],
    ],
  },
  june: {
    name: 'יוני', in: 'ביוני', holiday: 'long-weekends',
    card: 'ים, הרים וימים ארוכים',
    intro: 'ביוני הימים הכי ארוכים בשנה, הים חם והקיץ של אירופה מתחיל, אבל החופש הגדול עוד לא. זה הזמן לאיים, לחופי הבלקן ולהרים, שבסוף החודש נפתחים לטיולים. באיסלנד השמש כמעט לא שוקעת.',
    groups: [
      { h: 'איים וחופים', p: 'הים חם, והעומס של אוגוסט עוד לא הגיע.', dests: ['santorini', 'mykonos', 'croatia', 'albania', 'montenegro', 'amalfi-coast'] },
      { h: 'הרים וטבע', p: 'השלג נמס והשבילים נפתחים. באיסלנד ובגאורגיה זו תחילת העונה הטובה.', dests: ['iceland', 'georgia', 'switzerland', 'dolomites'] },
      { h: 'רחוק', p: 'העונה היבשה בבאלי, בפרו ובזנזיבר.', dests: ['bali', 'peru', 'zanzibar'] },
    ],
    faq: [
      ['לאן לטוס ביוני?', 'לאיי יוון, קרואטיה, אלבניה ומונטנגרו לפני העומס, או להרים: האלפים, הדולומיטים, גאורגיה ואיסלנד.'],
      ['מתי נפתחים הטרקים בדולומיטים?', 'רוב הרכבלים והבקתות נפתחים בין אמצע יוני לסוף החודש, ועד אז חלק מהשבילים הגבוהים עוד מושלגים.'],
      ['יוני טוב לאיסלנד?', 'כן, זו תחילת העונה: ימים כמעט בלי חושך וכבישים פתוחים. את הזוהר הצפוני לא רואים בקיץ, כי לא חשוך מספיק.'],
    ],
  },
  july: {
    name: 'יולי', in: 'ביולי', holiday: 'summer',
    card: 'לברוח מהחום להרים',
    intro: 'יולי הוא החופש הגדול, וחם כמעט בכל אגן הים התיכון. הכיוון הטוב הוא למעלה: הרים, אגמים ויערות, שם הקיץ נעים. מי שרוצה ים בוחר חוף עם רוח, כמו בטומי או כרתים, ומזמין מוקדם.',
    groups: [
      { h: 'הרים ואגמים', p: 'קיץ נעים, ירוק, ומלא מסלולים גם לילדים.', dests: ['switzerland', 'dolomites', 'georgia', 'black-forest', 'iceland'] },
      { h: 'ים', p: 'שיא העונה. בטומי וכרתים בקיץ הכי חזק, ומונטנגרו וקורפו עם הרים ירוקים ליד הים.', dests: ['batumi', 'crete', 'montenegro', 'corfu', 'rhodes'] },
      { h: 'רחוק', p: 'העונה היבשה בבאלי, בזנזיבר ובהרים של פרו ואקוודור.', dests: ['bali', 'zanzibar', 'peru', 'ecuador'] },
    ],
    faq: [
      ['לאן לטוס ביולי כשלא רוצים חום?', 'להרים: שווייץ, הדולומיטים, גאורגיה והיער השחור, או לאיסלנד. ביולי נעים בכולם.'],
      ['לאן לטוס ביולי עם ילדים?', 'לגאורגיה, לשווייץ או ליער השחור לטבע, או לכרתים ולבטומי לים. יש לנו עמוד שלם על החופש הגדול עם ילדים.'],
      ['יולי טוב לבאלי?', 'כן, יולי באמצע העונה היבשה של באלי. זה גם החודש הכי עמוס שם, אז מזמינים מקום לישון מוקדם.'],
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
    const all = MONTHS[slug].groups.flatMap((g) => g.dests).map((s) => photoOf(BY_SLUG.get(s))).filter(Boolean);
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

const titleOf = (m) => `לאן לטוס ${m.in}? יעדים לפי עונה, חם, שלג וערים | טריפ מייקר`;
const descOf = (m) => `לאן לטוס ${m.in}: ${m.card}. היעדים שבעונה ${m.in}, לפי סוג הטיול, עם מדריך ומסלול לכל יעד.`;

function renderMonth(m) {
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
      headline: `לאן לטוס ${m.in}`,
      description: descOf(m),
      ...(hero ? { image: [hero] } : {}),
      datePublished: UPDATED,
      dateModified: UPDATED,
      inLanguage: 'he-IL',
      mainEntityOfPage: { '@type': 'WebPage', '@id': url },
      author: { '@type': 'Organization', name: 'טריפ מייקר', url: SITE },
      publisher: { '@type': 'Organization', name: 'טריפ מייקר', url: SITE },
    },
    faqLd(m.faq),
  ];
  return `${head({ title: titleOf(m), description: descOf(m), path, jsonLd, image: hero || undefined })}
  ${hero ? `<div class="seo-hero" style="background-image:url('${escapeHtml(hero)}')" aria-hidden="true"></div>` : ''}
  <main class="page-shell seo-article seo-guide">
    <nav class="seo-crumbs" aria-label="ניווט"><a href="/">דף הבית</a> › <a href="/where-to-fly">לאן לטוס החודש</a> › <span>${escapeHtml(m.name)}</span></nav>
    <h1>לאן לטוס <span class="accent">${escapeHtml(m.in)}?</span></h1>
    <p class="guide-byline">מדריך טריפ מייקר · עודכן ${escapeHtml(UPDATED.split('-').reverse().join('.'))}</p>

    <p class="seo-lead">${escapeHtml(m.intro)}</p>
${m.groups.map((g) => `
    <section class="guide-sec">
      <h2>${escapeHtml(g.h)}</h2>
      <p>${escapeHtml(g.p)}</p>
      <div class="dest-grid">${g.dests.map((s) => destCard(BY_SLUG.get(s))).join('')}
      </div>
      <p class="month-build-h">או ישר למסלול: בוחרים יעד, וצפי בונה אותו יום אחרי יום.</p>
      <nav class="guide-toc month-build" aria-label="${escapeHtml(`לבנות מסלול: ${g.h}`)}">
        ${g.dests.map((s) => BY_SLUG.get(s)).map((d) => `<a href="${planHref(d)}" data-ev="month_build_chip" data-dest="${escapeHtml(d.slug)}">✨ ${escapeHtml(seo.tripPhrase(d.dest).replace(/^טיול /, "מסלול "))}</a>`).join('\n        ')}
      </nav>
    </section>`).join('')}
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
      ${m.faq.map(([q, a]) => `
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

function renderMonthHub(now = new Date()) {
  const path = '/where-to-fly';
  const cur = currentMonth(now);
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
    title: 'לאן לטוס החודש? היעדים שבעונה בכל חודש בשנה | טריפ מייקר',
    description: `לאן לטוס החודש, ובכל חודש בשנה: איפה חם, איפה יש שלג ואיזו עיר בשיא שלה. החודש: ${cur.name}, ${cur.card}.`,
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
  `  <url><loc>${SITE}/where-to-fly</loc><lastmod>${UPDATED}</lastmod><changefreq>monthly</changefreq><priority>0.9</priority></url>`,
  ...ORDER.map((k) => `  <url><loc>${SITE}${pathOf(MONTHS[k])}</loc><lastmod>${UPDATED}</lastmod><changefreq>yearly</changefreq><priority>0.8</priority></url>`),
].join('\n');

module.exports = { MONTHS, ORDER, ART, UPDATED, renderMonth, renderMonthHub, sitemapUrls, pathOf, currentMonth, heroOf };
