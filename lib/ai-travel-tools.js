// The chat's real travel sources — the same ones the trip page's own cards stand on.
//
// A question like "how much is a flight to Bangkok on the 1st?" used to go to a web
// search over Skyscanner's pages, which answers with search pages, not prices, and on a
// server is refused half the time anyway. The site already has the real thing: LiteAPI
// fares in shekels behind the transport tab (lib/flight-search.js), LiteAPI hotel rates
// behind the nights cards (lib/hotel-content.js), and the money page's daily exchange
// rates (lib/fx.js). These tools hand the model exactly those, trimmed to what fits in a
// chat answer, so the chat and the trip page quote the same numbers.
//
// Rules (PLAYBOOK §3): a tool knows, it doesn't write; it never throws — every failure is
// { error } in Hebrew the model can say out loud, with the public search links next to it
// so the traveller always has a next step; and nothing is booked or paid here, ever.
const AIRPORTS = require('../public/js/airports.js');
const flightSearch = require('./flight-search');
const hotels = require('./hotel-content');
const { verifyPlace } = require('./places');
const weather = require('./weather');

const str = (description) => ({ type: 'string', description });
const int = (description) => ({ type: 'integer', description });
const ISO = /^\d{4}-\d{2}-\d{2}$/;

const DEFS = [
  {
    name: 'search_flights',
    description: 'מחירי טיסות אמיתיים בשקלים (כולל קונקשנים) לכיוון אחד ביום אחד, מהספקים שהאתר עובד איתם: חברה, שעות, משך, עצירות, כבודה, מחיר לנוסע. לטיסה הלוך-חזור קראו פעמיים (הלוך, ואז חזור). flexible=true רק כשהמטיילים שאלו על גמישות בתאריכים, ורק לכיוון אחד בתור: מוסיף את המחיר הזול בכל יום מ-3 ימים לפני עד 3 אחרי (שבעה חיפושים). השתמשו בזה לכל שאלה על טיסה, מחיר טיסה או איך לטוס בין שתי ערים — לכל כיוון שנשאל, בתאריכי הטיול כשלא נתנו אחרים, ובתשובה האפשרות הטובה לכל כיוון וקישור מ-book_on. בין מקומות קרובים השוו גם לרכבת/אוטובוס/מעבורת. כשאין מחיר ליום: אומרים מהידע שלכם אילו חברות טסות בקו (ישיר או בקונקשן) — בלי מספרי טיסה ושעות שלא נבדקו — ומציעים ימים סמוכים אם הוחזרו.',
    parameters: { type: 'object', additionalProperties: false, required: ['from', 'to', 'date'], properties: {
      from: str('קוד IATA של שדה המוצא או של העיר, למשל "TLV", "BKK", "NRT", "TYO" (עיר עם כמה שדות), "LIM"'),
      to: str('קוד IATA של שדה היעד או של העיר'),
      date: str('YYYY-MM-DD, יום הטיסה'),
      adults: int('מבוגרים (ברירת מחדל: לפי הטיול, אחרת 2)'),
      children: int('ילדים (2–11)'),
      infants: int('תינוקות (מתחת לשנתיים)'),
      cabin: { type: 'string', enum: ['ECONOMY', 'PREMIUM_ECONOMY', 'BUSINESS', 'FIRST'] },
      direct_only: { type: 'boolean', description: 'רק טיסות ישירות' },
      flexible: { type: 'boolean', description: 'גם המחיר הזול בימים הסמוכים — רק כשביקשו גמישות בתאריכים' },
    } },
  },
  {
    name: 'hotel_prices',
    description: 'מלונות אמיתיים ליד מקום (עיר, שכונה או אטרקציה) עם מחיר כולל לתאריכים, בשקלים: שם, כוכבים, דירוג, מרחק, מחיר ללילה ולכל השהות. השתמשו לכל שאלה על מלון, לינה או מחיר לינה.',
    parameters: { type: 'object', additionalProperties: false, required: ['near', 'checkin', 'checkout'], properties: {
      near: str('המקום באנגלית עם עיר ומדינה, למשל "Pantheon, Rome, Italy" או "Chania, Crete, Greece"'),
      checkin: str('YYYY-MM-DD'),
      checkout: str('YYYY-MM-DD'),
      adults: int('מבוגרים בחדר (ברירת מחדל 2)'),
      max_per_night: { type: 'number', description: 'תקרת מחיר ללילה בשקלים, אם המטיילים נתנו' },
      min_stars: int('מינימום כוכבים'),
      radius_km: { type: 'number', description: 'רדיוס חיפוש בק״מ (ברירת מחדל 2)' },
    } },
  },
  {
    name: 'convert_currency',
    description: 'המרת מטבע לפי השער היומי (אותו שער כמו בעמוד ההוצאות). השתמשו לכל שאלה על "כמה זה בשקלים" או שער חליפין.',
    parameters: { type: 'object', additionalProperties: false, required: ['amount', 'from', 'to'], properties: {
      amount: { type: 'number', description: 'הסכום' },
      from: str('קוד מטבע, למשל EUR, USD, THB, JPY'),
      to: str('קוד מטבע, למשל ILS'),
    } },
  },
];

const LABELS = {
  search_flights: { icon: '✈️', doing: 'מחפש טיסות', done: 'טיסות' },
  hotel_prices: { icon: '🏨', doing: 'בודק מחירי מלונות', done: 'מלונות' },
  convert_currency: { icon: '💱', doing: 'ממיר מטבע', done: 'שער מטבע' },
};

// "TLV", "tlv", "תל אביב", "Bangkok" → a code the flight search accepts, or null
async function airportCode(raw) {
  const s = String(raw || '').trim();
  if (!s) return null;
  const up = s.toUpperCase();
  if (/^[A-Z]{3}$/.test(up) && (AIRPORTS.byCode(up) || flightSearch.METROS[up])) return up;
  const paren = /\(([A-Za-z]{3})\)/.exec(s);
  if (paren && AIRPORTS.byCode(paren[1].toUpperCase())) return paren[1].toUpperCase();
  const he = AIRPORTS.search(s, 1);
  if (he.length) return he[0].code;
  // an English city name: the airport nearest the place the map finds
  try {
    const v = await verifyPlace(s, { timeoutMs: 5000 });
    if (v.verdict === 'ok' && v.best) {
      const near = AIRPORTS.near(v.best.lat, v.best.lon, { cc: v.best.cc, max: 1 });
      if (near.length) return near[0].code;
    }
  } catch { /* no code, said below */ }
  return null;
}

const hm = (min) => (min ? `${Math.floor(min / 60)}:${String(min % 60).padStart(2, '0')}` : null);
const airportName = (code) => {
  const a = AIRPORTS.byCode(code);
  return a ? `${a.city}${a.name ? ` (${a.name})` : ''}` : (flightSearch.METROS[code] || code);
};

async function flights(a, ctx = {}) {
  ctx = ctx || {};
  // counted before the search, so legs running side by side see each other (below)
  ctx.flightLegs = (ctx.flightLegs || 0) + 1;
  const [from, to] = await Promise.all([airportCode(a.from), airportCode(a.to)]);
  if (!from || !to) return { error: `לא זיהיתי שדה תעופה ל-"${!from ? a.from : a.to}" — נסו קוד IATA` };
  if (!ISO.test(String(a.date || ''))) return { error: 'חסר תאריך טיסה (YYYY-MM-DD)' };
  const today = new Date().toISOString().slice(0, 10);
  if (a.date < today) return { error: 'התאריך כבר עבר' };
  const pax = ctx.travellers || {};
  const q = {
    from, to, date: a.date,
    adults: a.adults || pax.adults || 2,
    children: a.children != null ? a.children : (pax.children || 0),
    infants: a.infants || 0,
    cabin: a.cabin,
  };
  let r = await flightSearch.search(q);
  // a 429 is the provider asking for a breath, not a "no": legs searched side by side
  // can trip it — one retry, a little later and staggered by leg (failures aren't cached)
  if (!r.ok && r.reason === 'busy') {
    await new Promise((ok) => setTimeout(ok, 1200 + 600 * Math.min(ctx.flightLegs, 4)));
    r = await flightSearch.search(q);
  }
  const links = r.links || (r.query ? flightSearch.searchLinks(r.query) : null);
  if (!r.ok) {
    const why = ['not_configured', 'not_enabled', 'sandbox', 'capped'].includes(r.reason) ? 'חיפוש המחירים לא מחובר כרגע'
      : r.reason === 'busy' ? 'ספק המחירים עמוס כרגע' : r.reason === 'bad_query' ? 'הבקשה לא תקינה' : 'ספק המחירים לא ענה';
    return { error: why, route: `${airportName(from)} → ${airportName(to)}`, date: a.date, search_links: links };
  }
  let list = r.results.filter((j) => !j.impossible);
  if (a.direct_only) list = list.filter((j) => j.stops === 0);
  const direct = r.results.filter((j) => j.stops === 0);
  const pick = list.slice(0, 5).map((j) => ({
    price_per_adult_ils: j.perAdult || null,
    total_ils: j.price,
    airline: j.carriers.map((c) => c.name).join(' + '),
    flights: j.flightNumbers.join(', '),
    depart: `${j.departDate} ${j.depart}`,
    arrive: `${j.arriveDate} ${j.arrive}`,
    duration: hm(j.minutes),
    stops: j.stops,
    via: j.via,
    checked_bag: j.checkedBag,
    refundable: j.refundable,
  }));
  const out = {
    route: `${airportName(from)} (${from}) → ${airportName(to)} (${to})`,
    date: a.date,
    passengers: { adults: r.query.adults, children: r.query.children, infants: r.query.infants },
    found: r.results.length,
    direct_exists: direct.length > 0,
    cheapest_direct_per_adult_ils: direct.length ? (direct[0].perAdult || direct[0].price) : null,
    options: pick,
    book_on: links,
    note: r.recent ? 'הזול שנמצא ליום הזה ביומיים האחרונים (לא חיפוש חי); המחיר העדכני באתר החיפוש — אנחנו לא מזמינים'
      : r.provider === 'google' ? 'מחירים חיים מגוגל טיסות, למבוגר, יכולים להשתנות; ההזמנה באתר החיפוש — אנחנו לא מזמינים'
        : 'מחירים חיים מהספק, יכולים להשתנות; ההזמנה עצמה באתר החיפוש — אנחנו לא מזמינים',
  };
  // Google's own read of the day against the route's usual price, per adult
  if (r.insights && (r.insights.level || r.insights.typical)) {
    out.price_vs_usual = {
      level: { low: 'זול מהרגיל', typical: 'מחיר רגיל', high: 'יקר מהרגיל' }[r.insights.level] || null,
      typical_range_ils: r.insights.typical,
    };
  }
  // a recent-fares source with nothing for the day knows nothing — it does not mean no flights
  if (!pick.length) out.note = r.recent ? 'אין מחיר אחרון ליום הזה במקור שלנו (זה לא אומר שאין טיסות); לבדוק באתר החיפוש'
    : a.direct_only ? 'אין טיסה ישירה ביום הזה בקו הזה' : 'לא נמצאו טיסות ביום הזה בקו הזה';
  // the neighbouring days are seven more searches on the same provider key — on
  // 2026-12-12 four legs asked for them at once, the provider answered 429 and the legs
  // themselves came back empty. So: one flexible leg per turn, and none beside other legs.
  // ...but the same cache's neighbouring days often do: a cached month is one call, already made
  if (!pick.length && r.recent && !ctx.flexibleDone) {
    ctx.flexibleDone = true;
    try {
      const around = await flightSearch.cheapestAround(q, 3);
      const days = around.ok ? around.days.filter((d) => d.ok && d.price) : [];
      if (days.length) {
        out.nearby_days = days.map((d) => ({ date: d.date, cheapest_ils: d.price, direct_ils: d.direct }));
        out.note += '; יש מחירים לימים הסמוכים (nearby_days)';
      }
    } catch { /* the links are the answer */ }
  }
  if (a.flexible && ctx.flightLegs === 1 && !ctx.flexibleDone) {
    ctx.flexibleDone = true;
    try {
      const around = await flightSearch.cheapestAround(q, 3);
      if (around.ok) out.nearby_days = around.days.filter((d) => d.ok).map((d) => ({ date: d.date, cheapest_ils: d.price, direct_ils: d.direct }));
    } catch { /* the day itself is the answer */ }
  }
  return out;
}

// where to look for hotels: the place itself when the map knows it; otherwise the town
// it names. The place verifier is built for landmarks and stops — a bare town or region
// ("Chania, Crete, Greece") can come back unverified, and on 2026-12-12 that left a
// honeymoon couple with no hotels at all. The weather geocoder knows towns.
async function locate(near) {
  if (!near) return null;
  const v = await verifyPlace(near, { timeoutMs: 6000 }).catch(() => null);
  if (v && v.verdict === 'ok' && v.best) return { lat: v.best.lat, lon: v.best.lon, name: v.best.name, town: false };
  const parts = near.split(',').map((s) => s.trim()).filter(Boolean);
  // the first parts only ("Old Town, Chania, Greece" → Chania): a bare country would
  // put the search in its middle, which is a wrong answer and not a rough one
  for (const part of parts.slice(0, Math.min(2, Math.max(parts.length - 1, 1)))) {
    const g = await weather.geocode(part).catch(() => null);
    if (g && Number.isFinite(g.lat) && Number.isFinite(g.lon)) return { lat: g.lat, lon: g.lon, name: g.name, town: true };
  }
  return null;
}

const nightsBetween = (a, b) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 86400000);

async function hotelPrices(a) {
  if (!ISO.test(String(a.checkin || '')) || !ISO.test(String(a.checkout || ''))) return { error: 'חסרים תאריכי כניסה ויציאה (YYYY-MM-DD)' };
  const nights = nightsBetween(a.checkin, a.checkout);
  if (!(nights > 0 && nights <= 30)) return { error: 'טווח תאריכים לא תקין' };
  const spot = await locate(String(a.near || '').slice(0, 160));
  if (!spot) {
    console.warn(`travel-tools: hotel_prices could not place "${String(a.near).slice(0, 80)}"`);
    return { error: `לא מצאתי במפה את "${a.near}"` };
  }
  const { lat, lon } = spot;
  // a whole town ("Chania") is wider than a landmark — its hotels are not all within 2 km
  const radius = Math.round(Math.min(Math.max(+a.radius_km || (spot.town ? 4 : 2), 0.5), 15) * 1000);
  const book = `https://www.booking.com/searchresults.html?ss=${encodeURIComponent(a.near)}&checkin=${a.checkin}&checkout=${a.checkout}&group_adults=${a.adults || 2}&no_rooms=1&lang=he`;
  const found = await hotels.searchNear({ lat, lon, radius, limit: 25 });
  if (!found.length) {
    console.warn(`travel-tools: hotel_prices found no hotels within ${radius} m of "${String(a.near).slice(0, 80)}"`);
    return { error: 'לא נמצאו מלונות ליד המקום הזה', search_link: book };
  }
  const ids = found.map((h) => h.id).filter(Boolean);
  const prices = ids.length ? await hotels.minPrices({ ids, checkin: a.checkin, checkout: a.checkout, adults: a.adults || 2, currency: 'ILS' }) : {};
  const priced = Object.keys(prices).length > 0;
  let list = found.map((h) => {
    const p = prices[h.id];
    return {
      name: h.name,
      stars: h.stars || null,
      rating: h.rating || null,
      reviews: h.reviewCount || null,
      address: h.address || null,
      distance_m: h.distance != null ? Math.round(h.distance) : null,
      total_ils: p ? Math.round(p.amount) : null,
      per_night_ils: p ? Math.round(p.amount / nights) : null,
    };
  });
  if (a.min_stars) list = list.filter((h) => !h.stars || h.stars >= a.min_stars);
  if (priced) {
    list = list.filter((h) => h.total_ils);
    const cap = +a.max_per_night;
    const under = cap > 0 ? list.filter((h) => h.per_night_ils <= cap) : list;
    // the best value first: rating per shekel would favour hostels; sort by rating within the cap,
    // and fall back to price when nobody rated
    under.sort((x, y) => (y.rating || 0) - (x.rating || 0) || x.per_night_ils - y.per_night_ils);
    const out = {
      near: spot.name || a.near, checkin: a.checkin, checkout: a.checkout, nights,
      hotels: under.slice(0, 6),
      cheapest_per_night_ils: list.length ? Math.min(...list.map((h) => h.per_night_ils)) : null,
      search_link: book,
      note: 'מחירים חיים לחדר זוגי, כוללים מסים שהספק מציג; ההזמנה עצמה באתר — אנחנו לא מזמינים',
    };
    if (cap > 0 && !under.length) out.note = `אין מלון ליד המקום הזה מתחת ל-${cap} ₪ ללילה בתאריכים האלה; הזול ביותר בטבלה`;
    if (cap > 0 && !under.length) out.hotels = list.sort((x, y) => x.per_night_ils - y.per_night_ils).slice(0, 4);
    return out;
  }
  return {
    near: spot.name || a.near, checkin: a.checkin, checkout: a.checkout, nights,
    hotels: list.slice(0, 6),
    note: 'מחירים לא זמינים כרגע — רשימת מלונות קרובים בלבד',
    search_link: book,
  };
}

async function currency(a) {
  const amount = +a.amount;
  if (!Number.isFinite(amount)) return { error: 'חסר סכום' };
  const from = String(a.from || '').toUpperCase().replace('NIS', 'ILS');
  const to = String(a.to || 'ILS').toUpperCase().replace('NIS', 'ILS');
  try {
    const r = await require('./fx').rate(from, to);
    const value = amount * r.rate;
    return { amount, from, to, result: Math.round(value * 100) / 100, rate: Math.round(r.rate * 10000) / 10000, updated: r.updated, note: 'שער יומי ממוצע; בצ׳יינג׳ או בכרטיס האשראי השער בפועל נמוך בכמה אחוזים' };
  } catch (err) {
    return { error: err.status === 400 ? 'מטבע לא מוכר' : 'שירות השערים לא ענה' };
  }
}

async function run(name, a, ctx) {
  if (name === 'search_flights') return flights(a, ctx);
  if (name === 'hotel_prices') return hotelPrices(a);
  if (name === 'convert_currency') return currency(a);
  return null;
}

function detail(name, a) {
  if (name === 'search_flights') return `${String(a.from || '').toUpperCase()} → ${String(a.to || '').toUpperCase()}`.slice(0, 30);
  if (name === 'hotel_prices') return String(a.near || '').split(',')[0].slice(0, 30);
  if (name === 'convert_currency') return `${a.from || ''} → ${a.to || ''}`.toUpperCase();
  return '';
}

module.exports = { DEFS, LABELS, run, detail, _test: { airportCode, nightsBetween } };
