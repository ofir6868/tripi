// A fitting picture for a stop that is an activity, not a place: "רכיבה לאורך הטיילת",
// "ארוחת ערב", "שייט בשקיעה", "שוק לילה". No photo of *that* exact moment exists, and
// a picture of the activity says more than an emoji (Ofir, 2026-12-14: "אין סיבה שלא יהיה
// תמונה כללית של מישהו רוכב לאורך טיילת").
//
// The pictures are hand-picked Pexels photos (free to use, no attribution required, no API
// key), chosen by their own descriptions to be about the activity and not about one
// recognisable city. The page marks them "להמחשה", so nobody takes the beach for the beach
// they are going to. They are used only after the real road (lib/stop-photos.js, name +
// place) found nothing, and only for stops whose words or category name an activity:
// a museum or a cathedral without a photo keeps its emoji, a stock picture there would lie.
//
// Each id is checked once against Pexels before it is ever served (a photo can be taken
// down, and a few are stored as .png), and the verdict is cached.
const { cacheGet, cacheSet, once } = require('./api-budget');

// [key, words in the title (Hebrew or English), photo ids]
const KINDS = [
  ['cycling', /אופניים|(^|\s)רכיבה (לאורך|ב|על (ה)?אופניים|עם)(?!.*(גמל|סוס|פיל))|bike|bicycle|cycling/i, [14681282, 14924852, 13747870, 35350136, 14492121]],
  ['kayak', /קיאק|קאנו|חתירה|סאפ|kayak|canoe|paddle/i, [38910082, 5943516, 23350220, 38560142]],
  ['snorkel', /שנורקל|צלילה|צוללים|snorkel|diving|scuba/i, [17126466, 15018959, 3041867, 4716939]],
  ['boat', /שייט|סיר(ה|ת|ות)|מעבורת|קרוז|יאכטה|boat|cruise|ferry|sail/i, [28830498, 30099927, 38672388, 35172423, 15640496]],
  ['hike', /טיול רגלי|מסלול הליכה|הליכה ב(יער|הר|טבע)|טרק|שביל|טיפוס|hike|hiking|trail|trek/i, [33311340, 38246300, 40342140, 15172905, 16344511]],
  ['breakfast', /ארוחת בוקר|בראנץ|breakfast|brunch/i, [34052586, 20342106, 34773644, 35160887]],
  ['streetfood', /אוכל רחוב|דוכני|שוק לילה|street food|night market|food stall/i, [18911914, 32223212, 104884, 29736780]],
  ['coffee', /בית קפה|(^|\s)קפה(\s|$)|מאפי(י)?ה|קונדיטוריה|coffee|café|cafe|bakery/i, [2159074, 19596282, 14251130, 34773646]],
  ['pizza', /פיצ(ה|רי(י)?ה)|pizza|pizzeria/i, [40135596, 27927612, 13185303, 3915857, 41269097]],
  ['gelato', /גלידה|ג׳לטו|ג'לטו|גלטו|gelato|ice cream/i, [684968, 5061033, 36583362, 36845973, 37176404]],
  ['lunch', /ארוחת צהר(י)?ים|lunch/i, [20584828, 35495061, 20081529]],
  ['dinner', /ארוחת ערב|ארוחה|מסעדה|dinner|restaurant|meal/i, [18823960, 941861, 2104568, 35336025, 39490292]],
  ['nightlife', /(^|\s)(ה)?ברים?(\s|$)|פאב|קוקטייל|מועדון|חיי לילה|(^|\s)bar(\s|$)|pub|club|nightlife|cocktail/i, [19542470, 39769123, 18976506, 13158393]],
  ['market', /(^|\s)[בלמשוה]?(ה)?שוק(\s|$)|שווקים|בזאר|market|bazaar/i, [17590700, 17309031, 37321082, 18264581]],
  ['shopping', /קניות|שופינג|רחוב הקניות|shopping/i, [33973713, 29838647, 17160732]],
  ['beach', /(^|\s)(ה)?חו(ף|פי|פים)(\s|$)|רחצה|שחי(י)?ה|בטן גב|beach|swim/i, [31908846, 18027837, 28581869, 39278748]],
  ['sunset', /שקיעה|זריחה|sunset|sunrise/i, [29216689, 48900, 37217406]],
  ['park', /(^|\s)(ה)?פארק|(^|\s)(ה)?גן(\s|$)|גנים|פיקניק|park|garden|picnic/i, [26546945, 26546941, 32040202, 13522016]],
  ['walk', /טיילת|שיטוט|הליכה|סיור רגלי|סיור ב|promenade|stroll|walking/i, [34979258, 30558881, 38383415]],
];

// a stop whose words name nothing above still gets a picture when its category is one of
// these; the rest (a sight, a museum, a church, a hotel) do not
const BY_CATEGORY = { 'ים': 'beach', 'חיי לילה': 'nightlife', 'קניות': 'shopping', 'טבע': 'park' };

function mealByHour(time) {
  const h = parseInt(String(time || '').match(/(\d{1,2}):\d{2}/)?.[1] ?? '', 10);
  if (!Number.isFinite(h)) return 'dinner';
  return h < 11 ? 'breakfast' : h < 17 ? 'lunch' : 'dinner';
}

// which kind of picture a stop gets, or null for none
// a named sight that found no photo of its own keeps its emoji: a stock street or crowd
// would stand in for the museum itself
const SIGHT = /מוזיאון|גלרי|כנסי|קתדרל|בזיליק|ארמון|מקדש|טירה|טירת|מבצר|בית כנסת|מסגד|מנזר|אנדרט|museum|gallery|church|cathedral|basilica|palace|temple|castle|fortress|mosque|synagogue/i;

function kindOf({ title, category, time } = {}) {
  const t = String(title || '');
  if (SIGHT.test(t)) return null;
  for (const [key, re] of KINDS) if (re.test(t)) return key;
  if (category === 'אוכל') return mealByHour(time);
  return BY_CATEGORY[category] || null;
}

const SIZES = { url: 'w=330&h=248', large: 'w=960&h=600' };
const pexelsUrl = (id, ext, size) => `https://images.pexels.com/photos/${id}/pexels-photo-${id}.${ext}?auto=compress&cs=tinysrgb&${size}&fit=crop`;

const SCOPE = 'generic_photo.v1';
// the file's extension Pexels serves the id under, or null when it serves none
async function extFor(id) {
  const hit = await cacheGet(SCOPE, String(id));
  if (hit && hit.value) return hit.value.ext || null;
  return once(`${SCOPE}|${id}`, async () => {
    let ext = null;
    let answered = false;
    for (const e of ['jpeg', 'png']) {
      try {
        const res = await fetch(pexelsUrl(id, e, 'w=40&h=30'), { method: 'HEAD', signal: AbortSignal.timeout(5000) });
        answered = true;
        if (res.ok) { ext = e; break; }
      } catch { /* the network, not the photo: ask again next time */ }
    }
    if (answered) await cacheSet(SCOPE, String(id), { ext });
    return ext;
  });
}

const photo = (id, ext) => ({
  url: pexelsUrl(id, ext, SIZES.url),
  large: pexelsUrl(id, ext, SIZES.large),
  credit: 'Pexels · להמחשה',
  link: `https://www.pexels.com/photo/${id}/`,
  w: 1200,
  source: 'pexels',
  generic: true,
});

// Pictures for the stops of one trip that found none of their own: [{id, title,
// category, time, day}] → { [id]: photo }. Every stop gets one (Ofir, 2026-12-14: "להכל
// צריך להיות תמונה"). The rule against repeats is per day, not per trip: a week has seven
// lunches and the lunch pool three photos, so a trip-wide rule left the fourth lunch on
// with an emoji. A kind rotates through its pool across the trip, and one day never shows
// the same picture twice. A stop whose words name no activity (a sight whose own photo was
// not found) gets a photo of the town it stands in (`city`: [{url, large}], or a function
// from the stop to that), marked "להמחשה" like the rest, and with none keeps its emoji.
async function genericPhotos(stops, { city = [] } = {}) {
  const next = {};
  const dayUsed = new Map();
  const out = {};
  const usedOn = (day) => { if (!dayUsed.has(day)) dayUsed.set(day, new Set()); return dayUsed.get(day); };
  for (const s of stops || []) {
    const day = s.day == null ? 0 : s.day;
    const seen = usedOn(day);
    const kind = kindOf(s);
    // a named place that found no photo of its own: the destination's photo, never a stock
    // scene that could be anywhere (a European street on a theme park in Incheon,
    // 2026-12-14); with no destination photo at all it keeps its emoji
    if (!kind) {
      const own = typeof city === 'function' ? await city(s) : city;
      if (!own || !own.length) continue;
      const c = own.find((x) => !seen.has(x.url)) || own[0];
      seen.add(c.url);
      out[s.id] = { ...c, credit: /pexels|unsplash/.test(c.url) ? 'Pexels · להמחשה' : c.credit ? `${c.credit} · להמחשה` : 'להמחשה', source: 'city', generic: true, w: c.w || 1200 };
      continue;
    }
    const k = kind;
    const ids = KINDS.find(([key]) => key === k)[2];
    const start = next[k] || 0;
    for (let n = 0; n < ids.length; n++) {
      const id = ids[(start + n) % ids.length];
      const ext = await extFor(id);
      if (!ext) continue;
      const p = photo(id, ext);
      if (seen.has(p.url) && n < ids.length - 1) continue;
      next[k] = start + n + 1;
      seen.add(p.url);
      out[s.id] = p;
      break;
    }
  }
  return out;
}

module.exports = { genericPhotos, kindOf, _test: { KINDS, mealByHour, photo } };
