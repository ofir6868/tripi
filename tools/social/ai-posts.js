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
const scene = (what, seed = 7, framing = WIDE) => ({
  model: 'klein4', width: 1088, height: 1360, seed, mascot: true,
  prompt: `The cute compass character from image 0 (${TZAFI}), exactly the same design and colors but in a new pose, ${what}. ${framing}. ${STYLE}`,
});
const CLOSE = 'medium shot, the character fills about half of the frame height and stands in the upper middle';

const SITE = 'tripmaker.co.il';

const POSTS = {
  'meet-tzafi': {
    slides: [
      { tpl: 'hero', art: scene('waving hello with a huge smile, standing on a sunny cobblestone street in Trastevere, Rome, ivy-covered ochre houses, a Vespa parked behind, warm golden hour light, only one compass character in the whole image', 27),
        title: 'תכירו את צפי', hi: 'צפי', sub: 'המצפן שמתכנן לכם טיול בדקה' },
      { tpl: 'hero', art: scene('sitting on a small vintage suitcase, not waving, on a Tel Aviv rooftop balcony at sunset, holding a glowing smartphone with both hands and typing excitedly, potted plants and string lights, the sea in the distance', 22),
        title: 'כותבים לאן ולכמה ימים', hi: 'לאן', sub: 'משפט אחד, בעברית' },
      { tpl: 'hero', art: scene('standing on top of a giant unfolded paper map, pointing at the route with one hand, that glows with a dotted amber route line and little map pins, tiny 3D landmarks (Eiffel tower, Colosseum, Big Ben) popping up from the map like a pop-up book, magical floating sparkles, dark cozy room', 23),
        title: 'מקבלים מסלול יום אחרי יום', hi: 'יום אחרי יום', sub: 'שעות, מפה, אוכל ומלונות' },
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

  'budapest-3days': {
    slides: [
      { tpl: 'hero', art: scene('standing proudly on the Chain Bridge in Budapest at blue hour, the illuminated Hungarian Parliament glowing gold across the Danube, holding a tiny paper map, wind in the air', 31),
        kicker: 'הונגריה · 3 ימים', title: 'בודפשט ב-3 ימים', hi: '3 ימים', sub: 'המסלול שעובד, יום אחרי יום', swipe: true },
      { tpl: 'hero', art: scene('climbing happily up the white fairy-tale towers of the Fisherman\'s Bastion in Buda, the colorful tiled roof of Matthias Church behind, panoramic view over the Danube in soft morning light', 32),
        kicker: 'יום 1', title: 'בודה', hi: 'בודה', list: ['גשר השלשלאות', 'גבעת המצודה', 'מבצר הדייגים וכנסיית מתיאש', 'שקיעה מגבעת גלרט'] },
      { tpl: 'hero', art: scene('sitting on the deck of a small river cruise boat on the Danube at night, the Hungarian Parliament lit up in gold right behind, reflections on the water, cozy blanket and a cup of hot chocolate', 33),
        kicker: 'יום 2', title: 'פשט', hi: 'פשט', list: ['סיור בפרלמנט', 'אנדרטת הנעליים על הדנובה', 'בזיליקת סטפן הקדוש', 'ערב בשייט על הנהר'] },
      { tpl: 'hero', art: scene('standing in the middle of Heroes\' Square in Budapest on a crisp snowy winter morning, the tall column with the archangel statue and the colonnade of bronze statues behind, a small mint-green scarf tied around its neck below the glass face (the face fully visible), steam of breath in the cold air, the character standing high in the frame on the top step of the monument base', 36),
        kicker: 'יום 3', title: 'מרחצאות והרובע היהודי', hi: 'מרחצאות', list: ['בוקר במרחצאות סצ\'ני', 'כיכר הגיבורים', 'בית הכנסת דוהאני (לא בשבת)', 'ערב בברי החורבות'] },
      { tpl: 'heroCta', art: scene('pointing excitedly with one hand at a giant glowing smartphone that stands like a door in a cozy Budapest café with chandeliers, the phone screen shows a colorful map with a dotted route and pins', 35),
        title: 'רוצים את זה לתאריכים שלכם?', hi: 'לתאריכים שלכם', chips: ['מפה ושעות', 'בודק מה סגור', 'חינם'] },
    ],
    caption: [
      'בודפשט ב-3 ימים 🇭🇺',
      '',
      'יום 1: בודה. גשר השלשלאות, גבעת המצודה, מבצר הדייגים ושקיעה מגבעת גלרט.',
      'יום 2: פשט. הפרלמנט, אנדרטת הנעליים, בזיליקת סטפן הקדוש ושייט ערב על הדנובה.',
      'יום 3: מרחצאות סצ\'ני, כיכר הגיבורים, בית הכנסת דוהאני וערב בברי החורבות.',
      '',
      `יש יום רביעי? טיול יום לסנטנדרה. את המסלול לתאריכים שלכם בונים בחינם ב-${SITE}`,
      'שמרו את הפוסט לטיול הבא 🔖',
      '',
      '#טיול #טיולבבודפשט',
    ].join('\n'),
  },

  'too-many-tabs': {
    slides: [
      { tpl: 'hero', art: scene('slumped at a messy desk late at night, exhausted and overwhelmed, droopy half-closed eyes, holding its head with both hands, not waving, surrounded by dozens of floating glowing browser windows, sticky notes, printed flight tickets and three empty coffee mugs, a laptop lighting its face in blue, dark room with a window showing a city at night', 41, CLOSE),
        title: '17 טאבים פתוחים ועדיין אין מסלול?', hi: '17 טאבים', sub: 'צפי מסדר את כל הטיול בדקה' },
    ],
    caption: [
      'מכירים את זה? 17 טאבים, 3 קבוצות ווטסאפ ועדיין אין מסלול 😵‍💫',
      '',
      'ב-TripMaker כותבים לאן ולכמה ימים, ומקבלים תוכנית יום אחרי יום עם מפה, שעות ומקומות לאכול. שולחים לחבורה קוד אחד וכולם באותו עמוד.',
      '',
      `בחינם ובעברית: ${SITE}`,
      '',
      'תייגו את החבר שתמיד פותח את הטאבים 👇',
      '',
      '#טיול #תכנוןטיול',
    ].join('\n'),
  },
};

module.exports = { POSTS, MASCOT, TZAFI };
