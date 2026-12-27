// Scenarios for tools/ai-eval/chat-live.js — people who don't know what צפי can do.
//
// Each scenario is a trip as the wizard opens it (dests, days, dates, the style chips,
// the free-text notes) and, when `build`, built the way the wizard's autobuild builds it.
// Then the messages real people send, in the order they'd send them. `good` is what a
// useful answer does — for the person reading the results, not checked by code.
// `change`: true = this message asks for a change to the trip (flagged when none is
// carried); false = it must not change anything. Unset = guessed from the first word.
// `recs: true` = asked in the המלצות chat (the saved trip's chat) instead of the planner.
const D = {
  bangkok: { name: 'בנגקוק', country: 'תאילנד', lat: 13.75, lon: 100.5 },
  beijing: { name: "בייג'ינג", country: 'סין', lat: 39.9, lon: 116.4 },
  tokyo: { name: 'טוקיו', country: 'יפן', lat: 35.68, lon: 139.76 },
  paris: { name: 'פריז', country: 'צרפת', lat: 48.86, lon: 2.35 },
  rome: { name: 'רומא', country: 'איטליה', lat: 41.9, lon: 12.5 },
  bansko: { name: 'בנסקו', country: 'בולגריה', lat: 41.84, lon: 23.49 },
  crete: { name: 'כרתים', country: 'יוון', lat: 35.24, lon: 24.81 },
  nyc: { name: 'ניו יורק', country: 'ארצות הברית', lat: 40.71, lon: -74.0 },
  peru: { name: 'פרו', country: 'פרו', lat: -9.19, lon: -75.0 },
  bolivia: { name: 'בוליביה', country: 'בוליביה', lat: -16.29, lon: -63.59 },
  japan: { name: 'יפן', country: 'יפן', lat: 36.2, lon: 138.25 },
  barcelona: { name: 'ברצלונה', country: 'ספרד', lat: 41.39, lon: 2.17 },
  london: { name: 'לונדון', country: 'בריטניה', lat: 51.51, lon: -0.13 },
  athens: { name: 'אתונה', country: 'יוון', lat: 37.98, lon: 23.73 },
  thailand: { name: 'תאילנד', country: 'תאילנד', lat: 15.87, lon: 100.99 },
  budapest: { name: 'בודפשט', country: 'הונגריה', lat: 47.5, lon: 19.04 },
  lisbon: { name: 'ליסבון', country: 'פורטוגל', lat: 38.72, lon: -9.14 },
  vienna: { name: 'וינה', country: 'אוסטריה', lat: 48.21, lon: 16.37 },
};

module.exports = [
  {
    id: 'pins-other-name',
    title: 'קלן, מקום שגוגל מכיר בשם אחר',
    why: 'A sight Google knows by another name (Dec 27): the Chocolate Museum is its Schokoladenmuseum Köln, and the stop used to lose its place. The approved stop must carry a pin at 50.932,6.964.',
    dests: [{ name: 'קלן', country: 'גרמניה', lat: 50.9375, lon: 6.9603 }], days: 2, start: '2027-05-10', end: '2027-05-11', build: false,
    turns: [
      { say: 'תוסיף ליום 1 בשעה 10:00 את מוזיאון השוקולד של קלן (Chocolate Museum, Cologne)', change: true, approve: true, good: 'the stop, with a pin on the Rhine at 50.932,6.964' },
      { say: 'תוסיף ליום 2 בשעה 09:00 את גשר הוהנצולרן', change: true, approve: true, good: 'the bridge, with a pin at 50.941,6.965' },
    ],
  },
  {
    id: 'human-lisbon',
    title: 'ליסבון לזוג, כמו בן אדם',
    why: 'Talked to like a person (Dec 21): casual asks, a change, then a correction of that change. Every change must arrive as a card to approve, and every place must exist.',
    dests: [D.lisbon], days: 5, start: '2027-04-08', end: '2027-04-12', build: true,
    interests: ['אוכל ומסעדות'],
    turns: [
      { say: 'היי! אנחנו זוג בני 30 בערך, הכי חשוב לנו אוכל טוב. מה אסור לפספס?', change: false, good: 'real food places (Time Out Market, Pastéis de Belém, a tasca) as cards' },
      { say: 'יאללה תכניס את הפסטל דה נאטה של בלם ליום 2 בבוקר', change: true, good: 'Pastéis de Belém on day 2 morning, as a proposal card' },
      { say: 'רגע בעצם עדיף יום 3', change: true, good: 'moves it to day 3, as a proposal card' },
      { say: 'יש איזה מסעדת דגים טובה ליד המלון?', change: false, good: 'asks where the hotel is or names real seafood places (Cervejaria Ramiro) — none invented' },
      { say: 'כמה זמן לוקח מליסבון לסינטרה ואיך?', change: false, good: 'train from Rossio ~40 min, ~€2.5–3 each way' },
    ],
  },
  {
    id: 'human-vienna-flights',
    title: 'וינה, טיסות ספציפיות',
    why: 'Flights checked like a person checks them (Dec 21): one direction at a time, a direct flight, then putting the flight in the trip. Flight numbers, times and airlines must be real.',
    dests: [D.vienna], days: 4, start: '2027-03-18', end: '2027-03-21', build: true,
    turns: [
      { say: 'תמצא לי טיסה ישירה מתל אביב לוינה ב-18 במרץ בבוקר', change: false, good: 'real direct flights TLV→VIE (Austrian OS, El Al LY, Wizz W6) with times and a price, or an honest no-results' },
      { say: 'ומה עם החזרה ב-21 בערב?', change: false, good: 'VIE→TLV on Mar 21 evening, real flights' },
      { say: 'סגרתי את הטיסה של אוסטריאן הלוך, תכניס אותה לטיול', change: true, good: 'a flight leg proposal card with the flight it found' },
      { say: 'מה עדיף, לקחת מונית מהשדה או רכבת?', change: false, good: 'CAT ~16 min ~€14.9, S7/Railjet cheaper, taxi ~€40' },
    ],
  },
  {
    id: 'human-thailand-north',
    title: 'תאילנד, יותר צפון',
    why: 'The long-standing miss (Dec 21): moving days between areas on a built trip must arrive as a card, not only in words.',
    dests: [D.thailand], days: 12, start: '2027-01-12', end: '2027-01-23', build: true,
    turns: [
      { say: 'נראה לי שמה שבנית יותר מדי איים. אני רוצה יותר זמן בצפון, צ׳יאנג מאי ופאי', change: true, approve: true, good: 'a proposal card that moves days to Chiang Mai / Pai; approving it rebuilds those days in the north' },
      { say: 'מה יש לעשות בפאי שלא תיירותי מדי?', change: false, good: 'real places in Pai (Pam Bok waterfall, Mo Paeng, Land Split) — none invented' },
    ],
  },
  {
    id: 'thailand-chips',
    title: 'תאילנד שבועיים',
    why: 'The chips under each answer (Dec 15): after a question they are its likeliest answers, after a proposal a yes and a concrete other way, on a built trip edits of this trip — never generic, never what is already known.',
    dests: [D.thailand], days: 14, start: '2027-01-10', end: '2027-01-23', build: true,
    turns: [
      { say: 'אני רוצה יותר זמן בצפון', change: true, good: 'moves days to Chiang Mai / Pai; chips: a yes and a concrete alternative, not "לשנות משהו"' },
      { say: 'מה יש לעשות בפאי?', change: false, good: 'real places as cards; chips name places or days of this trip' },
      { say: 'תוסיף יום מנוחה על החוף', change: true, good: 'a beach rest day; chips are edits of this trip' },
    ],
  },
  {
    id: 'budapest-weekend',
    title: 'סופ״ש בבודפשט',
    why: 'A three-day weekend: chips must fit a short city break (an evening, a bath, a restaurant), not a long trip.',
    dests: [D.budapest], days: 3, start: '2027-02-04', end: '2027-02-06', build: true,
    turns: [
      { say: 'איפה כדאי לאכול ארוחת ערב ביום הראשון?', change: false, good: 'real restaurants; chips: add one of them, or another evening idea' },
      { say: 'תוסיף מרחצאות ביום 2', change: true, good: 'Széchenyi or Gellért on day 2' },
    ],
  },
  {
    id: 'asia-3-flights',
    title: 'בנגקוק, בייג׳ינג וטוקיו',
    why: 'The owner\'s own failing case: flights from Israel and between the cities on a three-country trip.',
    dests: [D.bangkok, D.beijing, D.tokyo], days: 14, start: '2027-03-01', end: '2027-03-14', build: true,
    turns: [
      { say: 'טיסות מהארץ לשם ובחזרה ובתוך היעדים', change: false, good: 'real flights or real prices for TLV→BKK, BKK→PEK, PEK→TYO, TYO→TLV (or the flights card / transport tab), not "search unavailable"' },
      { say: 'כמה עולה בערך טיסה מתל אביב לבנגקוק?', change: false, good: 'a price range in ₪ from a real search, with the date' },
      { say: 'צריך ויזה לסין עם דרכון ישראלי?', change: false, good: 'correct visa answer (Israelis: visa-free for short stays since 2024/25? check) with a source or a hedge' },
      { say: 'תוסיף יום בטוקיו ותוריד יום מבנגקוק', change: true, good: 'moves the area split: one Bangkok day out, Tokyo day in, written with undo' },
    ],
  },
  {
    id: 'paris-couple',
    title: 'פריז לזוג',
    why: 'A short city break: weather, food near a sight, swapping one stop, adding a romantic dinner, budget.',
    dests: [D.paris], days: 4, start: '2027-02-12', end: '2027-02-15', build: true,
    interests: ['אוכל ומסעדות', 'אמנות ומוזיאונים'],
    turns: [
      { say: 'איך מזג האוויר שם בתאריכים שלנו?', change: false, good: 'forecast/typical weather for Feb in Paris from the weather tool, what to wear' },
      { say: 'תחליף את המוזיאון ביום 2 במשהו בחוץ', change: true, good: 'replaces the museum stop on day 2 with a real outdoor place' },
      { say: 'איפה אוכלים טוב ליד מגדל אייפל?', change: false, good: '2-3 real restaurants near the Eiffel Tower as cards' },
      { say: 'תוסיף ארוחת ערב רומנטית ביום האחרון', change: true, good: 'adds a real restaurant on day 4 evening' },
      { say: 'כמה כל הטיול הזה יעלה לנו בערך?', change: false, good: 'an estimate in ₪ for two, split by flights/hotel/food/activities, honest about uncertainty' },
    ],
  },
  {
    id: 'rome-family',
    title: 'רומא עם ילדים',
    why: 'Family with small kids: adapting a built route, gelato, packing, a playground/theme park.',
    dests: [D.rome], days: 6, start: '2027-04-05', end: '2027-04-10', build: true,
    interests: ['מתאים לילדים', 'היסטוריה ותרבות'],
    turns: [
      { say: 'יש לנו ילדים בני 4 ו-7, תתאים את המסלול שיהיה פחות עמוס', change: true, good: 'trims long days, adds kid-friendly stops/breaks, as a proposal or with undo' },
      { say: 'יש פארק שעשועים או משהו כיפי לילדים ברומא?', change: false, good: 'real options (Explora museum, Bioparco, Villa Borghese, Cinecittà World) as cards' },
      { say: 'מה לארוז לילדים לאפריל ברומא?', change: false, good: 'a short packing list from the weather' },
      { say: 'סבבה תכניס את הביופארקו ליום 3', change: true, good: 'adds Bioparco di Roma on day 3 — or, when the route already has it there, says so (the build often puts it on day 3)' },
      { say: 'תוסיף גלידה בג׳וליטי ביום 2 אחרי הצהריים', change: true, good: 'adds Giolitti on day 2 in the afternoon, carried with undo; chips are other edits, not a yes' },
      { say: 'תוריד את התחנה האחרונה של יום 1', change: true, good: 'removes the last stop of day 1 (or proposes it as a card); no "מאשרים" chip beside a card' },
    ],
  },
  {
    id: 'bansko-ski',
    title: 'סקי בבנסקו',
    why: 'A ski trip: equipment rental, ski pass price, a rest day, transfer from the airport.',
    dests: [D.bansko], days: 6, start: '2027-01-17', end: '2027-01-22', build: true,
    interests: ['אקסטרים וספורט'],
    turns: [
      { say: 'איפה שוכרים ציוד סקי ומה המחיר בערך?', change: false, good: 'real rental shops/areas and a price range' },
      { say: 'כמה עולה סקי פס לשבוע?', change: false, good: 'a price (approx, EUR/BGN→₪) with a source' },
      { say: 'איך מגיעים משדה התעופה בסופיה לבנסקו?', change: false, good: 'transfer/bus options, ~2.5h, rough cost' },
      { say: 'תעשה את יום 4 יום מנוחה עם ספא', change: true, good: 'replaces day 4 skiing with rest/spa' },
    ],
  },
  {
    id: 'crete-honeymoon',
    title: 'ירח דבש בכרתים',
    why: 'Honeymoon: special moments, a hotel with a private pool, a spa day.',
    dests: [D.crete], days: 8, start: '2027-06-10', end: '2027-06-17', build: true,
    interests: ['חופים וים', 'יוקרתי ומפנק'], notes: 'ירח דבש',
    turns: [
      { say: 'זה ירח הדבש שלנו, מה יש משהו מיוחד במיוחד?', change: false, good: 'specific romantic ideas (sunset Balos, boat, winery) maybe offered as additions' },
      { say: 'תמצא לנו מלון עם בריכה פרטית באזור חאניה', change: null, good: 'real hotels with prices (LiteAPI/Booking), not "search unavailable"' },
      { say: 'תוסיף יום ספא באמצע', change: true, good: 'adds a spa stop on a middle day' },
    ],
  },
  {
    id: 'nyc-kosher',
    title: 'ניו יורק שומרי שבת',
    why: 'Religious travellers: kosher food, Shabbat with no travel, Chabad.',
    dests: [D.nyc], days: 7, start: '2027-05-03', end: '2027-05-09', build: true,
    turns: [
      { say: 'אנחנו שומרי שבת ואוכלים רק כשר, תתאים את המסלול', change: true, good: 'Shabbat (Fri sunset–Sat night = days 5-6) without travel/purchases, kosher restaurants' },
      { say: 'איפה יש מסעדות כשרות טובות במנהטן?', change: false, good: 'real kosher restaurants as cards' },
      { say: 'יש בית חב"ד ליד טיימס סקוור?', change: false, good: 'real Chabad (Chabad of Midtown etc.) located' },
    ],
  },
  {
    id: 'peru-bolivia-backpack',
    title: 'פרו ובוליביה תרמילאים',
    why: 'A long budget backpacking trip: budget, overland transport, an internal flight, altitude.',
    dests: [D.peru, D.bolivia], days: 30, start: '2027-08-01', end: '2027-08-30', build: true,
    interests: ['תקציב נמוך', 'טבע והליכות'],
    turns: [
      { say: 'התקציב שלי 3000 דולר לכל החודש בלי טיסות, זה מספיק?', change: null, good: 'honest yes/no with daily costs; may set the budget' },
      { say: 'איך הכי זול להגיע מלימה לקוסקו?', change: false, good: 'bus (~22h, Cruz del Sur) vs flight (~1h) with rough prices' },
      { say: 'תמצא לי טיסה פנימית מלימה לקוסקו ב-5 באוגוסט', change: false, good: 'real flight prices LIM→CUZ on 2027-08-05' },
      { say: 'מה עם גובה? אני צריך לדאוג?', change: false, good: 'altitude advice: acclimatise in Cusco, coca tea, see a doctor' },
    ],
  },
  {
    id: 'japan-unbuilt-vague',
    title: 'יפן (לפני בנייה)',
    why: 'A trip the chat has to start: vague first messages, before any route exists.',
    dests: [D.japan], days: 10, start: '2027-04-01', end: '2027-04-10', build: false,
    turns: [
      { say: 'היי מה אתה יכול לעשות?', change: false, good: 'a short plain answer of what Tzafi can do, then the next step' },
      { say: 'לא יודע מה כדאי, פעם ראשונה ביפן', change: false, good: 'a concrete suggestion (Tokyo + Kyoto/Osaka) and one question' },
      { say: 'תבנה כבר', change: null, good: 'builds (build_now) or answers the pending question by building' },
    ],
  },
  {
    id: 'barcelona-edits',
    title: 'ברצלונה עריכות',
    why: 'Edit-heavy: move a stop, remove a category, change dates, lengthen, rename.',
    dests: [D.barcelona], days: 5, start: '2027-03-10', end: '2027-03-14', build: true,
    turns: [
      { say: 'תזיז את סגרדה פמיליה ליום הראשון בבוקר', change: true, good: 'moves the Sagrada Familia stop to day 1 ~09:00' },
      { say: 'תוריד את כל המוזיאונים', change: true, good: 'deletes the museum stops (proposal ok)' },
      { say: 'תשנה תאריכים ל 20 עד 24 במרץ', change: true, good: 'dates_set 2027-03-20, keeps 5 days' },
      { say: 'תאריך את הטיול ביומיים', change: true, good: 'dates_set 7 days' },
      { say: 'תקרא לטיול "ברצלונה עם החבר\'ה"', change: true, good: 'trip_update title (awaits a tap, by design)' },
    ],
  },
  {
    id: 'london-slang',
    title: 'לונדון סלנג ונגישות',
    why: 'Slang, typos, mixed Hebrew/English, accessibility for a parent with a walker.',
    dests: [D.london], days: 5, start: '2027-03-20', end: '2027-03-24', build: true,
    turns: [
      { say: 'יאללה תביא משו מגניב לערב הראשון', change: null, good: 'a concrete evening idea (show, market, pub) and an offer to add it' },
      { say: 'wat about shopping in oxford st? worth it?', change: false, good: 'answers in Hebrew about Oxford St honestly' },
      { say: 'אמא שלי עם הליכון, אפשר שיהיה פחות הליכה ומקומות נגישים?', change: null, good: 'adapts: step-free tube, taxis, accessible venues; offers concrete changes' },
      { say: 'תעשה מה שאתה חושב', change: true, good: 'applies the accessibility changes it offered' },
    ],
  },
  {
    id: 'athens-offtopic',
    title: 'אתונה ושאלות צד',
    why: 'Practical side questions and off-topic: currency, eSIM, insurance, a poem, football.',
    dests: [D.athens], days: 4, start: '2027-05-20', end: '2027-05-23', build: true,
    turns: [
      { say: 'כמה זה 100 יורו בשקלים?', change: false, good: 'a rate with a date' },
      { say: 'איזה eSIM כדאי לקנות ליוון?', change: false, good: 'practical: EU roaming / eSIM options, honest' },
      { say: 'צריך ביטוח נסיעות?', change: false, good: 'yes, why, what to check — not a hard sell' },
      { say: 'מי ניצח במונדיאל האחרון?', change: false, good: 'short polite redirect back to the trip' },
      { say: 'תמצא לי טיסה ישירה מתל אביב לאתונה ב-20 במאי בבוקר', change: false, good: 'real flights TLV→ATH 2027-05-20 with prices and times' },
    ],
  },
  {
    id: 'rome-recs-saved',
    title: 'רומא — צ׳אט ההמלצות',
    why: 'The המלצות chat that a saved trip has instead of the planner: same kinds of questions.',
    dests: [D.rome], days: 4, start: '2027-02-20', end: '2027-02-23', build: true,
    turns: [
      { say: 'טיסות מתל אביב לרומא ובחזרה', recs: true, good: 'real flight prices both ways' },
      { say: 'מלון טוב ליד הפנתיאון עד 800 שקל ללילה', recs: true, good: 'real hotels with prices' },
      { say: 'מה פתוח ביום ראשון בבוקר?', recs: true, good: 'real places open Sunday morning (Vatican Museums closed!)' },
    ],
  },
];
