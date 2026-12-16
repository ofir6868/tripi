// The deck of places a traveller flips through while Tzafi builds the trip (public/js/
// build-swipe.js). The wait is half a minute or more, and it used to be a progress bar;
// now it is the destination itself, one strong photo at a time, and what the traveller
// likes is woven into the route afterwards.
//
// Two sources, both free:
//  - a hand-picked deck for the destinations most trips go to: the places a friend who
//    knows the city would name first, each with a line of our own. Their photos come from
//    lib/stop-photos.js (Wikidata by name next to the place, Commons, free), a few from the
//    Pexels shots the destination guides already ship (lib/seo-guide-photos.js).
//  - any other destination: Wikidata's best-known sights within 15 km of it — only items
//    of a sight's kind (museum, cathedral, castle, square, park, market…), with a photo,
//    ranked by how many Wikipedias write about them. A university or a governorate is
//    famous too, which is why the kind is an allow-list, not a deny-list.
//
// No prices, no opening hours, nothing that goes stale: the lines say why the place is
// worth a look, and the route's own stops carry the details.
const { stopPhoto, commonsFile } = require('./stop-photos');
const { cacheGet, cacheSet, once } = require('./api-budget');
const COUNTRIES = require('../public/js/countries.js');

const px = (id, ext = 'jpeg') => ({
  url: `https://images.pexels.com/photos/${id}/pexels-photo-${id}.${ext}?auto=compress&cs=tinysrgb&w=900&h=1200&fit=crop`,
  credit: 'Pexels',
  source: 'pexels',
});

// [Hebrew title, English name (the search), lat, lon, category, our line, pexels?]
const P = (t, en, lat, lon, cat, line, photo = null) => ({ t, en, lat, lon, cat, line, photo });

const DECKS = [
  { names: ['רומא', 'rome', 'איטליה'], city: 'Rome', places: [
    P('הקולוסיאום', 'Colosseum', 41.8902, 12.4922, 'היסטוריה', 'הזירה של רומא העתיקה, מבפנים ומלמעלה'),
    P('מזרקת טרווי', 'Trevi Fountain', 41.9009, 12.4833, 'אטרקציה', 'מטבע מעבר לכתף, וחוזרים לרומא', px(30877365)),
    P('הפנתיאון', 'Pantheon', 41.8986, 12.4769, 'היסטוריה', 'כיפה בת אלפיים שנה עם חור אל השמיים'),
    P('בזיליקת פטרוס הקדוש', "St. Peter's Basilica", 41.9022, 12.4539, 'היסטוריה', 'הכיפה של מיכלאנג׳לו ותצפית על כל העיר', px(32491177, 'png')),
    P('טרסטוורה', 'Trastevere', 41.8897, 12.4697, 'עיר', 'סמטאות, קיסוסים וארוחת ערב בחוץ'),
    P('הפורום הרומי', 'Roman Forum', 41.8925, 12.4853, 'היסטוריה', 'הלב של האימפריה, עמוד אחרי עמוד'),
    P('המדרגות הספרדיות', 'Spanish Steps', 41.9060, 12.4828, 'אטרקציה', 'לשבת על המדרגות ולראות את העיר עוברת'),
    P('כיכר נבונה', 'Piazza Navona', 41.8992, 12.4731, 'עיר', 'שלוש מזרקות, ציירים וג׳לטו ביד'),
    P('וילה בורגזה', 'Villa Borghese', 41.9142, 12.4923, 'טבע', 'הפארק הירוק של רומא, עם תצפית מהפינצ׳ו'),
  ] },
  { names: ['פריז', 'paris', 'צרפת'], city: 'Paris', places: [
    P('מגדל אייפל', 'Eiffel Tower', 48.8584, 2.2945, 'נוף', 'הכי יפה בשעה שהאורות נדלקים', px(11299566)),
    P('הלובר', 'Louvre', 48.8606, 2.3376, 'אמנות', 'המונה ליזה, והפירמידה מזכוכית בחוץ', px(25053918)),
    P('מונמארטר', 'Montmartre', 48.8867, 2.3431, 'עיר', 'הגבעה של הציירים, והעיר כולה למטה'),
    P('מוזיאון אורסה', "Musée d'Orsay", 48.8600, 2.3266, 'אמנות', 'האימפרסיוניסטים בתוך תחנת רכבת'),
    P('נוטרדאם', 'Notre-Dame de Paris', 48.8530, 2.3499, 'היסטוריה', 'הקתדרלה שחזרה לחיים, על האי שבלב הסן'),
    P('שער הניצחון', 'Arc de Triomphe', 48.8738, 2.2950, 'נוף', 'עולים לגג ורואים את השאנז אליזה נפתח'),
    P('סנט שאפל', 'Sainte-Chapelle', 48.8554, 2.3450, 'היסטוריה', 'קירות שכולם ויטראז׳, באור של צהריים'),
    P('גני לוקסמבורג', 'Jardin du Luxembourg', 48.8462, 2.3372, 'טבע', 'כיסא ירוק ליד המזרקה, כמו הפריזאים'),
    P('ארמון ורסאי', 'Palace of Versailles', 48.8049, 2.1204, 'היסטוריה', 'אולם המראות והגנים, חצי שעה ברכבת'),
  ] },
  { names: ['לונדון', 'london', 'אנגליה', 'בריטניה'], city: 'London', places: [
    P('גשר המצודה', 'Tower Bridge', 51.5055, -0.0754, 'נוף', 'הגשר הכי מצולם על התמזה', px(19262645)),
    P('ביג בן', 'Big Ben', 51.5007, -0.1246, 'אטרקציה', 'המגדל והפרלמנט, מצד הגשר של וסטמינסטר', px(29989520)),
    P('המוזיאון הבריטי', 'British Museum', 51.5194, -0.1270, 'תרבות', 'אבן הרוזטה, המומיות, והכול בחינם'),
    P('מצודת לונדון', 'Tower of London', 51.5081, -0.0759, 'היסטוריה', 'יהלומי הכתר ואלף שנות היסטוריה'),
    P('ארמון בקינגהאם', 'Buckingham Palace', 51.5014, -0.1419, 'היסטוריה', 'חילופי המשמרות מול הארמון'),
    P('הלונדון איי', 'London Eye', 51.5033, -0.1196, 'נוף', 'סיבוב איטי מעל כל לונדון'),
    P('שוק בורו', 'Borough Market', 51.5055, -0.0910, 'אוכל', 'השוק הכי טעים בעיר, דוכן אחרי דוכן'),
    P('קמדן מרקט', 'Camden Market', 51.5413, -0.1466, 'קניות', 'וינטג׳, אוכל רחוב ותעלה באמצע'),
    P('קתדרלת סנט פול', "St Paul's Cathedral", 51.5138, -0.0984, 'היסטוריה', 'הכיפה הגדולה, ותצפית מהגלריה העליונה'),
  ] },
  { names: ['ברצלונה', 'barcelona', 'ספרד'], city: 'Barcelona', places: [
    P('סגרדה פמיליה', 'Sagrada Família', 41.4036, 2.1744, 'היסטוריה', 'הכנסייה של גאודי, ובפנים יער של אור', px(29957183)),
    P('פארק גואל', 'Park Güell', 41.4145, 2.1527, 'נוף', 'הספסל הצבעוני והעיר כולה למטה', px(36595400)),
    P('קאסה בטיו', 'Casa Batlló', 41.3917, 2.1649, 'אמנות', 'הבית של גאודי שנראה כמו דרקון'),
    P('קאסה מילה', 'Casa Milà', 41.3953, 2.1619, 'אמנות', 'גג של לוחמים מאבן מעל פסאג׳ דה גרסיה'),
    P('הרובע הגותי', 'Gothic Quarter', 41.3833, 2.1777, 'עיר', 'סמטאות מימי הביניים שנגמרות בכיכרות'),
    P('שוק לה בוקריה', 'La Boqueria', 41.3817, 2.1716, 'אוכל', 'מיצי פירות, חמון וטאפאס על הבר'),
    P('חוף ברצלונטה', 'Barceloneta Beach', 41.3784, 2.1925, 'ים', 'ים בתוך העיר, עשר דקות מהמרכז'),
    P('מונז׳ואיק', 'Montjuïc', 41.3636, 2.1650, 'נוף', 'הגבעה מעל הנמל, עם רכבל ושקיעה'),
  ] },
  { names: ['ליסבון', 'lisbon', 'פורטוגל'], city: 'Lisbon', places: [
    P('מגדל בלם', 'Belém Tower', 38.6916, -9.2160, 'היסטוריה', 'המגדל שממנו יצאו לגלות את העולם'),
    P('מנזר ז׳רונימוס', 'Jerónimos Monastery', 38.6979, -9.2068, 'היסטוריה', 'תחרה מאבן, ופסטל דה נאטה מעבר לכביש'),
    P('אלפמה', 'Alfama', 38.7118, -9.1300, 'עיר', 'הרובע העתיק, פאדו מהחלונות בערב'),
    P('טירת סאו ז׳ורז׳', 'São Jorge Castle', 38.7139, -9.1335, 'נוף', 'החומות מעל העיר והנהר'),
    P('פראסה דו קומרסיו', 'Praça do Comércio', 38.7075, -9.1364, 'עיר', 'הכיכר הצהובה שפתוחה אל הטז׳ו'),
    P('מעלית סנטה ז׳וסטה', 'Santa Justa Lift', 38.7121, -9.1394, 'נוף', 'מעלית מברזל עם מרפסת מעל הבאישה'),
    P('ארמון פנה', 'Pena Palace', 38.7876, -9.3906, 'היסטוריה', 'הארמון הצבעוני של סינטרה, בין העננים'),
    P('LX פקטורי', 'LX Factory', 38.7037, -9.1785, 'קניות', 'מפעל ישן של חנויות, ספרים וקפה'),
  ] },
  { names: ['אמסטרדם', 'amsterdam', 'הולנד'], city: 'Amsterdam', places: [
    P('הרייקסמוזיאום', 'Rijksmuseum', 52.3600, 4.8852, 'אמנות', 'משמר הלילה של רמברנדט, מקרוב', px(31251412)),
    P('ירדן', 'Jordaan', 52.3765, 4.8828, 'עיר', 'תעלות שקטות, גשרים ובתי קפה', px(10990994, 'png')),
    P('מוזיאון ון גוך', 'Van Gogh Museum', 52.3584, 4.8811, 'אמנות', 'החמניות והאור של ון גוך'),
    P('בית אנה פרנק', 'Anne Frank House', 52.3752, 4.8840, 'היסטוריה', 'המחבוא שמאחורי הארון'),
    P('ונדלפארק', 'Vondelpark', 52.3580, 4.8686, 'טבע', 'אופניים, אגם ופיקניק על הדשא'),
    P('כיכר דאם', 'Dam Square', 52.3731, 4.8926, 'עיר', 'הארמון המלכותי והלב של העיר'),
    P('זאנסה סכאנס', 'Zaanse Schans', 52.4744, 4.8178, 'נוף', 'טחנות רוח עובדות, חצי שעה מהעיר'),
    P('הבגיינהוף', 'Begijnhof', 52.3693, 4.8902, 'היסטוריה', 'חצר נסתרת ושקטה באמצע ההמולה'),
  ] },
  { names: ['פראג', 'prague', 'צ׳כיה', "צ'כיה"], city: 'Prague', places: [
    P('גשר קארל', 'Charles Bridge', 50.0865, 14.4114, 'נוף', 'בבוקר המוקדם הוא כולו שלכם', px(31878123)),
    P('טירת פראג', 'Prague Castle', 50.0910, 14.4016, 'היסטוריה', 'הטירה העתיקה הגדולה בעולם', px(20751430)),
    P('כיכר העיר העתיקה', 'Old Town Square', 50.0875, 14.4213, 'עיר', 'כנסיות גותיות ובתים בצבעי פסטל'),
    P('השעון האסטרונומי', 'Prague astronomical clock', 50.0870, 14.4208, 'אטרקציה', 'הדמויות יוצאות כל שעה עגולה'),
    P('קתדרלת ויטוס', 'St. Vitus Cathedral', 50.0909, 14.4005, 'היסטוריה', 'ויטראז׳ים של מוכה בתוך הטירה'),
    P('קיר לנון', 'Lennon Wall', 50.0862, 14.4068, 'אמנות', 'קיר של גרפיטי ושלום במאלה סטרנה'),
    P('וישהראד', 'Vyšehrad', 50.0645, 14.4180, 'נוף', 'מבצר מעל הנהר, בלי התיירים'),
    P('הבית הרוקד', 'Dancing House', 50.0755, 14.4141, 'אמנות', 'הבניין שרוקד על גדת הנהר'),
  ] },
  { names: ['בודפשט', 'budapest', 'הונגריה'], city: 'Budapest', places: [
    P('בניין הפרלמנט', 'Hungarian Parliament Building', 47.5071, 19.0457, 'היסטוריה', 'הכי יפה מהצד השני של הדנובה, בערב', px(18815996)),
    P('מרחצאות סצ׳ני', 'Széchenyi thermal bath', 47.5186, 19.0823, 'אטרקציה', 'בריכות חמות בחוץ, גם בשלג', px(37187247)),
    P('מבצר הדייגים', "Fisherman's Bastion", 47.5022, 19.0348, 'נוף', 'מגדלים לבנים ותצפית על הפשט'),
    P('גשר השלשלאות', 'Széchenyi Chain Bridge', 47.4989, 19.0436, 'נוף', 'הגשר שחיבר את בודה ופשט'),
    P('טירת בודה', 'Buda Castle', 47.4962, 19.0398, 'היסטוריה', 'הגבעה של המלכים מעל הנהר'),
    P('בית הכנסת ברחוב דוהאני', 'Dohány Street Synagogue', 47.4960, 19.0607, 'היסטוריה', 'בית הכנסת הגדול באירופה'),
    P('השוק הגדול', 'Great Market Hall', 47.4870, 19.0586, 'אוכל', 'פפריקה, לאנגוש וגג של אריחים'),
    P('בזיליקת סטפן הקדוש', "St. Stephen's Basilica", 47.5009, 19.0539, 'נוף', 'עולים לכיפה ורואים את כל העיר'),
  ] },
  { names: ['אתונה', 'athens', 'יוון'], city: 'Athens', places: [
    P('האקרופוליס', 'Acropolis of Athens', 37.9715, 23.7257, 'היסטוריה', 'הפרתנון מעל העיר, הכי טוב בבוקר'),
    P('פלאקה', 'Plaka', 37.9725, 23.7298, 'עיר', 'סמטאות מתחת לאקרופוליס וטברנות בחוץ'),
    P('מוזיאון האקרופוליס', 'Acropolis Museum', 37.9685, 23.7285, 'תרבות', 'רצפת זכוכית מעל העיר העתיקה'),
    P('הר ליקבטוס', 'Mount Lycabettus', 37.9819, 23.7434, 'נוף', 'השקיעה הכי טובה באתונה'),
    P('מקדש זאוס האולימפי', 'Temple of Olympian Zeus', 37.9693, 23.7331, 'היסטוריה', 'עמודים ענקיים באמצע העיר'),
    P('האגורה העתיקה', 'Ancient Agora of Athens', 37.9747, 23.7219, 'היסטוריה', 'השוק שבו סוקרטס דיבר'),
    P('האצטדיון הפנאתנאי', 'Panathenaic Stadium', 37.9683, 23.7410, 'היסטוריה', 'אצטדיון שכולו שיש'),
    P('מקדש פוסידון בסוניון', 'Temple of Poseidon', 37.6503, 24.0245, 'נוף', 'שקיעה מעל הים בקצה היבשה'),
  ] },
  { names: ['ניו יורק', 'new york', 'ארה״ב', 'ארצות הברית'], city: 'New York', places: [
    P('סנטרל פארק', 'Central Park', 40.7829, -73.9654, 'טבע', 'האגם, הגשרים והעיר מסביב'),
    P('גשר ברוקלין', 'Brooklyn Bridge', 40.7061, -73.9969, 'נוף', 'הולכים עליו ברגל אל מנהטן'),
    P('פסל החירות', 'Statue of Liberty', 40.6892, -74.0445, 'אטרקציה', 'במעבורת, עם קו הרקיע מאחור'),
    P('טיימס סקוור', 'Times Square', 40.7580, -73.9855, 'עיר', 'הכי מואר בלילה'),
    P('אמפייר סטייט בילדינג', 'Empire State Building', 40.7484, -73.9857, 'נוף', 'התצפית הקלאסית מעל מנהטן'),
    P('המטרופוליטן', 'Metropolitan Museum of Art', 40.7794, -73.9632, 'אמנות', 'מצרים, ואן גוך והגג בקיץ'),
    P('הליין', 'High Line', 40.7480, -74.0048, 'טבע', 'פארק על מסילת רכבת ישנה'),
    P('גרנד סנטרל', 'Grand Central Terminal', 40.7527, -73.9772, 'היסטוריה', 'התקרה הכחולה עם הכוכבים'),
  ] },
  { names: ['טוקיו', 'tokyo', 'יפן'], city: 'Tokyo', places: [
    P('סנסו-ג׳י', 'Sensō-ji', 35.7148, 139.7967, 'היסטוריה', 'המקדש העתיק של טוקיו באסקוסה'),
    P('מעבר החצייה בשיבויה', 'Shibuya Crossing', 35.6595, 139.7005, 'עיר', 'אלפי אנשים חוצים בבת אחת'),
    P('מקדש מייג׳י', 'Meiji Shrine', 35.6764, 139.6993, 'היסטוריה', 'יער שקט באמצע העיר'),
    P('טוקיו סקייטרי', 'Tokyo Skytree', 35.7101, 139.8107, 'נוף', 'העיר עד הר פוג׳י ביום בהיר'),
    P('שינג׳וקו גיואן', 'Shinjuku Gyoen', 35.6852, 139.7100, 'טבע', 'גן יפני, בעונה של הדובדבנים'),
    P('מגדל טוקיו', 'Tokyo Tower', 35.6586, 139.7454, 'נוף', 'אדום ולבן, ומואר בלילה'),
    P('אקיהברה', 'Akihabara', 35.6984, 139.7731, 'קניות', 'אנימה, גאדג׳טים וארקיידים'),
    P('פארק אואנו', 'Ueno Park', 35.7148, 139.7734, 'טבע', 'מוזיאונים, אגם ודובדבנים'),
  ] },
  { names: ['דובאי', 'dubai', 'איחוד האמירויות'], city: 'Dubai', places: [
    P('בורג׳ ח׳ליפה', 'Burj Khalifa', 25.1972, 55.2744, 'נוף', 'הבניין הגבוה בעולם, בשקיעה'),
    P('בורג׳ אל ערב', 'Burj Al Arab', 25.1412, 55.1853, 'אטרקציה', 'המפרש על המים'),
    P('פאלם ג׳ומיירה', 'Palm Jumeirah', 25.1124, 55.1390, 'ים', 'האי בצורת דקל'),
    P('מוזיאון העתיד', 'Museum of the Future', 25.2192, 55.2819, 'תרבות', 'הבניין עם הכתב הערבי'),
    P('מסגרת דובאי', 'Dubai Frame', 25.2350, 55.3004, 'נוף', 'דובאי הישנה מצד אחד, החדשה מהשני'),
    P('שוק הזהב', 'Gold Souk', 25.2705, 55.2972, 'קניות', 'חלונות של זהב בדובאי הישנה'),
    P('דובאי מרינה', 'Dubai Marina', 25.0805, 55.1403, 'עיר', 'טיילת בין המגדלים והיאכטות'),
  ] },
  { names: ['תאילנד', 'thailand', 'בנגקוק', 'bangkok'], city: 'Thailand', places: [
    P('הארמון הגדול', 'Grand Palace', 13.7500, 100.4913, 'היסטוריה', 'זהב, אריחים ובודהה האזמרגד'),
    P('וואט ארון', 'Wat Arun', 13.7437, 100.4889, 'היסטוריה', 'מקדש השחר על נהר הצ׳או פראיה'),
    P('וואט פו', 'Wat Pho', 13.7465, 100.4927, 'היסטוריה', 'הבודהה השוכב באורך 46 מטר'),
    P('איי פי פי', 'Phi Phi Islands', 7.7407, 98.7784, 'ים', 'מים טורקיז וצוקים מעל המפרץ'),
    P('ריילי', 'Railay Beach', 8.0119, 98.8380, 'ים', 'חוף שמגיעים אליו רק בסירה'),
    P('שוק צ׳טוצ׳אק', 'Chatuchak Weekend Market', 13.7999, 100.5502, 'קניות', 'אלפי דוכנים בסוף שבוע אחד'),
    P('הפארק ההיסטורי של איוטאיה', 'Ayutthaya Historical Park', 14.3550, 100.5585, 'היסטוריה', 'הבירה העתיקה, שעה מבנגקוק'),
    P('דוי סוטפ', 'Wat Phra That Doi Suthep', 18.8050, 98.9216, 'נוף', 'המקדש על ההר מעל צ׳יאנג מאי'),
  ] },
];

const norm = (s) => String(s || '').trim().toLowerCase().replace(/[׳']/g, '׳');
function deckFor(name) {
  const n = norm(name);
  if (!n) return null;
  return DECKS.find((d) => d.names.some((x) => norm(x) === n)) || null;
}

// ---- any other destination: Wikidata's sights near it ----
const KIND_HE = {
  Q33506: ['מוזיאון', 'תרבות'], Q207694: ['מוזיאון לאמנות', 'אמנות'], Q2977: ['קתדרלה', 'היסטוריה'],
  Q16970: ['כנסייה', 'היסטוריה'], Q16560: ['ארמון', 'היסטוריה'], Q23413: ['טירה', 'היסטוריה'],
  Q57821: ['מבצר', 'היסטוריה'], Q1785071: ['מבצר', 'היסטוריה'], Q174782: ['כיכר', 'עיר'], Q22698: ['פארק', 'טבע'],
  Q12280: ['גשר', 'נוף'], Q37654: ['שוק', 'קניות'], Q40080: ['חוף', 'ים'], Q44539: ['מקדש', 'היסטוריה'],
  Q32815: ['מסגד', 'היסטוריה'], Q44613: ['מנזר', 'היסטוריה'], Q839954: ['אתר ארכאולוגי', 'היסטוריה'],
  Q4989906: ['אנדרטה', 'היסטוריה'], Q1440300: ['מגדל תצפית', 'נוף'], Q12518: ['מגדל', 'נוף'],
  Q15243209: ['רובע היסטורי', 'עיר'], Q34038: ['מפל', 'טבע'], Q9259: ['אתר מורשת עולמית', 'היסטוריה'],
  Q570116: ['אטרקציה', 'אטרקציה'], Q1081138: ['אתר היסטורי', 'היסטוריה'], Q34627: ['בית כנסת', 'היסטוריה'],
  Q845945: ['מקדש שינטו', 'היסטוריה'], Q5393308: ['מקדש בודהיסטי', 'היסטוריה'], Q46169: ['פארק לאומי', 'טבע'],
  Q167346: ['גן בוטני', 'טבע'], Q483453: ['מזרקה', 'אטרקציה'], Q23397: ['אגם', 'טבע'], Q160742: ['מנזר', 'היסטוריה'],
  // the country's own wonders, which no city deck holds (Dec 16: a Bolivia trip had no
  // deck at all, and Uyuni is a salt pan, not a museum)
  Q935277: ['מישור מלח', 'טבע'], Q35666: ['קרחון', 'טבע'], Q8514: ['מדבר', 'טבע'], Q8072: ['הר געש', 'נוף'],
  Q8502: ['הר', 'נוף'], Q150784: ['קניון', 'נוף'], Q23442: ['אי', 'ים'],
  Q35509: ['מערה', 'טבע'], Q179700: ['פסל', 'אטרקציה'],
};
const UA = { 'User-Agent': 'TRIPMAKER/1.0 (https://tripmaker.co.il; destination sights)', Accept: 'application/json' };
async function getJson(url) {
  try {
    const res = await fetch(url, { headers: UA, signal: AbortSignal.timeout(7000) });
    return res.ok ? await res.json() : null;
  } catch { return null; }
}
const NEAR_KM = 15;
const SCOPE = 'swipe_deck.v1';

// where: { lat, lon } — sights within NEAR_KM of a city; { qid } — the best-known sights
// anywhere in a country (a whole-country destination has no one point: its centre is a
// jungle or a salt flat, and 15 km around it held nothing, so the deck never came)
async function wikidataSights(where) {
  const kinds = Object.keys(KIND_HE).map((q) => `P31=${q}`).join('|');
  const scope = where.qid ? `haswbstatement:P17=${where.qid}` : `nearcoord:${NEAR_KM}km,${where.lat},${where.lon}`;
  const q = `haswbstatement:P18 haswbstatement:${kinds} ${scope}`;
  const s = await getJson('https://www.wikidata.org/w/api.php?action=query&format=json&list=search&srprop=&srlimit=50'
    + `&srsort=incoming_links_desc&srsearch=${encodeURIComponent(q)}`);
  const ids = ((s && s.query && s.query.search) || []).map((h) => h.title).filter((t) => /^Q\d+$/.test(t));
  if (!ids.length) return [];
  const e = await getJson('https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=claims|labels|descriptions|sitelinks'
    + `&languages=he|en&ids=${ids.join('|')}`);
  const rows = Object.values((e && e.entities) || {}).map((it) => {
    const claim = (pid) => { const c = ((it.claims || {})[pid] || [])[0]; return c && c.mainsnak && c.mainsnak.datavalue ? c.mainsnak.datavalue.value : null; };
    const kind = ((it.claims || {}).P31 || []).map((c) => c.mainsnak && c.mainsnak.datavalue && c.mainsnak.datavalue.value.id).find((k) => KIND_HE[k]);
    const links = it.sitelinks || {};
    const he = (it.labels && it.labels.he && it.labels.he.value) || (links.hewiki && links.hewiki.title.replace(/ \(.*\)$/, ''));
    const en = it.labels && it.labels.en && it.labels.en.value;
    const p625 = claim('P625');
    const desc = it.descriptions && it.descriptions.he && it.descriptions.he.value;
    return {
      file: claim('P18'), kind, he, en, n: Object.keys(links).length, enwiki: !!links.enwiki,
      lat: p625 && p625.latitude, lon: p625 && p625.longitude, desc: desc && desc.length <= 60 ? desc : null,
    };
  }).filter((r) => r.file && r.kind && (r.he || r.en) && r.enwiki && typeof r.lat === 'number');
  rows.sort((a, b) => b.n - a.n);
  const top = rows.slice(0, 10);
  const out = [];
  for (const r of top) {
    const ph = await commonsFile(r.file).catch(() => null);
    if (!ph || ph.error || (ph.w && ph.w < 700)) continue;
    const [kindHe, cat] = KIND_HE[r.kind];
    out.push({ t: r.he || r.en, en: r.en || r.he, lat: r.lat, lon: r.lon, cat, line: r.desc || kindHe, photo: ph });
  }
  return out;
}

async function genericDeck(lat, lon) {
  const key = `${(+lat).toFixed(2)},${(+lon).toFixed(2)}`;
  const hit = await cacheGet(SCOPE, key);
  if (hit && hit.value) return hit.value;
  return once(`${SCOPE}|${key}`, async () => {
    const cards = await wikidataSights({ lat, lon });
    if (cards.length >= 4) await cacheSet(SCOPE, key, cards);
    return cards;
  });
}

// a destination that is a country: its name is the country's own ("בוליביה", or the
// country field says the same), as the index and the creation chat save it
function countryCode(d) {
  const name = String(d.name || '').trim();
  const cc = COUNTRIES.ccByName(name);
  if (!cc) return null;
  if (d.country && COUNTRIES.ccByName(d.country) !== cc) return null;
  return cc.toUpperCase();
}

async function countryDeck(cc) {
  const key = `cc2:${cc}`;
  const hit = await cacheGet(SCOPE, key);
  if (hit && hit.value) return hit.value;
  return once(`${SCOPE}|${key}`, async () => {
    const s = await getJson('https://www.wikidata.org/w/api.php?action=query&format=json&list=search&srprop=&srlimit=1'
      + `&srsort=incoming_links_desc&srsearch=${encodeURIComponent(`haswbstatement:P297=${cc}`)}`);
    const qid = ((s && s.query && s.query.search) || []).map((h) => h.title).find((t) => /^Q\d+$/.test(t));
    if (!qid) return [];
    const cards = await wikidataSights({ qid });
    if (cards.length >= 4) await cacheSet(SCOPE, key, cards);
    return cards;
  });
}

// one card as the page draws it
const card = (p, city) => ({
  t: p.t, q: `${p.en}, ${city}`, lat: p.lat, lon: p.lon, cat: p.cat, line: p.line,
  img: p.photo.large || p.photo.url, credit: p.photo.credit || null,
});

// The deck for a trip's destinations ([{name, lat, lon}]), interleaved when there are
// several. Curated places whose photo is still being looked up come back as `pending`.
async function deckForTrip(dests, { deadlineMs = 7000 } = {}) {
  // each destination lands on its own: a slow one doesn't hold back the deck of another
  const lists = [];
  let open = 0;
  // a long trip names many countries; every one gets its turn in the deck (Dec 16: the
  // fourth to sixth countries of a South America trip were never asked)
  const jobs = (dests || []).slice(0, 6).map(async (d, n) => {
    const deck = deckFor(d.name);
    if (deck) {
      const out = [];
      await Promise.all(deck.places.map(async (p, i) => {
        if (p.photo) { out[i] = card(p, deck.city); return; }
        open++;
        const ph = await stopPhoto({ placeQuery: `${p.en}, ${deck.city}`, lat: p.lat, lon: p.lon, spend: false }).catch(() => null);
        open--;
        if (ph && ph.url && !(ph.w && ph.w < 700)) out[i] = card({ ...p, photo: ph }, deck.city);
      }));
      lists[n] = out.filter(Boolean);
      return;
    }
    const cc = countryCode(d);
    if (cc) { lists[n] = (await countryDeck(cc).catch(() => [])).map((p) => card(p, d.name || '')); return; }
    if (typeof d.lat !== 'number' || typeof d.lon !== 'number') { lists[n] = []; return; }
    lists[n] = (await genericDeck(d.lat, d.lon).catch(() => [])).map((p) => card(p, d.name || ''));
  });
  await Promise.race([Promise.all(jobs), new Promise((ok) => { setTimeout(ok, deadlineMs); })]);
  const done = lists.filter(Boolean);
  const cards = [];
  // one place, one card: a lake or a range that two countries share came once per
  // country (Dec 16: the Andes five times in a South America deck)
  const seen = new Set();
  for (let i = 0; cards.length < 14 && done.some((l) => l[i]); i++) {
    for (const l of done) {
      if (!l[i] || cards.length >= 14 || seen.has(l[i].t)) continue;
      seen.add(l[i].t);
      cards.push(l[i]);
    }
  }
  return { cards, pending: done.length < jobs.length || open > 0 };
}

module.exports = { deckForTrip, deckFor, DECKS, _test: { wikidataSights, card, countryCode } };
