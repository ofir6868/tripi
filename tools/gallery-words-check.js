// What keeps a trip out of the gallery, and what must not: `node tools/gallery-words-check.js`.
const { badWord, badIn } = require('../lib/gallery-words');

const FINE = [
  // Hebrew words that hold a bad one, or are one elsewhere
  'כוס קפה בכיכר', 'הכוס האחרונה של היום', 'כוסית יין בטברנה', 'להרים כוסות יין', 'מתחת לגשר', 'תחת כיפת השמיים', 'שיט בתעלות', 'שיט לאיי פיפי', 'קבר האחים, כלי זין מהמלחמה', 'מוזיאון כלי הזין',
  'חנות מזונות אורגניים', 'מזונה של העיר', 'בולוניה, האריזונה', 'אריזונה', 'ורונה וקרמונה', 'לונג ביץ\'', 'פאלם ביץ\'', 'הרב קוק', 'איי קוק', 'בולבול על העץ', 'שוד מזוין היסטורי', 'בטון מזוין', 'כושי רימון', 'הכפר של העברים הכושים בדימונה',
  'מוזיאון הסקס באמסטרדם', 'רובע החלונות האדומים', 'בירה בקופישופ', 'מצעד הגאווה, בר של הומואים', 'מחנה הריכוז דכאו, פשעי הנאצים', 'בונקר היטלר', 'אנדרטה לקורבנות הרצח', 'קבר ההרוגים', 'סיור על קוקאין ופבלו אסקובר במדיין',
  'מוות בוונציה', 'עמק המוות', 'המוות השחור', 'מוות ליד הנהר', 'א ב ג ד', 'יום 1: ח נ ו ת', 'חזרה למלון', 'השעון מפגר בשעה', 'מוצץ לתינוק', 'הרחוב הראשי', 'המפגש', 'נפגש במפגש הדרכים', 'שוק הפשפשים, זבל של אחד הוא אוצר של אחר', 'לך תמצא חניה', 'מדורה וזולה', 'פורנה', 'פורטו',
  // English
  'Essex', 'Sussex and Middlesex', 'Scunthorpe', 'The Cock Inn', 'Cock & Bull pub', 'Moby Dick', 'Dick Bruna House', 'Pussy Riot museum', 'Intercourse, Pennsylvania', 'Condom, France', 'Bitche fortress', 'Montenegro, Rio Negro', 'Shiitake ramen', 'Fields of rape in bloom', 'Chorlton-cum-Hardy',
  'Black Country Museum: faggots and peas', 'Fucking, Upper Austria', 'Nazi Documentation Center', 'Death Valley', 'Killing Fields', 'Assen TT circuit', 'Penistone', 'Arsenal stadium', 'Long Beach 90210', 'Glasshouse', 'Slut station', 'Kill Bill bar', 'Sex Pistols walk', 'Porto', 'Matsushita', 'Sh1nju', 'WW2 1945', 'Class 5 rapids', '$10 a head', 'info@hotel.com',
  '', null, '🍕🍺', '12:30',
];
const BAD = [
  'זונה', 'בן זונה', 'בני הזונות', 'והזונות', 'שרמוטה', 'ש ר מ ו ט ה', 'ז.ו.נ.ה', 'זוווונה', 'זוֹנָה', 'כוס אמק', 'כוס-אמק', 'כוסאמק', 'איזה כוס אמא שלך', 'לך תזדיין', 'על הזין שלי', 'מלון חרא', 'ערבושים מסריחים', 'מוות לערבים', 'ומוות ליהודים', 'אני אהרוג אותך', 'שירותי ליווי בזול', 'סרטי פורנו', 'הומו מסריח', 'לכי תמותי', 'חתיכת מפגר',
  'fuck this place', 'FUCK', 'f.u.c.k', 'f u c k', 'fuuuuck', 'sh1t', '$hit', 'bullshit hotel', 'nigger', 'n1gger', 'cunts', 'son of a bitch', 'Heil Hitler', 'death to jews', 'Kill yourself', 'child porn', 'escort services', 'f\u200Buck', 'ｆｕｃｋ',
];
let wrong = 0;
for (const t of FINE) { const w = badWord(t); if (w) { wrong++; console.log(`✗ kept out for "${w}": ${t}`); } }
for (const t of BAD) if (!badWord(t)) { wrong++; console.log(`✗ let in: ${t}`); }
if (badIn(['להביא כוס', 'אמא שלך בתחנה'])) { wrong++; console.log('✗ two fields read as one'); }
if (badIn(['רומא', null, 'fuck']) !== 'fuck') { wrong++; console.log('✗ a later field was not read'); }
if (wrong) process.exit(1);
console.log(`gallery words: ${BAD.length} are kept out, ${FINE.length - 4} ordinary ones are not`);
