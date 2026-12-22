// The kinds of moment a trip has, and the words around them — one table for the server
// (lib/moments.js writes the push from it) and the browser (trip-moments.js paints the
// page from it), the same way public/js/countries.js serves both. A kind added here is a
// kind everywhere; a lead time changed here changes when the phone buzzes AND what the
// form offers as the default.
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.MOMENT_KINDS = api;
})(typeof window !== 'undefined' ? window : globalThis, () => {
  // `lead`: minutes before the moment the push goes out when nobody said otherwise. Flights
  // long before (the airport is far and slow), a bus close (the ticket is the whole
  // errand), a check-in an hour and a half out (the confirmation and the address are what
  // the desk asks for).
  // `short` is the chip in the form, `when` names the hour the form asks for, and `leads`
  // are the few answers worth offering for that kind: nobody wants to be told about a
  // flight fifteen minutes ahead, or about a bus the day before. `at` is the hour nearly every
  // hotel keeps, filled in when nobody said another. `says` is how a card says the hour itself.
  const KINDS = {
    flight: { emoji: '✈️', label: 'טיסה', short: 'טיסה', lead: 180, says: 'המראה ב־', when: 'שעת ההמראה', leads: [120, 180, 240, 1440] },
    transport: { emoji: '🚌', label: 'אוטובוס / רכבת / מעבורת', short: 'נסיעה', lead: 45, says: 'יציאה ב־', when: 'שעת היציאה', leads: [30, 45, 60, 120] },
    hotel_checkin: { emoji: '🏨', label: 'צ׳ק-אין במלון', short: 'צ׳ק-אין', lead: 90, at: '15:00', says: 'צ׳ק-אין מ־', when: 'צ׳ק-אין החל מ', leads: [30, 90, 180, 1440] },
    hotel_checkout: { emoji: '🧳', label: 'צ׳ק-אאוט', short: 'צ׳ק-אאוט', lead: 60, at: '11:00', says: 'צ׳ק-אאוט עד ', when: 'צ׳ק-אאוט עד', leads: [30, 60, 120, 720] },
    entry: { emoji: '🛂', label: 'כניסה למדינה', short: 'כניסה למדינה', lead: 120, says: 'נחיתה ב־', when: 'שעת הנחיתה', leads: [60, 120, 240, 1440] },
    activity: { emoji: '🎟️', label: 'כרטיס / סיור', short: 'כרטיס', lead: 60, says: 'כניסה ב־', when: 'שעת הכניסה', leads: [30, 60, 120, 1440] },
    car: { emoji: '🚗', label: 'איסוף / החזרת רכב', short: 'רכב', lead: 60, says: 'הרכב ב־', when: 'שעת האיסוף או ההחזרה', leads: [30, 60, 120, 1440] },
    other: { emoji: '⏰', label: 'תזכורת', short: 'אחר', lead: 60, says: 'ב־', when: 'שעה', leads: [15, 60, 180, 1440] },
  };
  const KIND_KEYS = Object.keys(KINDS);

  // what a moment may carry about itself, and how the page names each field
  const DETAIL_LABELS = {
    code: 'מספר הזמנה', number: 'מספר טיסה / קו', from: 'מ', to: 'אל', seat: 'מושב', gate: 'שער', terminal: 'טרמינל',
    platform: 'רציף', address: 'כתובת', phone: 'טלפון', provider: 'חברה', passenger: 'נוסע', price: 'מחיר', link: 'קישור', note: 'הערה',
  };
  const DETAIL_KEYS = Object.keys(DETAIL_LABELS);

  // the lead times the form offers
  const LEAD_OPTIONS = [
    [15, '15 דקות לפני'], [30, 'חצי שעה לפני'], [45, '45 דקות לפני'], [60, 'שעה לפני'], [90, 'שעה וחצי לפני'],
    [120, 'שעתיים לפני'], [180, '3 שעות לפני'], [240, '4 שעות לפני'], [720, '12 שעות לפני'], [1440, 'יום לפני'],
  ];

  // "עוד 45 דקות", "עוד 3 שעות", "עוד יום" — how far off a moment is; with prefix '' the
  // bare span ("45 דקות לפני")
  function leadText(minutes, { prefix = 'עוד ' } = {}) {
    const m = Math.max(0, Math.round(minutes));
    if (m < 2) return prefix ? 'עכשיו' : 'דקה';
    if (m < 60) return `${prefix}${m} דקות`;
    // an hour and a half is said as one: rounding it told a 90-minute reminder as "two hours"
    if (m < 330 && m % 60 >= 20 && m % 60 <= 40) {
      const whole = Math.floor(m / 60);
      return `${prefix}${whole === 1 ? 'שעה וחצי' : whole === 2 ? 'שעתיים וחצי' : `${whole} שעות וחצי`}`;
    }
    const h = Math.round(m / 60);
    if (h < 24) return `${prefix}${h === 1 ? 'שעה' : h === 2 ? 'שעתיים' : `${h} שעות`}`;
    const d = Math.round(h / 24);
    return `${prefix}${d === 1 ? 'יום' : d === 2 ? 'יומיים' : `${d} ימים`}`;
  }

  // How far off a moment is, in days as a calendar counts them: Dec 22 to Jan 3 is twelve
  // whatever the hour (rounding the hours said eleven). Both days are read on the moment's
  // own clock. Under half a day, and on the day itself, the hours say more than the date.
  function awayText(local, at, tz, now = Date.now()) {
    const left = (at - now) / 60000;
    let today;
    try { today = new Intl.DateTimeFormat('en-CA', { timeZone: tz || undefined, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now); }
    catch { return { days: null, text: leadText(left) }; }
    const days = Math.round((Date.parse(`${local.slice(0, 10)}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86400000);
    if (days < 1 || left < 720) return { days, text: leadText(left) };
    return { days, text: days === 1 ? 'מחר' : days === 2 ? 'עוד יומיים' : `עוד ${days} ימים` };
  }

  // what a title says it is: "טיסה לרומא" is a flight before anyone picks a chip. null when
  // the words don't say.
  const GUESS = [
    ['flight', /טיס[הת]|המרא|\bflight\b|\bfly\b/i],
    ['hotel_checkout', /צ.?ק.?אאוט|check.?out/i],
    ['hotel_checkin', /צ.?ק.?אין|check.?in|מלון|הוסטל/i],
    ['car', /רכב שכור|השכרת רכב|איסוף (?:ה)?רכב|החזרת (?:ה)?רכב|rental/i],
    ['transport', /רכבת|אוטובוס|מעבורת|הסעה|שאטל|שינקנסן|\b(?:train|bus|ferry|shuttle)\b/i],
    ['activity', /כרטיס|סיור|מוזיאון|הופעה|הצגה|משחק|מופע|\b(?:tour|ticket|museum|show)\b/i],
  ];
  const guessKind = (title) => (GUESS.find(([, re]) => re.test(String(title || ''))) || [null])[0];

  return { KINDS, KIND_KEYS, DETAIL_KEYS, DETAIL_LABELS, LEAD_OPTIONS, leadText, awayText, guessKind };
});
