// The Reels make-reel.js films. Each: `start` (the page open before filming begins),
// `beats` (see make-reel.js), `caption`, and `cleanup` when it makes a test trip.
//
// One story in all of them (Dec 12 2026, his words: "זה צריך להראות את הקסם של יצירת
// הטיול על ידי ai תשקיע באנימציות וקוהרנטיות"): a pain an Israeli traveller knows →
// one sentence typed on the home page → the live AI builds the trip (the real wait cut
// out with a soft dissolve, never sped up: his words Dec 12, "תוריד את החלק המואץ תעשה את
// זה יותר smooth וקוהרנטי בלי קפיצות"; the line after says how long it took) → the finished trip, day by day → "send it to the
// group" → the same end card. Same look, same order, same last line, so three reels
// read as one series.
//
// Rules as for the slides: a hook a person in Israel knows, the real app on screen, no
// prices or opening hours, plain spoken Hebrew, one action at the end. Research (Dec 12
// 2026, sources in the strategy doc): the hook is big on screen from the first frame;
// about half watch without sound, so every step is said on screen; the caption asks
// people to send it, because sends reach people who don't follow yet.
const SITE = 'tripmaker.co.il';
const hook = (say, hi, ms) => ({ say, hi, big: true, ms });
const END = { card: { title: 'כותבים משפט, מקבלים טיול', hi: 'מקבלים טיול', sub: 'בחינם, בעברית, בלי הרשמה', url: SITE }, ms: 2000 };

// the live flow, the same in every reel: only the words and the sentence change
function aiReel({ hook: h, sentence, days, who = 'זוג', built, share, caption }) {
  return {
    start: '/',
    cleanup: true, // a guest test trip of its own browser: deleted at the end, whatever happened
    beats: [
      h,
      { say: 'כותבים במשפט אחד מה בא לכם', hi: 'משפט אחד', ms: 700,
        do: [{ type: { into: '#search-input', text: sentence, delay: 55 } }, { wait: 450 }, { tap: '#hx-go' }] },
      // the sentence lands in the chat with צפי (/plan, plan-chat.js): he takes what it says
      // and asks only what is missing, one widget at a time. The wait for the AI is cut out
      // (a breath of it stays), the taps on his chips are real time, never sped up.
      { say: 'צפי שואל רק מה שחסר, עונים בלחיצה', hi: 'בלחיצה', ms: 1200,
        do: [{ cut: true }, { keep: 0.9 }, { waitFor: { url: '/plan', sel: '.pc-log >> text=קלטתי', timeout: 45000 } }, { waitFor: { sel: '.pc-w', timeout: 20000 } },
          { idle: 20000 }, { wait: 1500 }, { cut: false },
          // (the page shows its old date picker for a moment before the chat takes over: the film
          // starts only once צפי has said what he caught and asked his first question)
          // quick taps: his chips animate in, and Playwright's wait for a still element ran past
          // the widget's own life (Dec 12 Greece/January: the dot hung over a chip for 4s).
          // each chip only where his question asks it (a sentence with a month has no "when"),
          // then the skip to his summary card, whatever is still open
          { tapIf: '.pc-w .pc-chips-top .pc-chip', quick: true }, { wait: 2000 },
          { tapIf: `.pc-w .pc-chip[data-v="${who}"]`, quick: true }, { wait: 2000 },
          { tapIf: '.pc-w .pc-chip[data-v="באמצע"]', quick: true }, { wait: 2000 },
          { tapIf: '.pc-w .pc-skip', quick: true }, { waitFor: { sel: '#ai-full', timeout: 25000 } }, { wait: 800 },
          { tap: '#ai-full', quick: true }, { mark: 'go' }] },
      // the boarding pass the planner prints while the trip is made: a few real seconds of it,
      // then the same cut runs on into the build
      { say: 'והטיול ממריא', hi: 'ממריא', ms: 600,
        do: [{ cut: true }, { keep: 2.4 }, { waitFor: { url: '/trip/', timeout: 60000 } }] },
      // the real build (half a minute to two): its own screen shows for a few seconds, the
      // rest is cut, and the film dissolves into the written days. The line after says how
      // long it really took.
      { say: 'ה-AI כותב את הימים, אחד אחד', hi: 'ה-AI', ms: 300,
        // the build screen comes up on the new trip, goes when the days are written, and
        // the page reloads onto them (trip-plan.js landOnRoute)
        do: [{ waitFor: { sel: '.ai-overlay', timeout: 40000 } }, { wait: 400 }, { keep: 2.8, say: true },
          { waitFor: { gone: '.ai-overlay', reload: true, timeout: 210000 } },
          { waitFor: { gone: '#trip-loader', timeout: 60000 } }, { waitFor: { sel: '.day-block', timeout: 90000, as: 'built', since: 'go' } },
          { wait: 900 }, { cut: false }] },
      // the payoff: the first days, stop after stop
      { say: built, hi: 'מוכן', ms: 4300, do: [{ glide: { to: '.day-block', offset: 150, ms: 1100 } }, { wait: 300 }, { glide: { by: 560, ms: 2600 } }] },
      // the app's own "who is travelling with you?" sheet: pointed at, never pressed
      { say: share, hi: 'לחבורה', ms: 2700,
        do: [{ addClass: 'rl-share' }, { waitFor: { sel: '.share-ask.in .sa-send', timeout: 14000 } }, { wait: 700 }, { point: '.share-ask .sa-send' }, { wait: 1300 }] },
      END,
    ],
    caption: caption.join('\n'),
  };
}

module.exports = {
  'ai-japan': aiReel({
    hook: hook('17 טאבים פתוחים על יפן?', '17 טאבים', 1900),
    sentence: 'שבוע ביפן: אוכל, מקדשים ופריחת הדובדבן',
    days: 7,
    built: 'שבוע שלם ביפן, מוכן תוך {built} שניות',
    share: 'שולחים לחבורה, והם רואים הכל בלי להירשם',
    caption: [
      '17 טאבים פתוחים על יפן? אפשר לסגור אותם 👇',
      '',
      'כותבים משפט אחד, למשל "שבוע ביפן: אוכל, מקדשים ופריחת הדובדבן", וה-AI בונה מסלול שלם, יום אחרי יום, עם כל התחנות על המפה.',
      '',
      `בחינם, בעברית, בלי הרשמה: ${SITE}`,
      '',
      'שלחו למי שיש לו 17 טאבים פתוחים על יפן 👇',
      '',
      '#יפן #טיולביפן #תכנוןטיול #טיול',
    ],
  }),
  'ai-january': aiReel({
    hook: hook('עוד לא החלטתם לאן טסים בינואר?', 'בינואר', 1900),
    sentence: 'שבוע בתאילנד בינואר, חופים ואוכל רחוב',
    days: 7,
    built: 'שבוע בתאילנד, מוכן תוך {built} שניות',
    share: 'שולחים לחבורה, והם רואים הכל בלי להירשם',
    caption: [
      'עוד לא החלטתם לאן טסים בינואר? 👇',
      '',
      'כותבים משפט אחד, למשל "שבוע בתאילנד בינואר, חופים ואוכל רחוב", וה-AI בונה את כל הטיול, יום אחרי יום.',
      '',
      `רוצים רעיונות לינואר? יש רשימה מוכנה באתר, ולכל יעד מסלול: ${SITE}`,
      '',
      'שלחו למי שעוד לא סגר טיסה לינואר 👇',
      '',
      '#לאןלטוס #תאילנד #ינואר #תכנוןטיול',
    ],
  }),
  'ai-greece-group': aiReel({
    hook: hook('סוגרים יוון עם החבר׳ה?', 'עם החבר׳ה', 1900),
    sentence: 'שבוע באיים ביוון עם החבר׳ה: סנטוריני, נקסוס ופארוס',
    who: 'חברים',
    days: 7,
    built: 'שבוע באיים, מוכן תוך {built} שניות',
    share: 'שולחים לחבורה, וכולם רואים את אותו מסלול',
    caption: [
      'סוגרים יוון עם החבר׳ה? 👇',
      '',
      'כותבים משפט אחד עם האיים שבא לכם, וה-AI בונה שבוע שלם, יום אחרי יום. שולחים קישור לקבוצה, וכולם רואים את אותו מסלול, בלי להירשם.',
      '',
      `בחינם ובעברית: ${SITE}`,
      '',
      'שלחו לקבוצה של הטיול 👇',
      '',
      '#יוון #סנטוריני #טיולביוון #תכנוןטיול',
    ],
  }),
};
