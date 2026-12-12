// The Reels make-reel.js films. Each: `start` (the page open before filming begins),
// `beats` (see make-reel.js) and `caption`. Rules as for the slides: a hook a person
// in Israel knows, the real app on screen, no prices or opening hours, one action at
// the end. What the research said (Dec 12 2026, sources in the strategy doc): the hook
// is big on screen from the first frame over the moving app, not a slow title card;
// 12 to 16 seconds; the end is short so the reel loops back to the hook; the caption
// asks people to send it, because sends reach people who don't follow yet.
const SITE = 'tripmaker.co.il';
const hook = (say, hi, ms, doIt) => ({ say, hi, big: true, ms, do: doIt });
const end = (title, hi, sub) => ({ card: { title, hi, sub, url: SITE }, ms: 1900 });

module.exports = {
  'where-to-fly-january': {
    start: '/where-to-fly/january',
    beats: [
      hook('עוד לא החלטתם לאן טסים בינואר?', 'בינואר', 1900, [{ glide: { by: 160, ms: 1700 } }]),
      { say: 'חם ורחוק: המזרח בעונה היבשה', hi: 'חם ורחוק', ms: 3000,
        do: [{ glide: { to: 'section.guide-sec:nth-of-type(1)', offset: 120, ms: 1000 } }, { glide: { by: 300, ms: 1700 } }] },
      { say: 'שלג: בנסקו וגאורגיה, ממש קרוב', hi: 'שלג', ms: 2700,
        do: [{ glide: { to: 'section.guide-sec:nth-of-type(2)', offset: 120, ms: 1000 } }, { glide: { by: 220, ms: 1400 } }] },
      { say: 'שמש בלי טיסה ארוכה', hi: 'שמש', ms: 2200,
        do: [{ glide: { to: 'section.guide-sec:nth-of-type(3)', offset: 120, ms: 1000 } }] },
      { say: 'לוחצים על יעד, ומקבלים מסלול', hi: 'מסלול', ms: 3200,
        do: [{ glide: { to: 'section.guide-sec:nth-of-type(1)', offset: 120, ms: 700 } }, { tap: 'section.guide-sec:nth-of-type(1) .dest-card' }, { glide: { by: 480, ms: 1500 } }] },
      end('ינואר כבר כאן', 'ינואר', 'כל היעדים לינואר, בחינם ובעברית'),
    ],
    caption: [
      'לאן טסים בינואר? 3 כיוונים 👇',
      '',
      '🌴 חם ורחוק: תאילנד, סרי לנקה והפיליפינים בעונה היבשה',
      '⛷️ שלג קרוב: בנסקו וגאורגיה',
      '☀️ שמש בלי טיסה ארוכה: דובאי וטנריף',
      '',
      `כל היעדים לינואר, וכל אחד עם מסלול יום אחרי יום: ${SITE}`,
      '',
      'שלחו למי שעוד לא סגר טיסה לינואר 👇',
      '',
      '#לאןלטוס #טיול #ינואר #תכנוןטיול',
    ].join('\n'),
  },

  'japan-15-days': {
    start: '/itineraries/135/open',
    beats: [
      hook('17 טאבים פתוחים על יפן?', '17 טאבים', 1900, [{ glide: { by: 140, ms: 1700 } }]),
      { say: 'סוגרים את כולם. 15 ימים, יום אחרי יום', hi: 'יום אחרי יום', ms: 4600,
        do: [{ glide: { to: '#days-container', offset: 150, ms: 900 } }, { tapIf: '.cal-seg button[data-v="day"]' }, { glide: { by: 520, ms: 2200 } }] },
      { say: 'וכל התחנות על מפה אחת', hi: 'מפה אחת', ms: 3600,
        do: [{ glide: { to: '.tt-panel[data-panel="map"]', offset: 190, ms: 700 } }, { tap: '.tt-panel[data-panel="map"] .tt-head' }, { wait: 1200 }] },
      end('יפן, מוכן לקחת', 'מוכן לקחת', 'בחינם, בעברית, בלי הרשמה'),
    ],
    caption: [
      '17 טאבים פתוחים על יפן, ועוד לא החלטתם איפה ישנים בקיוטו? 😅',
      '',
      'ב-TripMaker כותבים לאן, ומקבלים מסלול יום אחרי יום עם מפה. או לוקחים מסלול מוכן של מטיילים, כמו 15 הימים ביפן, ומשנים מה שרוצים.',
      '',
      `בחינם ובעברית: ${SITE}`,
      '',
      'שלחו למי שיש לו 17 טאבים פתוחים על יפן 👇',
      '',
      '#יפן #טיולביפן #טוקיו #תכנוןטיול',
    ].join('\n'),
  },

  'cyclades-summer': {
    start: '/itineraries/1/open',
    beats: [
      hook('מי שסוגר יוון בדצמבר, בוחר איים. השאר לוקחים מה שנשאר', 'בוחר איים', 2300, [{ glide: { by: 140, ms: 2000 } }]),
      { say: 'האיים, יום אחרי יום', hi: 'יום אחרי יום', ms: 4200,
        do: [{ glide: { to: '#days-container', offset: 150, ms: 900 } }, { tapIf: '.cal-seg button[data-v="day"]' }, { glide: { by: 480, ms: 2000 } }] },
      { say: 'כל התחנות על מפה אחת', hi: 'מפה אחת', ms: 3400,
        do: [{ glide: { to: '.tt-panel[data-panel="map"]', offset: 190, ms: 700 } }, { tap: '.tt-panel[data-panel="map"] .tt-head' }, { wait: 1200 }] },
      { say: 'שולחים לחבורה קוד אחד, וכולם בפנים', hi: 'כולם בפנים', ms: 2300 },
      end('הקיקלדים, מוכן לקחת', 'מוכן לקחת', 'בחינם, בעברית, בלי הרשמה'),
    ],
    caption: [
      'יוון בקיץ? מי שמתכנן עכשיו בוחר איים, לא מה שנשאר 🇬🇷',
      '',
      'מסלול קסם הקיקלדים מהגלריה של TripMaker: האיים יום אחרי יום, עם מפה. לוקחים כמו שהוא או משנים, ושולחים לחבורה קוד אחד.',
      '',
      `בחינם ובעברית: ${SITE}`,
      '',
      'שלחו למי שאתם טסים איתו ליוון 👇',
      '',
      '#יוון #סנטוריני #טיולביוון #תכנוןטיול',
    ].join('\n'),
  },
};
