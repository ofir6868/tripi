// Illustrated posts: a 3D animated-film look with one recurring character, the way the
// best Hebrew travel-app accounts post now. The art is drawn by ai-art.js; the Hebrew
// words are set by make-post.js in HTML on top, because image models still write Hebrew
// badly. Each post is written by hand here: the idea, the hook, the scene for each slide.
//
// The mascot is צפי (from מצפן): TripMaker's compass logo as a character. Its master
// drawing is made once (MASCOT) and every other scene gets it as reference image 0.

const STYLE = [
  '3D animated feature film still, stylized Pixar-like character render',
  'soft global illumination, cinematic lighting, rich saturated colors, shallow depth of field',
  'highly detailed, polished, charming, vertical 4:5 composition',
  'keep the bottom third of the frame simple and darker so text can sit on it',
  'no text, no letters, no words, no signs with writing, no logos, no watermark',
].join(', ');

const TZAFI = 'a small cute round compass character: its round body is a polished warm-brass compass case with engraved compass tick marks around a dark navy-teal glass face, '
  + 'big glossy expressive cartoon eyes and a small mouth on the glass face, a bright amber-orange compass needle shaped like an arrow sticking straight up from the top of its head like a cowlick (no ring or loop on top), '
  + 'short stubby brass arms with white cartoon gloves, short brass legs with mint-green sneakers, a tiny mint-green backpack';

const MASCOT = {
  model: 'klein9', width: 1024, height: 1024, seed: 12,
  prompt: `Character design turnaround hero shot of ${TZAFI}. Full body, front three-quarter view, standing relaxed with arms at its sides, friendly calm smile, on a plain warm cream studio background with a soft shadow under the feet. 3D animated feature film style, Pixar-like, soft studio lighting, clean, adorable, highly detailed materials, no text, no letters, no logos.`,
};

// One scene with the mascot in it: reference image 0 is the master drawing.
// The place is the star: the character stays small, in the upper middle, in its own pose.
const WIDE = 'wide establishing shot, the character is small in the frame (about a quarter of the frame height) and placed in the upper middle, the place around it is clearly visible and detailed';
const scene = (what, seed = 7, framing = WIDE, style = STYLE) => ({
  model: 'klein4', width: 1088, height: 1360, seed, mascot: true,
  prompt: `The cute compass character from image 0 (${TZAFI}), exactly the same design and colors but in a new pose, ${what}. ${framing}. ${style}`,
});
// For a slide with the real app in a phone on the left (make-post.js T.phone): the
// character stands on the right, the left and top are open for the phone and the words.
const SIDE = 'the character stands in the right third of the frame, full body, about a third of the frame height, its lower edge near the bottom, turned slightly to the left; the left half of the frame is open background with nothing important in it, and the top quarter is simple open sky or plain background';
const SIDE_STYLE = STYLE.replace('keep the bottom third of the frame simple and darker so text can sit on it', 'two matching big round open eyes with dark pupils');
const sideScene = (what, seed) => scene(what, seed, SIDE, SIDE_STYLE);

// Screens of the real app (app-shots.js), taken from published gallery trips and the
// planner. The trip's join code is masked on every screen.
const APP = {
  greeceTop: { url: 'trip:קיקלדים' },
  greeceDay: { url: 'trip:קיקלדים', steps: [{ scrollTo: '.tt-foldall', offset: 76 }] },
  greeceMap: { url: 'trip:קיקלדים', storage: { tm_tt_panels: { map: true } }, steps: [{ wait: 2500 }, { scrollTo: '.map-card', offset: 84 }, { wait: 2500 }] },
  thaiDay: { url: 'trip:קופנגן', steps: [{ scrollTo: '.tt-foldall', offset: 76 }] },
  tokyoDay: { url: 'trip:טוקיו בין ניאון', steps: [{ scrollTo: '.tt-foldall', offset: 76 }] },
  plan: { url: '/plan' },
  romeTop: { url: 'trip:רומא בארבעה ימים' },
  romeDay: { url: 'trip:רומא בארבעה ימים', steps: [{ scrollTo: '.tt-foldall', offset: 76 }] },
  romeMap: { url: 'trip:רומא בארבעה ימים', storage: { tm_tt_panels: { map: true } }, steps: [{ wait: 2500 }, { scrollTo: '.map-card', offset: 84 }, { wait: 2500 }] },
};
const CLOSE = 'medium shot, the character fills about half of the frame height and stands in the upper middle';

const SITE = 'tripmaker.co.il';

const POSTS = {
  'meet-tzafi': {
    slides: [
      { tpl: 'hero', art: scene('waving hello with a huge smile, standing on a sunny cobblestone street in Trastevere, Rome, ivy-covered ochre houses, a Vespa parked behind, warm golden hour light, only one compass character in the whole image', 27),
        title: 'תכירו את צפי', hi: 'צפי', sub: 'המצפן שמתכנן לכם טיול בדקה' },
      { tpl: 'phone', shot: APP.plan, art: sideScene('standing on a Tel Aviv rooftop balcony at sunset, holding a small glowing smartphone with both hands and smiling at it, potted plants and string lights, the sea in the distance', 29),
        title: 'כותבים לאן ולכמה ימים', hi: 'לאן', sub: 'בעברית, בלי עשרה אתרים פתוחים' },
      { tpl: 'phone', shot: APP.greeceMap, art: sideScene('standing on a sunny whitewashed terrace in a Greek island village, blue domes and the Aegean sea behind, pointing toward the left with one gloved hand', 30),
        title: 'מקבלים מסלול עם מפה', hi: 'מפה', sub: 'יום אחרי יום, עם שעות וניווט' },
      { tpl: 'hero', art: scene('taking a selfie together with three happy friends who are young adults in their late twenties (stylized 3D cartoon adults, not children, casual summer clothes) in Santorini, white houses and blue domes behind them, bright Aegean sea, cheerful afternoon light; the compass character has two matching big round open eyes, each with a dark pupil and a small highlight, no glare or reflection covering its eyes', 28, CLOSE),
        title: 'שולחים לחבורה קוד אחד', hi: 'קוד אחד', sub: 'כולם רואים, מצביעים ומחלקים הוצאות' },
      { tpl: 'heroCta', art: scene('jumping joyfully with both arms up in front of a big airport window, a plane taking off into a pink and orange sunrise sky behind the glass', 25, CLOSE),
        title: 'הטיול הבא שלכם מתחיל כאן', hi: 'מתחיל כאן', chips: ['חינם', 'בלי הרשמה', 'בעברית'] },
    ],
    caption: [
      'תכירו את צפי 🧭',
      '',
      'צפי הוא המצפן של TripMaker. כותבים לו במשפט אחד לאן ולכמה זמן, והוא בונה מסלול יום אחרי יום: שעות, מפה, זמני נסיעה, אוכל ומלונות.',
      'אחר כך שולחים לחבורה קוד אחד, וכולם רואים את אותו מסלול, מצביעים ומחלקים הוצאות.',
      '',
      `בחינם, בלי הרשמה ובעברית: ${SITE}`,
      '',
      'לאן צפי לוקח אתכם ראשון? כתבו יעד בתגובות 👇',
      '',
      '#טיול #תכנוןטיול',
    ].join('\n'),
  },

  'too-many-tabs': {
    slides: [
      { tpl: 'hero', art: scene('slumped at a messy desk late at night, exhausted and overwhelmed, droopy half-closed eyes, holding its head with both hands, not waving, surrounded by dozens of floating glowing browser windows, sticky notes, printed flight tickets and three empty coffee mugs, a laptop lighting its face in blue, dark room with a window showing a city at night', 41, CLOSE),
        kicker: 'מכירים?', title: '17 טאבים פתוחים ועדיין אין מסלול', hi: '17 טאבים', sub: 'בלוגים, טיקטוקים וקבוצות פייסבוק', swipe: 'יש דרך אחרת' },
      { tpl: 'phone', shot: APP.plan, art: sideScene('standing in a bright tidy room in the morning, stretching happily with a relieved smile, a closed laptop on the desk behind it, sunlight through the window', 42),
        title: 'כותבים לאן ולכמה ימים', hi: 'לאן', sub: 'אתר אחד במקום שבעה עשר' },
      { tpl: 'phone', shot: APP.greeceMap, art: sideScene('standing on top of a giant unfolded paper map on a wooden table, pointing toward the left with one gloved hand, a dotted amber route line and little pins on the map, warm lamp light', 43),
        title: 'ומקבלים מסלול עם מפה', hi: 'מפה', sub: 'שעות, מרחקים וניווט לכל תחנה' },
      { tpl: 'heroCta', art: scene('happily closing a laptop lid on a sunny desk, a passport and sunglasses lying next to the laptop, a bright window with a blue sky, the character smiling with relief', 44, CLOSE),
        title: 'אפשר לסגור את הטאבים', hi: 'לסגור', chips: ['חינם', 'בלי הרשמה', 'בעברית'] },
    ],
    caption: [
      'מכירים את זה? 17 טאבים, 3 בלוגים סותרים, טיקטוק אחד ששמרתם ולא מוצאים, ועדיין אין מסלול 😵‍💫',
      '',
      'ב-TripMaker כותבים לאן ולכמה ימים, ומקבלים מסלול יום אחרי יום עם מפה, שעות, זמני נסיעה ואיפה לאכול. משנים מה שרוצים, ושולחים לחבורה קוד אחד.',
      '',
      `בחינם ובעברית: ${SITE}`,
      '',
      'תייגו את החבר שתמיד פותח את הטאבים 👇',
      '',
      '#טיול #תכנוןטיול #טיולבחול',
    ].join('\n'),
  },

  'whatsapp-group': {
    slides: [
      { tpl: 'hero', art: scene('sitting on a beanbag holding a smartphone from which dozens of green and white chat message bubbles and red notification badges burst out like a fountain and pile up around it, the character looks comically overwhelmed with wide eyes and a nervous smile, cozy living room at night', 51, CLOSE),
        kicker: 'מכירים?', title: '400 הודעות בקבוצה ואף החלטה', hi: '400 הודעות', sub: '״אז מי סוגר מלון?״ ״רגע, איזה תאריכים?״', swipe: 'יש דרך אחרת' },
      { tpl: 'phone', shot: APP.greeceTop, art: sideScene('standing confidently on a sunny terrace in a Greek island village with white houses and blue domes, holding a tiny smartphone, proud smile', 52),
        title: 'פותחים טיול אחד', hi: 'טיול אחד', sub: 'כל המסלול במקום אחד, לא בגלילה' },
      { tpl: 'phone', shot: APP.greeceDay, art: sideScene('standing on a small harbor pier on a Greek island at golden hour, fishing boats behind, giving a happy thumbs up', 53),
        title: 'כולם רואים את אותו מסלול', hi: 'אותו מסלול', sub: 'קוד אחד בקבוצה, וכל אחד מוסיף ומצביע' },
      { tpl: 'heroCta', art: scene('celebrating with three happy friends who are young adults in their late twenties (stylized 3D cartoon adults, not children) at an airport boarding gate, everyone holding passports up and cheering, a plane visible through the big window', 54, CLOSE),
        title: 'הפעם הטיול באמת יוצא', hi: 'באמת יוצא', chips: ['חינם', 'בלי הרשמה', 'בעברית'] },
    ],
    caption: [
      'קבוצת הוואטסאפ של הטיול: 400 הודעות, 6 סקרים, ואף מלון לא סגור 😅',
      '',
      'ב-TripMaker פותחים טיול אחד ושולחים לקבוצה קוד. כולם רואים את אותו מסלול יום אחרי יום, מוסיפים מקומות, מצביעים ומחלקים הוצאות. בלי לגלול שלושה שבועות אחורה.',
      '',
      `בחינם ובעברית: ${SITE}`,
      '',
      'שלחו את זה לקבוצה של הטיול הבא 👇',
      '',
      '#טיול #טיולעםחברים #תכנוןטיול',
    ].join('\n'),
  },

  'after-army': {
    slides: [
      { tpl: 'hero', art: scene('standing on a rocky viewpoint in Patagonia carrying a huge oversized hiking backpack much bigger than itself, the jagged granite towers of Torres del Paine and a turquoise lake behind it, sunrise light', 61),
        kicker: 'אחרי הצבא', title: 'הטיול הגדול מתחיל במסלול', hi: 'הטיול הגדול', sub: 'דרום אמריקה, המזרח, או שניהם', swipe: 'ככה מתחילים' },
      { tpl: 'phone', shot: APP.plan, art: sideScene('relaxing in a hammock tied between two palm trees on a quiet Thai beach, wooden longtail boats on turquoise water behind it, happy smile', 62),
        title: 'בוחרים יעד או מסלול מוכן', hi: 'מסלול מוכן', sub: 'המזרח, דרום אמריקה ועוד' },
      { tpl: 'phone', shot: APP.thaiDay, art: sideScene('standing at the end of a wooden pier on a tropical island at sunset, palm trees and a pink and orange sky behind it, holding the straps of its small backpack', 63),
        title: 'ומקבלים אותו יום אחרי יום', hi: 'יום אחרי יום', sub: 'עם מפה, שעות ואיפה ישנים' },
      { tpl: 'heroCta', art: scene('sitting on a hill with two happy backpackers who are young adults in their early twenties (stylized 3D cartoon adults, not children), watching the sunrise over the ancient temples of Bagan, hot air balloons floating in the sky', 64, CLOSE),
        title: 'יאללה, מתחילים לתכנן', hi: 'מתחילים', chips: ['חינם', 'בלי הרשמה', 'בעברית'] },
    ],
    caption: [
      'השתחררתם? הטיול הגדול מחכה 🎒',
      '',
      'דרום אמריקה, המזרח או שניהם. ב-TripMaker בוחרים יעד או מסלול מוכן של מטיילים, ומקבלים אותו יום אחרי יום עם מפה, שעות ואיפה ישנים. משנים תוך כדי, ושולחים לחברים לטיול קוד אחד.',
      '',
      `בחינם ובעברית: ${SITE}`,
      '',
      'לאן אתם טסים ראשון? כתבו בתגובות 👇',
      '',
      '#טיולאחריצבא #הטיולהגדול #דרוםאמריקה #המזרח',
    ].join('\n'),
  },
  'rome-4-days': {
    slides: [
      { tpl: 'hero', art: scene('happily licking a big pistachio gelato cone while walking on a sunny Roman piazza, the Colosseum clearly visible behind it, warm winter afternoon light, a few cartoon tourists in coats in the background', 71),
        kicker: 'מסלול מוכן', title: '4 ימים ברומא, יום אחרי יום', hi: 'רומא', sub: 'קולוסיאום, ותיקן, קאצ׳ו אה פפה וג׳לטו', swipe: 'המסלול בפנים' },
      { tpl: 'phone', shot: APP.romeTop, art: sideScene('standing in front of the Trevi Fountain in Rome, tossing a small coin over its shoulder with a big smile', 72),
        title: 'כל הטיול במסך אחד', hi: 'מסך אחד', sub: 'מסלול שמטיילים פרסמו בגלריה' },
      { tpl: 'phone', shot: APP.romeMap, art: sideScene('standing on the Spanish Steps in Rome, pointing toward the left with one gloved hand, flower pots on the steps and the church at the top behind it', 73),
        title: 'כל התחנות על המפה', hi: 'המפה', sub: 'מה קרוב למה, ובאיזה סדר הולכים' },
      { tpl: 'phone', shot: APP.romeDay, art: sideScene('sitting at a small outdoor trattoria table in Trastevere in the evening with a plate of pasta, ivy on the ochre walls and warm string lights above', 74),
        title: 'לוקחים כמו שהוא, או משנים', hi: 'משנים', sub: 'ושולחים לחבורה קוד אחד' },
      { tpl: 'heroCta', art: scene('standing on a bridge over the Tiber river at sunset with St. Peter\'s Basilica dome glowing in the distance, arms spread wide with joy', 75, CLOSE),
        title: 'הטיול לרומא כבר מוכן', hi: 'כבר מוכן', chips: ['חינם', 'בלי הרשמה', 'בעברית'] },
    ],
    caption: [
      'רומא ב-4 ימים, מוכן לקחת 🍝',
      '',
      'קולוסיאום, ותיקן, קאצ׳ו אה פפה וג׳לטו בכל פינה. המסלול הזה נמצא בגלריית המסלולים של TripMaker, יום אחרי יום עם מפה.',
      'לוקחים אותו כמו שהוא או משנים מה שרוצים, ושולחים לחבורה קוד אחד.',
      '',
      `בחינם ובעברית: ${SITE}`,
      '',
      'שמרו לטיול הבא, ותייגו את מי שבא איתכם לרומא 👇',
      '',
      '#רומא #טיולבאיטליה #טיול #תכנוןטיול',
    ].join('\n'),
  },
};

// The first post, from pictures already drawn (no quota needed): the pain every Israeli
// planner knows, the real app in two screens, the group, and the way in.
{
  const M = POSTS['meet-tzafi'].slides, TT = POSTS['too-many-tabs'].slides;
  POSTS['first-post'] = {
    slides: [
      { ...TT[0] },
      { tpl: 'phone', shift: true, shot: APP.plan, art: scene('sitting on a small vintage suitcase, not waving, on a Tel Aviv rooftop balcony at sunset, holding a glowing smartphone with both hands and typing excitedly, potted plants and string lights, the sea in the distance', 22),
        title: 'כותבים לאן ולכמה ימים', hi: 'לאן', sub: 'אתר אחד במקום שבעה עשר' },
      { tpl: 'phone', shift: true, side: 'right', shiftY: '12%', shot: APP.greeceMap, art: scene('standing on top of a giant unfolded paper map, pointing at the route with one hand, that glows with a dotted amber route line and little map pins, tiny 3D landmarks (Eiffel tower, Colosseum, Big Ben) popping up from the map like a pop-up book, magical floating sparkles, dark cozy room', 23),
        title: 'ומקבלים מסלול עם מפה', hi: 'מפה', sub: 'יום אחרי יום, עם שעות וניווט' },
      { ...M[3] },
      { ...M[4] },
    ],
    caption: [
      'מכירים את זה? 17 טאבים, 3 בלוגים סותרים, טיקטוק ששמרתם ולא מוצאים, וקבוצת וואטסאפ עם 400 הודעות. ועדיין אין מסלול 😵‍💫',
      '',
      'תכירו את TripMaker 🧭',
      'כותבים לאן ולכמה ימים, ומקבלים מסלול יום אחרי יום עם מפה, שעות, זמני נסיעה ואיפה לאכול. שולחים לחבורה קוד אחד, וכולם רואים את אותו מסלול, מצביעים ומחלקים הוצאות.',
      '',
      `בחינם, בלי הרשמה ובעברית: ${SITE}`,
      '',
      'תייגו את החבר שתמיד פותח את הטאבים 👇',
      '',
      '#טיול #תכנוןטיול #טיולבחול #טיולעםחברים',
    ].join('\n'),
  };
}

// A look at the real app screens before tonight's backgrounds are drawn: the phone
// slides on pictures that are already drawn (no new drawing, so no quota). Not a post.
{
  const M = POSTS['meet-tzafi'].slides, TT = POSTS['too-many-tabs'].slides;
  POSTS['phone-preview'] = {
    slides: [
      { ...POSTS['whatsapp-group'].slides[1], art: M[3].art },
      { ...POSTS['whatsapp-group'].slides[2], art: M[0].art },
      { ...POSTS['too-many-tabs'].slides[2], art: M[4].art },
      { ...POSTS['after-army'].slides[1], art: TT[0].art },
    ],
    caption: 'תצוגה בלבד: המסכים האמיתיים בטלפון, על רקעים זמניים.',
  };
}

// Week 1 without new drawings (Cloudflare's free allowance stayed closed on Dec 12):
// the same posts on the free guide photos (lib/seo-guide-photos.js, Pexels license) and
// on pictures of צפי already drawn. Same words, same live app screens. Each "-p" post
// can be swapped for its drawn twin whenever the drawings come back.
{
  const PH = require('../../lib/seo-guide-photos.js');
  const tall = (slug, k) => PH[slug][k].src.replace('w=1200&h=800', 'w=1088&h=1360');
  const M = POSTS['meet-tzafi'].slides, FP = POSTS['first-post'].slides;
  const W = POSTS['whatsapp-group'].slides, R = POSTS['rome-4-days'].slides, A = POSTS['after-army'].slides;
  const onPhoto = (s, art) => ({ ...s, art, shift: false });
  POSTS['whatsapp-group-p'] = {
    slides: [
      // Dec 12, his eye: the drawn phone (FP[1]) and צפי's hand in the selfie (M[3]) looked
      // wrong, so the first and last slides are photos too.
      onPhoto(W[0], tall('mykonos', 0)),
      onPhoto(W[1], tall('santorini', 0)),
      onPhoto(W[2], tall('santorini', 1)),
      onPhoto(W[3], tall('corfu', 1)),
    ],
    caption: POSTS['whatsapp-group'].caption,
  };
  POSTS['rome-4-days-p'] = {
    slides: [
      { ...R[0], art: M[0].art },
      onPhoto(R[1], tall('rome', 0)),
      onPhoto(R[2], tall('rome', 1)),
      { ...R[4], art: M[4].art },
    ],
    caption: POSTS['rome-4-days'].caption,
  };
  // Dec 13 2026 (his words: "תיצור עוד ועוד רעיונות... ומתוכם תסנן את הטובים"): a tag-a-friend
  // carousel. Each slide is one person every group trip has; the last one is who plans.
  POSTS['trip-crew-p'] = {
    slides: [
      { tpl: 'hero', art: tall('barcelona', 0), shift: false, kicker: 'בכל חבורה יש', title: 'מי אתם בטיול עם החבר׳ה?', hi: 'מי אתם', sub: '5 טיפוסים שיש בכל קבוצה', swipe: 'החליקו' },
      { tpl: 'hero', art: tall('rome', 0), shift: false, kicker: '1', title: 'זאת עם 40 הטאבים', hi: '40 הטאבים', sub: 'פתחה הכל, לא סגרה כלום' },
      { tpl: 'hero', art: tall('paris', 0), shift: false, kicker: '2', title: 'זה שרק שואל מה אוכלים', hi: 'מה אוכלים', sub: 'המסלול שלו: מסעדה, גלידה, מסעדה' },
      { tpl: 'hero', art: tall('santorini', 0), shift: false, kicker: '3', title: 'זאת ששולחת רילסים בלי סוף', hi: 'רילסים', sub: '״ראיתם את המקום הזה???״' },
      { tpl: 'hero', art: tall('dubai', 0), shift: false, kicker: '4', title: 'זה שמגיע לשדה ברגע האחרון', hi: 'ברגע האחרון', sub: 'עם הדרכון ביד, בריצה' },
      { tpl: 'hero', art: tall('prague', 0), shift: false, kicker: '5', title: 'וזה שתמיד ״זורם לי״', hi: 'זורם לי', sub: 'עד שצריך להחליט משהו' },
      { tpl: 'heroCta', art: tall('amalfi-coast', 0), shift: false, title: 'ומי מתכנן? משפט אחד וזהו', hi: 'משפט אחד', chips: ['חינם', 'בלי הרשמה', 'בעברית'] },
    ],
    caption: [
      'בכל חבורה יש את כולם. מי אתם? 😅',
      '',
      '1. זאת עם 40 הטאבים',
      '2. זה שרק שואל מה אוכלים',
      '3. זאת ששולחת רילסים בלי סוף',
      '4. זה שמגיע לשדה ברגע האחרון',
      '5. וזה שתמיד ״זורם לי״',
      '',
      'ואת המסלול? כותבים משפט אחד ב-TripMaker ומקבלים טיול שלם, יום אחרי יום, מוכן לשלוח לקבוצה.',
      '',
      `בחינם ובעברית: ${SITE}`,
      '',
      'תייגו את כל החבורה, וכתבו בתגובות איזה מספר אתם 👇',
      '',
      '#טיולעםחברים #טיול #תכנוןטיול #חבריםלטיול #טריפמייקר',
    ].join('\n'),
  };
  POSTS['after-army-p'] = {
    slides: [
      { ...A[0], art: tall('argentina', 1) },
      onPhoto(A[1], tall('peru', 1)),
      // the Koh Phangan gallery trip has a junk stop on day 1 (seen Dec 12), so Tokyo's day view
      { ...onPhoto(A[2], tall('japan', 0)), shot: APP.tokyoDay },
      { ...A[3], art: FP[2].art },
    ],
    caption: POSTS['after-army'].caption,
  };
}

module.exports = { POSTS, MASCOT, TZAFI, scene };
