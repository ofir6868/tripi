// Every screen a traveller can stand on, once each, as it is with a real trip in it: the
// pictures the taste test is answered from (docs/ux-rules.md, "מבחן הטעם"). The other scenes
// of the walk follow a motion or a flow and leave fifty frames; a reviewer who has to look at
// all of them looks at none. Here: one picture per screen, in the order they are met.
//
// Used by the nightly walk (scene "screens", real photos) and by tools/qa/promises/look.js
// (a local copy, before a change is live).
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// a screen: its name, where it is, and the taps that lead to it. `trip` is a full trip (stops,
// a flight, a night booked and nights open, an expense, a reminder), `bare` one just made.
const day = (n) => async (page) => {
  // the all-days view is remembered from the last visit
  const list = page.locator('#view-toggle button:not([data-v="days"])').first();
  if (await list.count() && !(await page.locator('.cal-day-list').first().isVisible().catch(() => false))) { await list.click(); await sleep(600); }
  const b = page.locator(`.cds-btn[data-day="${n}"]`); if (await b.count()) { await b.click(); await sleep(600); }
};
const tap = (sel) => async (page) => { const b = page.locator(sel).first(); await b.scrollIntoViewIfNeeded({ timeout: 5000 }).catch(() => {}); await b.click({ timeout: 6000 }); };
const SCREENS = [
  ['home', '/'], ['plan', '/plan'], ['my-trips', '/my'], ['my-trip-menu', '/my', tap('.mt-more')],
  ['trip-top', 'trip'], ['trip-draft', 'draft'], ['trip-day', 'trip', day(2), (p) => p.locator('.cal-day-strip, .cal-day-list').first().evaluate((e) => scrollBy(0, e.getBoundingClientRect().top - 120))],
  ['trip-all-days', 'trip', tap('#view-toggle button[data-v="days"]')],
  ['trip-ready-open', 'trip', tap('#tt-ready .rd-sum')],
  ['stop', 'trip', day(2), tap('.cal-devt[data-item]:not([data-ticon])')],
  ['stop-edit', 'trip', day(2), tap('.cal-devt[data-item]:not([data-ticon])'), tap('.sm-edit')],
  ['flight', 'trip', day(1), tap('.cal-devt[data-ticon]')],
  ['add-stop', 'trip', day(2), tap('.day-add-stop')], ['add-stop-by-hand', 'trip', day(2), tap('.day-add-stop'), tap('.das-manual')],
  ['trip-menu', 'trip', tap('#tt-gear')], ['trip-menu-export', 'trip', tap('#tt-gear'), tap('.more-row[data-sub="export"]')], ['who-is-in', 'trip#friends', tap('text=הזמנת חברים וניהול')], ['dates', 'trip', tap('#dates-chip')],
  ['tzafi', 'trip#recs'], ['friends', 'trip#friends'], ['money', 'trip#budget'], ['money-add', 'trip#budget', tap('.mx-fab')],
  ['hotels', 'trip#hotels'], ['hotel-form', 'trip#hotels', tap('.hg-have')], ['transport', 'trip#transport'],
  ['reminders', 'trip#moments'], ['reminders-offers', 'bare#moments'], ['reminders-empty', 'blank#moments'], ['reminder-form', 'bare#moments', tap('#mo-add')], ['reminder', 'trip#moments', tap('.mo-alarm')],
  ['checklist', 'trip#checklist'], ['checklist-edit', 'trip#checklist', tap('.cl-more')], ['documents', 'trip#docs'], ['nearby', 'trip#nearby'],
  ['where-to-fly', '/where-to-fly'], ['guide', '/destinations/rome'], ['someone-elses-trip', 'visitor'],
];

// the two trips the screens stand on, made with whatever `api(method, path, body)` signs as
async function makeTrips(api, plus, me) {
  const I = (day_number, time_label, title, category, lat, lon, place_query, area = 'רומא') => ({ day_number, time_label, title, category, area, lat, lon, place_query });
  const base = {
    title: 'רומא ופירנצה', destination: 'רומא · פירנצה', country: 'איטליה', emoji: '🇮🇹', days: 6, draft: false, start_date: plus(40), end_date: plus(45),
    destinations: [{ name: 'רומא', country: 'איטליה', query: 'Rome, Italy', lat: 41.9028, lon: 12.4964 }, { name: 'פירנצה', country: 'איטליה', query: 'Florence, Italy', lat: 43.7696, lon: 11.2558 }],
  };
  const items = [
    I(1, '06:10', 'טיסה מתל אביב לרומא', 'נסיעה'), I(1, '12:00', 'קולוסיאום', 'היסטוריה', 41.8902, 12.4922, 'Colosseum, Rome, Italy'), I(1, '15:00', 'הפורום הרומי', 'היסטוריה', 41.8925, 12.4853, 'Roman Forum, Rome, Italy'), I(1, '20:00', 'ארוחת ערב בטרסטוורה', 'אוכל', 41.8896, 12.4697, 'Trastevere, Rome, Italy'),
    I(2, '09:00', 'מוזיאוני הוותיקן והקפלה הסיסטינית', 'תרבות', 41.9065, 12.4536, 'Vatican Museums, Rome, Italy'), I(2, '13:00', 'כיכר פטרוס הקדוש', 'היסטוריה', 41.9022, 12.4567, 'St. Peter\'s Square, Vatican City'), I(2, '17:30', 'פיאצה נבונה', 'אטרקציה', 41.8992, 12.4731, 'Piazza Navona, Rome, Italy'),
    I(3, '10:00', 'גלריה בורגזה', 'תרבות', 41.9142, 12.4921, 'Galleria Borghese, Rome, Italy'), I(3, '16:00', 'מזרקת טרווי', 'אטרקציה', 41.9009, 12.4833, 'Trevi Fountain, Rome, Italy'),
    I(4, '09:30', 'רכבת מרומא לפירנצה', 'נסיעה', null, null, null, 'פירנצה'), I(4, '14:00', 'הדואומו של פירנצה', 'היסטוריה', 43.7731, 11.256, 'Florence Cathedral, Florence, Italy', 'פירנצה'),
    I(5, '10:00', 'גלריית אופיצי', 'תרבות', 43.7677, 11.2553, 'Uffizi Gallery, Florence, Italy', 'פירנצה'), I(5, '18:30', 'שקיעה בפיאצלה מיכלאנג׳לו', 'נוף', 43.7629, 11.2651, 'Piazzale Michelangelo, Florence, Italy', 'פירנצה'),
    I(6, '11:00', 'שוק סן לורנצו', 'קניות', 43.7762, 11.2536, 'Mercato di San Lorenzo, Florence, Italy', 'פירנצה'), I(6, '18:50', 'טיסה מפירנצה לתל אביב', 'נסיעה', null, null, null, 'פירנצה'),
  ];
  const trip = await api('POST', '/api/trips', { ...base, items });
  const bare = await api('POST', '/api/trips', { ...base, title: 'סוף שבוע ברומא', days: 3, end_date: plus(42), items: items.slice(0, 7) });
  // nothing in it that has an hour: what an empty tab looks like
  const blank = await api('POST', '/api/trips', { ...base, title: 'רומא, עוד בלי טיסה', days: 3, end_date: plus(42), items: items.slice(1, 3) });
  // the first thing most people see of a trip: a draft just built, no dates yet
  const draft = await api('POST', '/api/trips', { ...base, title: 'טיול לרומא ופירנצה', draft: true, start_date: null, end_date: null, description: 'שלושה ימים ברומא העתיקה ובוותיקן, ואז רכבת לפירנצה: הדואומו, גלריית אופיצי ושקיעה מעל העיר.', items: items.filter((i) => i.category !== 'נסיעה') });
  const code = `/api/trips/code/${trip.share_code}`;
  await api('POST', `${code}/hotels`, { name: 'Hotel Artemide', night_start: 1, night_end: 2, status: 'booked', price_total: 2400 });
  await api('POST', `${code}/expenses`, { amount: 420, title: 'כרטיסים לקולוסיאום', paid_by: me, category: 'אטרקציות' }).catch(() => {});
  await api('POST', `${code}/moments`, { kind: 'flight', title: 'טיסה מתל אביב לרומא', local_time: `${plus(40)}T06:10`, tz: 'Asia/Jerusalem', lead_minutes: 180 }).catch(() => {});
  return { trip, bare, blank, draft };
}

async function screens(page, shot, { base, trip, bare, blank, draft, visitor, only = [] }) {
  const missed = []; const skipped = [];
  const list = SCREENS.map((s, i) => [String(i + 1).padStart(2, '0'), ...s]).filter(([, name]) => !only.length || only.includes(name));
  for (const [n, name, where, ...taps] of list) {
    try {
      const url = where.replace(/^trip/, `/trip/${trip}`).replace(/^bare/, `/trip/${bare}`).replace(/^blank/, `/trip/${blank}`).replace(/^draft/, `/trip/${draft}`).replace(/^visitor/, `/trip/${visitor}`);
      await page.goto('about:blank'); // a hash alone would not load the page again
      await page.goto(base + url, { waitUntil: 'load' });
      await page.waitForLoadState('networkidle', { timeout: 6000 }).catch(() => {});
      await sleep(900);
      // a guest has nobody to invite: that window is the signed-in owner's (look.js sees it)
      if (name === 'who-is-in' && !(await page.getByText('הזמנת חברים וניהול').first().isVisible())) { skipped.push(name); continue; }
      for (const t of taps) { await t(page); await sleep(700); }
      await sleep(500);
      await shot(`${n}-${name}`, { check: true });
    } catch (e) { missed.push(`${name}: ${String(e.message).split('\n')[0]}`); }
  }
  if (skipped.length) console.log(`screens not there for this visitor: ${skipped.join(', ')}`);
  if (missed.length) throw new Error(`screens not reached: ${missed.join(' | ')}`);
}
module.exports = { SCREENS, screens, makeTrips };
