// Promises that hold only once a trip is lived in: two people on it, a sign-in that ran out,
// a phone in another country, money in two currencies. Every scene here failed on
// 2026-12-23, in the round that went looking where promises.js does not. Same shape as there.
const ACT = { kind: null, id: null, name: null, night_start: null, night_end: null, status: null, stars: null, price_total: null, link: null, note: null, total: null, currency: null, travelers: null, start_date: null, end_date: null, days: null, keep_calendar: null, title: null, description: null, destinations: null, leg: null, moment: null };
const base = (t) => `/api/trips/code/${t.share_code}`;
const text = async (loc) => (await loc.first().innerText()).replace(/\s+/g, ' ');

async function pair({ api, person, romeTrip }, a = 'נועה לוי', b = 'דניאל כהן') {
  const me = await person(a); const friend = await person(b); const trip = await romeTrip(me);
  const { trip: { invite_token: token } } = await api(me, base(trip));
  await api(friend, `${base(trip)}/join`, { method: 'POST', body: { token } });
  return { me, friend, trip, token };
}

module.exports = [
  {
    name: 'signed-out', said: 'הטיול שלי נשאר שלי גם כשההתחברות פגה: אורח ממשיך, ובעל חשבון נכנס וממשיך',
    async run({ BASE, api, person, romeTrip, phone, open, expired, must, sleep }) {
      const guest = await (await fetch(`${BASE}/api/auth/guest`, { method: 'POST' })).json();
      guest.user.is_guest = true;
      const draft = await romeTrip(guest, { draft: true });
      const g = await phone(expired(guest)); await open(g, draft); await sleep(500);
      must(await g.locator('.day-add-stop').count(), 'אורח שחזר אחרי חודש רואה את הטיול שלו כמו זר, בלי לערוך');

      const me = await person('נועה לוי'); const trip = await romeTrip(me);
      const page = await phone(expired(me)); await open(page, trip);
      must(await page.locator('#auth-modal.open').waitFor({ timeout: 5000 }).then(() => true, () => false), 'ההתחברות פגה, ואין שום מסך כניסה');
      must(await page.locator('#auth-email').inputValue() === me.user.email, 'מסך הכניסה לא זוכר את המייל');
      // and an invite waits for the sign-in instead of being thrown away
      const other = await person('דניאל כהן'); const { trip: { invite_token: token } } = await api(me, base(trip));
      const his = await phone(expired(other));
      await his.goto(`${BASE}/trip/${trip.share_code}?join=${token}`); await sleep(2000);
      must((await his.evaluate(() => localStorage.getItem('tripmaker_invites')) || '').includes(token), 'ההזמנה נמחקה מהטלפון כי ההתחברות פגה');
    },
  },
  {
    // Safari empties whatever a page stored itself after a week away; the server's cookie
    // stays (lib/way-back.js). Months pass here by ageing that cookie's own date.
    name: 'long-away', slow: 45, said: 'אורח מוצא את הטיול שלו באותו טלפון גם אחרי חודשים, בלי לעשות כלום',
    async run({ BASE, romeTrip, phone, open, expired, must, sleep, person }) {
      const { read } = require('../../../lib/way-back');
      const { JWT_SECRET } = require('../../../lib/auth');
      const jwt = require('jsonwebtoken');
      const safari = (p) => p.evaluate(async () => {
        localStorage.clear(); sessionStorage.clear(); localStorage.setItem('tm_analytics_optout', '1');
        for (const k of await caches.keys()) await caches.delete(k);
      });
      const cookie = async (p, name) => (await p.context().cookies()).find((c) => c.name === name);
      const inside = (p) => p.evaluate(() => (typeof TRIPMAKER !== 'undefined' && TRIPMAKER.user ? TRIPMAKER.user.id : null));
      const settled = async (p, pathname) => { await p.goto(BASE + pathname); await sleep(2500); };

      const g = await phone(null); await settled(g, '/');
      const guest = await g.evaluate(async () => { await TRIPMAKER.ensureIdentity(); return { token: TRIPMAKER.token, user: TRIPMAKER.user }; });
      const trip = await romeTrip(guest, { draft: true, startIn: 200 });
      const key = await cookie(g, 'tm_key');
      must(key && key.httpOnly && key.path === '/api/' && key.expires - Date.now() / 1000 > 360 * 86400, `אין לאורח זיהוי שנשמר יותר משנה (${key ? `${key.path} httpOnly=${key.httpOnly} ${Math.round((key.expires - Date.now() / 1000) / 86400)} ימים` : `אין עוגייה: ${(await g.context().cookies()).map((c) => c.name).join(',') || 'אף אחת'}`})`);
      must(!(await g.evaluate(() => document.cookie)).includes('tm_key'), 'קוד בעמוד יכול לקרוא את המפתח של האורח');

      // half a year later, on the same phone
      const secret = require('crypto').createHmac('sha256', JWT_SECRET).update('tripmaker way back').digest('hex');
      const age = async (p, days) => {
        const k = await cookie(p, 'tm_key'); const n = jwt.verify(k.value, secret); const iat = Math.floor(Date.now() / 1000) - days * 86400;
        await p.context().addCookies([{ ...k, value: jwt.sign({ who: n.who, guest: n.guest, iat, exp: iat + 400 * 86400 }, secret) }]);
      };
      await age(g, 180); await safari(g); await settled(g, '/my');
      must((await g.locator('#my-wrap').innerText()).includes('רומא בבדיקה'), 'אחרי חצי שנה "הטיולים שלי" ריק');
      must(!(await g.locator('#auth-modal.open').count()), 'אורח שחזר נתקל במסך כניסה');
      must(read({ headers: { cookie: `tm_key=${(await cookie(g, 'tm_key')).value}` } }).iat > Date.now() / 1000 - 600, 'הביקור לא חידש את הזיהוי');
      await safari(g); await open(g, trip); await sleep(1200);
      must(await g.locator('.day-add-stop').count(), 'הטיול עצמו נפתח לאורח שחזר כמו לזר, בלי לערוך');
      await safari(g); await settled(g, '/');
      must((await g.locator('#home-trips').innerText()).includes('רומא בבדיקה'), 'דף הבית לא מכיר את האורח שחזר');
      await safari(g); await settled(g, '/destinations');
      must(await inside(g) === guest.user.id && await g.locator('.site-header .nav-trips').count(), 'במדריכים אין לאורח שחזר דרך לטיולים');
      // a new trip after a clean-up joins the old one instead of starting another guest
      await safari(g); await settled(g, '/plan');
      must(await g.evaluate(async () => (await TRIPMAKER.ensureIdentity()).id) === guest.user.id, 'טיול שני נפתח על אורח חדש, והראשון אבד');

      // whoever has only the old sign-in, even one that ran out, is kept from the next visit on
      const old = await (await fetch(`${BASE}/api/auth/guest`, { method: 'POST' })).json(); old.user.is_guest = true;
      await romeTrip(old, { draft: true });
      const o = await phone(null); await settled(o, '/');
      await o.evaluate((a) => { localStorage.setItem('tripmaker_token', a.token); localStorage.setItem('tripmaker_user', JSON.stringify(a.user)); }, expired(old));
      await settled(o, '/'); await safari(o); await settled(o, '/my');
      must(await inside(o) === old.user.id, 'אורח ותיק לא זוהה אחרי שהאחסון נמחק');

      // deleting everything leaves nothing to come back with
      await o.locator('#nav-menu-btn').click(); await o.locator('#nav-settings').click(); await sleep(600);
      await o.locator('#settings-delete').click(); await o.locator('#delete-account .auth-submit').click(); await sleep(3000);
      must(!(await cookie(o, 'tm_key')) && !(await cookie(o, 'tm_back')) && await inside(o) === null, 'אחרי מחיקת הנתונים הדפדפן עוד זוכר את האורח');

      // an account: recognized the same way, and signed out for good when it says so
      const me = await person('נועה לוי'); const a = await phone(null); await settled(a, '/');
      await a.evaluate((x) => { localStorage.setItem('tripmaker_token', x.token); localStorage.setItem('tripmaker_user', JSON.stringify(x.user)); }, me);
      await settled(a, '/'); await safari(a); await settled(a, '/my');
      must(await inside(a) === me.user.id, 'בעל חשבון נזרק החוצה כשהטלפון ניקה את האחסון');
      await a.locator('#nav-menu-btn').click(); await a.locator('#nav-logout').click(); await sleep(2500);
      await settled(a, '/my');
      must(await inside(a) === null && !(await cookie(a, 'tm_key')), 'יציאה מהחשבון לא הוציאה');
      must(await a.locator('#auth-modal.open').count(), 'מי שיצא ופתח את "הטיולים שלי" לא קיבל מסך כניסה');
      // and a phone that never planned here is nobody
      const s = await phone(null); await open(s, trip); must(await inside(s) === null && !(await s.locator('.day-add-stop').count()), 'זר עורך טיול של אורח');
    },
  },
  {
    name: 'guest-login', said: 'אורח שנכנס לחשבון שלו שומר את הכול: פריטים אישיים, מה שסימן ומה ששילם',
    async run({ BASE, api, person, romeTrip, must, db }) {
      const guest = await (await fetch(`${BASE}/api/auth/guest`, { method: 'POST' })).json();
      const trip = await romeTrip(guest, { draft: true });
      await api(guest, `${base(trip)}/checklist`);
      await api(guest, `${base(trip)}/checklist/items`, { method: 'POST', body: { title: 'תרופות אישיות', scope: 'personal' } });
      await api(guest, `${base(trip)}/expenses`, { method: 'POST', body: { amount: 300, title: 'כרטיסים' } });
      const me = await person('נועה לוי');
      const { mergeGuestInto } = require('../../../lib/guest');
      await mergeGuestInto({ connect: async () => ({ query: (...a) => db.query(...a), release() {} }) }, guest.user.id, me.user.id);
      const list = await api(me, `${base(trip)}/checklist`);
      must(list.items.some((i) => i.title === 'תרופות אישיות'), 'הפריט האישי של האורח נעלם בכניסה');
      const t = await api(me, base(trip));
      must(t.expenses[0].paid_by === 'נועה לוי', `ההוצאה נשארה על שם "${t.expenses[0].paid_by}"`);
    },
  },
  {
    name: 'one-build', said: 'הטיול נבנה פעם אחת, גם אם פתחו אותו בשני מכשירים באמצע הבנייה',
    async run({ BASE, api, person, romeTrip, says, must }) {
      const me = await person('נועה לוי');
      const stop = (day_number, title) => ({ day_number, time_label: '10:00', title, note: '', place_query: `${title}, Nafplio, Greece`, category: 'תרבות', area: 'נאפליו', cost: null, cost_currency: null });
      says('itinerary', 'נאפליו', { items: [stop(1, 'מבצר פלמידי'), stop(2, 'העיר העתיקה')] });
      const trip = await api(me, '/api/trips', { method: 'POST', body: { title: 'נאפליו', destination: 'נאפליו', country: 'יוון', days: 2, draft: true, plan_state: { autobuild: true }, destinations: [{ name: 'נאפליו', country: 'יוון', lat: 37.56, lon: 22.8 }], items: [] } });
      const build = () => fetch(`${BASE}${base(trip)}/plan/build`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-ai-ok': '1', authorization: `Bearer ${me.token}` }, body: JSON.stringify({ auto: true }) }).then((r) => r.status);
      const got = await Promise.all([build(), build()]);
      const titles = (await api(me, base(trip))).items.map((i) => i.title).sort();
      must(titles.length && new Set(titles).size === titles.length, `שני המכשירים בנו (${got}), וכל תחנה פעמיים: ${titles}`);
    },
  },
  {
    name: 'two-editors', said: 'שניים עורכים יחד, ואף אחד לא מוחק לשני את השינוי',
    async run(x) {
      const { api, phone, open, must, sleep } = x;
      const { me, friend, trip } = await pair(x);
      const get = async () => api(me, base(trip));
      const stop = async (t) => (await get()).items.find((i) => i.title === t);
      await api(me, `${base(trip)}/expenses`, { method: 'POST', body: { amount: 100, title: 'מלון', split_among: ['נועה לוי', 'דניאל כהן'] } });
      const his = await phone(friend); await open(his, trip);
      // she moves the Colosseum to day 2 while his page is open; he writes a note on it
      const col = await stop('קולוסיאום');
      await api(me, `${base(trip)}/items/${col.id}`, { method: 'PATCH', body: { day_number: 2, time_label: '16:00' } });
      const edit = async (t, fill) => {
        await his.locator('.cal-devt[data-item]', { hasText: t }).first().click(); await his.locator('.sm-edit').click();
        await fill(); await his.locator('.se-save').click(); await sleep(900);
      };
      await edit('קולוסיאום', async () => { await his.locator('.se-more summary').click(); await his.locator('.se-note').fill('להזמין כרטיסים'); });
      const now = await stop('קולוסיאום');
      must(now.day_number === 2 && now.time_label === '16:00' && now.note === 'להזמין כרטיסים', `ההערה שלו החזירה את התחנה שהיא הזיזה: יום ${now.day_number}, ${now.time_label}`);
      // she deletes a stop; saving it on his page says so and takes it off, instead of keeping a ghost
      await open(his, trip);
      await api(me, `${base(trip)}/items/${(await stop('הפורום הרומי')).id}`, { method: 'DELETE' });
      await edit('הפורום הרומי', () => his.locator('.se-time').fill('17:00'));
      must(!(await his.locator('.cal-devt[data-item]', { hasText: 'הפורום הרומי' }).count()), 'תחנה שהיא מחקה נשארת אצלו במסך');
      // she fixes an amount; he fixes the name
      await open(his, trip, '#budget');
      const e = (await get()).expenses[0];
      await api(me, `${base(trip)}/expenses/${e.id}`, { method: 'PUT', body: { amount: 450 } });
      await his.locator('.mx-row').first().click(); await his.locator('.mx-what').fill('מלון ארטמידה'); await his.locator('.mx-save').click(); await sleep(900);
      const after = (await get()).expenses[0];
      must(+after.amount === 450 && after.title === 'מלון ארטמידה', `תיקון השם החזיר את הסכום הישן: ${after.title} ${after.amount}`);
    },
  },
  {
    name: 'who-owes', said: 'מי חייב למי נשאר נכון אחרי שינוי שם, עם שני אנשים באותו שם, ואם שניהם לחצו ״הועבר״',
    async run(x) {
      const { api, phone, open, must, sleep } = x;
      const { me, friend, trip } = await pair(x, 'דנה', 'דנה');
      await api(me, `${base(trip)}/expenses`, { method: 'POST', body: { amount: 200, title: 'רכב', paid_by: 'דנה', split_among: ['דנה', 'דנה (2)'] } });
      await api(me, '/api/me', { method: 'PATCH', body: { name: 'דנה לוי' } }); me.user.name = 'דנה לוי';
      const a = await phone(me); const b = await phone(friend);
      await open(a, trip, '#budget'); await open(b, trip, '#budget'); await sleep(600);
      must(/מגיע לך ₪100/.test(await text(a.locator('.bp-body'))), `אחרי שינוי שם החשבון השתנה: ${(await text(a.locator('.bp-body'))).slice(0, 160)}`);
      for (const p of [a, b]) { await p.locator('.mx-paid').first().click(); await sleep(200); await p.locator('.mx-paid').first().click(); await sleep(900); }
      await open(a, trip, '#budget'); await sleep(600);
      must(/הכל סגור/.test(await text(a.locator('.bp-body'))), `שניהם לחצו "הועבר" וההעברה נרשמה פעמיים: ${(await text(a.locator('.bp-body'))).slice(0, 160)}`);
    },
  },
  {
    name: 'currency', said: 'החלפת מטבע הטיול ממירה את הסכומים, וחזרה מחזירה בדיוק את מה שהיה',
    async run(x) {
      const { api, must } = x;
      const { me, trip } = await pair(x);
      await api(me, `${base(trip)}/expenses`, { method: 'POST', body: { amount: 370, title: 'ארוחה', split_among: ['נועה לוי', 'דניאל כהן'] } });
      await api(me, `${base(trip)}/hotels`, { method: 'POST', body: { name: 'Hotel Artemide', night_start: 1, night_end: 3, status: 'booked', price_total: 2400 } });
      const swap = async (currency) => { await api(me, `${base(trip)}/budget`, { method: 'PUT', body: { currency, travelers: 2 } }); const t = await api(me, base(trip)); return [+t.expenses[0].amount, +t.hotels[0].price_total]; };
      const eur = await swap('EUR');
      must(eur[0] === 92.5 && eur[1] === 600, `₪370 ו-₪2,400 הפכו ל-€${eur.join(' ו-€')}`);
      const ils = await swap('ILS');
      must(ils[0] === 370 && ils[1] === 2400, `חזרה לשקל נתנה ₪${ils.join(' ו-₪')}`);
    },
  },
  {
    name: 'abroad', said: 'בטלפון שכבר בניו יורק, התאריכים והיום של הטיול נכונים',
    async run({ person, romeTrip, phone, open, must }) {
      const me = await person('נועה לוי'); const trip = await romeTrip(me);
      const days = [];
      for (const zone of ['Asia/Jerusalem', 'America/New_York']) {
        const page = await phone(me, { zone }); await open(page, trip);
        days.push((await page.locator('.cds-btn').allInnerTexts()).map((t) => t.replace(/\s+/g, ' ')).join(' '));
      }
      must(days[0] === days[1], `בישראל "${days[0]}", ובניו יורק "${days[1]}"`);
      // one in the morning on the second day of the trip is the second day
      const now = await romeTrip(me, { startIn: -1 });
      const page = await phone(me);
      await page.clock.install({ time: new Date(new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jerusalem' }) + 'T01:00:00+02:00') });
      await open(page, now);
      const active = await text(page.locator('.cds-btn.active'));
      must(/2/.test(active), `באחת בלילה של היום השני הדף נפתח על ${active}`);
    },
  },
  {
    name: 'chat-shorten', said: 'צפי מקצר את הטיול ומוחק את היום האחרון בהצעה אחת, וביטול מחזיר את שניהם',
    async run({ api, person, romeTrip, phone, open, ask, says, must, RECS, OP }) {
      const me = await person('נועה לוי'); const trip = await romeTrip(me); const page = await phone(me);
      const get = async () => { const t = await api(me, base(trip)); return { days: t.trip.days, last: t.items.some((i) => i.title === 'מזרקת טרווי') }; };
      const last = (await api(me, base(trip))).items.find((i) => i.title === 'מזרקת טרווי');
      says('trip_recs_edit', 'תקצר לשלושה ימים', { ...RECS, text: 'קיצרתי.', ops: [{ ...OP, action: 'delete', id: last.id }], actions: [{ ...ACT, kind: 'dates_set', days: 3 }] });
      await open(page, trip, '#recs');
      await ask(page, 'תקצר לשלושה ימים');
      await page.locator('.pc-accept').last().click();
      await page.locator('.plan-card.pc-applied, .plan-card.pc-rejected').last().waitFor();
      let t = await get();
      must(t.days === 3 && !t.last, `אחרי אישור: ${t.days} ימים, והתחנה של היום האחרון ${t.last ? 'עדיין שם' : 'נמחקה'}`);
      await page.locator('.pc-undo').last().click(); await page.locator('.plan-card.pc-undone').waitFor();
      t = await get();
      must(t.days === 4 && t.last, `אחרי ביטול: ${t.days} ימים, והתחנה ${t.last ? 'חזרה' : 'לא חזרה'}`);
    },
  },
  {
    name: 'country-days', said: 'מספר הימים של מדינה משתנה מהכותרת שלה: התאריכים, המלון והתזכורת זזים איתו, אף תחנה לא נעלמת, וביטול מחזיר הכול',
    async run({ api, person, phone, open, must, sleep, plus }) {
      const me = await person('נועה לוי');
      const I = (day_number, time_label, title, area, place_query, lat, lon, category = 'תרבות') => ({ day_number, time_label, title, category, area, place_query, lat, lon });
      const trip = await api(me, '/api/trips', { method: 'POST', body: {
        title: 'תאילנד ולאוס', destination: 'תאילנד · לאוס', country: 'תאילנד, לאוס', days: 6, start_date: plus(30), end_date: plus(35),
        destinations: [{ name: 'תאילנד', country: 'תאילנד', query: 'Thailand', lat: 15.5, lon: 101.4 }, { name: 'לאוס', country: 'לאוס', query: 'Laos', lat: 19.6, lon: 102.6 }],
        items: [
          I(1, '10:00', 'וואט פו', 'תאילנד', 'Wat Pho, Bangkok, Thailand', 13.7465, 100.493), I(2, '10:00', 'שוק צ׳אטוצ׳אק', 'תאילנד', 'Chatuchak, Bangkok, Thailand', 13.7999, 100.5506),
          I(3, '10:00', 'לומפיני', 'תאילנד', 'Lumphini Park, Bangkok, Thailand', 13.7307, 100.5418),
          I(4, '08:00', 'טיסה ללואנג פרבאנג', 'לאוס', null, null, null, 'נסיעה'), I(4, '15:00', 'הר פוסי', 'לאוס', 'Mount Phousi, Luang Prabang, Laos', 19.8903, 102.137),
          I(5, '10:00', 'מפלי קואנג סי', 'לאוס', 'Kuang Si Waterfall, Luang Prabang, Laos', 19.7493, 101.9921), I(6, '10:00', 'שוק הלילה', 'לאוס', 'Night Market, Luang Prabang, Laos', 19.8915, 102.1376),
        ] } });
      await api(me, `${base(trip)}/hotels`, { method: 'POST', body: { name: 'Villa Mekong', night_start: 4, night_end: 5, status: 'booked' } });
      const full = await api(me, base(trip));
      const flight = full.items.find((i) => i.category === 'נסיעה');
      const offer = (await api(me, `${base(trip)}/moments`)).suggestions.find((x) => x.source && x.source.item === flight.id);
      await api(me, `${base(trip)}/moments`, { method: 'POST', body: { kind: 'flight', title: offer.title, local_time: `${offer.date}T${offer.time}`, tz: offer.tz, lead_minutes: 60, source: offer.source } });
      const see = async () => {
        const t = await api(me, base(trip));
        const m = (await api(me, `${base(trip)}/moments`)).moments.find((x) => x.kind === 'flight');
        return { days: t.trip.days, end: String(t.trip.end_date).slice(0, 10), stops: t.items.map((i) => `${i.title}@${i.day_number}`).sort().join(' '), bed: t.hotels.map((h) => `${h.night_start}-${h.night_end}`).join(), rings: m ? m.local_time.slice(0, 10) : '' };
      };
      const before = await see();
      const page = await phone(me);
      await open(page, trip);
      const list = async () => { await page.locator('#view-toggle button[data-v="days"]').click(); await page.locator('.dv-stay').first().waitFor(); };
      await list();
      const land = (name) => page.locator('.dv-land', { hasText: name }).first();
      const press = async (name, which, times = 1) => {
        const btn = `.dv-stay-btn[data-step="${which}"]`;
        await land(name).locator(btn).click({ trial: true });
        // the taps of one change come within its half second, as a thumb does it. Through the
        // driver a slow runner spread them over two changes, and the scene read the trip
        // between them ("7 ימים", Dec 25 2026: twice on main with nothing broken)
        await page.evaluate(([country, sel, n]) => {
          for (let i = 0; i < n; i++) [...document.querySelectorAll('.dv-land')].find((x) => x.textContent.includes(country)).querySelector(sel).click();
        }, [name, btn, times]);
        await page.locator('.tm-undo.in').waitFor(); await sleep(300);
      };
      // two more days in Thailand: Laos, its bed and its flight's reminder go two days later
      await press('תאילנד', 1, 2);
      let now = await see();
      must(now.days === 8 && now.end === plus(37), `יומיים נוספו לתאילנד, והטיול באורך ${now.days} ימים ומסתיים ב-${now.end}`);
      must(/טיסה ללואנג פרבאנג@6/.test(now.stops) && now.bed === '6-7', `לאוס הייתה אמורה לזוז ליום 6: ${now.stops}, המלון בלילות ${now.bed}`);
      must(before.rings === plus(33) && now.rings === plus(35), `התזכורת לטיסה הייתה אמורה לזוז ל-${plus(35)}, והיא ב-${now.rings}`);
      await page.locator('.tm-undo .tu-act').click(); await sleep(1500);
      now = await see();
      must(JSON.stringify(now) === JSON.stringify(before), `ביטול לא החזיר את הטיול כמו שהיה: ${JSON.stringify(now)} במקום ${JSON.stringify(before)}`);
      // one day less in Laos, where every day has something: nothing is deleted
      await press('לאוס', -1);
      now = await see();
      const names = (s) => s.replace(/@\d+/g, '');
      must(now.days === 5 && names(now.stops) === names(before.stops), `יום ירד מלאוס (${now.days} ימים), והתחנות: ${now.stops}`);
      await open(page, trip); await list();
      const said = await land('לאוס').locator('.dv-stay-n').innerText();
      must(said === '2 ימים', `אחרי טעינה, בכותרת של לאוס כתוב "${said}"`);
      // whoever only looks at the trip has no buttons
      const guest = await phone(null);
      await open(guest, trip);
      await guest.locator('#view-toggle button[data-v="days"]').click(); await guest.locator('.dv-land-head').first().waitFor();
      must(!(await guest.locator('.dv-stay').count()), 'מי שרק צופה בטיול רואה כפתורים לשינוי הימים');
    },
  },
  {
    name: 'reminder-true', said: 'תזכורת זזה עם המלון, לא מצלצלת על טיסה שנמחקה, ולא מצלצלת שוב אחרי ביטול מחיקה',
    async run({ api, person, romeTrip, phone, open, must, sleep, plus, db }) {
      const me = await person('נועה לוי'); const trip = await romeTrip(me); const page = await phone(me);
      const moments = async () => (await api(me, `${base(trip)}/moments`)).moments;
      await api(me, `${base(trip)}/hotels`, { method: 'POST', body: { name: 'Hotel Artemide', night_start: 1, night_end: 3, status: 'booked' } });
      for (const t of [/Artemide/, /טיסה/]) {
        await open(page, trip, '#moments');
        await page.locator('.mo-offer', { hasText: t }).first().click(); await page.locator('#mo-form .mo-save').click(); await sleep(900);
      }
      must((await moments()).length === 2, 'שתי התזכורות לא נשמרו');
      await api(me, `${base(trip)}/dates`, { method: 'PUT', body: { start_date: plus(44) } }); await sleep(600);
      const hotel = (await moments()).find((m) => /Artemide/.test(m.title));
      must(hotel.local_time.startsWith(plus(44)), `הטיול זז לשבועיים אחרי, והצ׳ק-אין עדיין מצלצל ב-${hotel.local_time}`);
      const leg = (await api(me, base(trip))).items.find((i) => /טיסה/.test(i.title));
      await api(me, `${base(trip)}/items/${leg.id}`, { method: 'DELETE' }); await sleep(300);
      must(!(await moments()).some((m) => /טיסה/.test(m.title)), 'הטיסה נמחקה והתזכורת שלה עוד תצלצל');
      await db.query('UPDATE trip_moments SET notified_at = now(), reached = 1 WHERE id = $1', [hotel.id]);
      await open(page, trip, '#moments');
      await page.locator('.mo-alarm').first().click(); await page.locator('.mo-del').click(); await page.locator('.tm-undo .tu-act').click(); await sleep(1200);
      const back = (await moments())[0];
      must(back && back.notified_at, 'תזכורת שכבר צלצלה, נמחקה וחזרה בביטול, תצלצל שוב');
    },
  },
  {
    name: 'invite-retry', said: 'הזמנה שנפתחה בלי קליטה עובדת כשהקליטה חוזרת',
    async run({ BASE, api, person, romeTrip, phone, must, sleep }) {
      const me = await person('נועה לוי'); const friend = await person('דניאל כהן'); const trip = await romeTrip(me);
      const { trip: { invite_token: token } } = await api(me, base(trip));
      const his = await phone(friend); let n = 0;
      await his.route('**/join', (r) => (n++ ? r.continue() : r.abort()));
      await his.goto(`${BASE}/trip/${trip.share_code}?join=${token}`); await sleep(2000);
      await his.goto(`${BASE}/trip/${trip.share_code}`); await sleep(2000);
      const { participants } = await api(me, base(trip));
      must(participants.some((p) => p.name === 'דניאל כהן'), 'הבקשה הראשונה נפלה, וההזמנה נשכחה');
    },
  },
  {
    // Until 2026-12-24 a forgotten password was the end of the account (lib/password-reset.js)
    name: 'forgot-password', slow: 30, said: 'שכחתי סיסמה: קישור במייל, סיסמה חדשה, והטיולים שלי מחכים. מי שהיה בפנים קודם, בחוץ',
    async run({ BASE, api, romeTrip, phone, must, sleep, mails }) {
      const email = `qa-${Date.now().toString(36)}@somebody.co`;
      const old = await api(null, '/api/auth/register', { method: 'POST', body: { name: 'נועה לוי', email, password: 'before-1' } });
      const trip = await romeTrip(old);
      const page = await phone(null);
      const ask = async () => {
        await page.goto(`${BASE}/my`); await sleep(1200);
        await page.evaluate(() => openAuthModal(null, 'login'));
        await page.locator('#auth-forgot').click();
        must(!(await page.locator('#auth-password').isVisible()), 'שכחתי סיסמה, והמסך עדיין מבקש סיסמה');
        await page.locator('#auth-email').fill(email); await page.locator('#auth-submit').click();
        await page.locator('.auth-modal[data-sent]').waitFor(); await sleep(700);
        const got = mails(email); return got[got.length - 1];
      };
      const first = await ask(); must(first, 'המסך אמר שהקישור בדרך, ושום מייל לא יצא');
      must(!/נועה|רומא/.test(first.text + first.html), 'המייל מספר למי ששייכת הכתובת על בעל החשבון');
      const second = await ask();
      const link = (m) => `${BASE}/reset#${/reset#([\w-]+)/.exec(m.text)[1]}`;
      must(link(first) !== link(second), 'שני מיילים עם אותו קישור');

      // the older link gave way to the newer one
      const use = async (url, password) => {
        await page.goto('about:blank'); await page.goto(url);
        must(!(await page.evaluate(() => location.hash)), 'הסוד נשאר בשורת הכתובת');
        await page.locator('#reset-pass').fill(password); await page.locator('#reset-submit').click();
      };
      await use(link(first), 'after-22'); await page.locator('#reset-over').waitFor();
      await sleep(1100); // a sign-in and its end inside one second are the same second
      await use(link(second), 'after-22'); await page.waitForURL('**/my');
      await page.locator('text=רומא בבדיקה').first().waitFor();

      // the clean-up reaches an instance that already knew within half a minute (lib/auth.js); here at once
      const me = await fetch(`${BASE}/api/me`, { headers: { authorization: `Bearer ${old.token}` } });
      must(me.status === 401, 'מי שהיה מחובר עם הסיסמה הישנה עדיין בפנים');
      const login = (password) => fetch(`${BASE}/api/auth/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password }) });
      must((await login('before-1')).status === 401, 'הסיסמה הישנה עדיין עובדת');
      const back = await (await login('after-22')).json();
      must((await api(back, `/api/trips/code/${trip.share_code}`)).trip.id === trip.id, 'הסיסמה החדשה לא מגיעה לטיול');
      await use(link(second), 'again-333'); await page.locator('#reset-over').waitFor();
      must((await login('again-333')).status === 401, 'אותו קישור עבד פעמיים');
      // a stranger's address gets the same words, and no mail
      const nobody = `nobody-${Date.now()}@somebody.co`;
      const r = await fetch(`${BASE}/api/auth/forgot`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: nobody }) });
      must(r.status === 200 && (await r.text()) === '{"ok":true}', 'התשובה מגלה שאין חשבון עם הכתובת'); await sleep(500);
      must(!mails(nobody).length, 'מייל יצא לכתובת שאין לה חשבון');
    },
  },
  {
    // Until 2026-12-28 whoever was in on another phone stayed in (routes/auth.js)
    name: 'change-password', said: 'שינוי סיסמה בהגדרות: הדפדפן הזה נשאר מחובר, בכל הלשוניות, ומכשיר אחר יוצא',
    async run({ BASE, api, romeTrip, phone, open, must, sleep }) {
      const email = `qa-${Date.now().toString(36)}@example.test`;
      const me = await api(null, '/api/auth/register', { method: 'POST', body: { name: 'נועה לוי', email, password: 'before-1' } });
      const trip = await romeTrip(me);
      const other = await api(null, '/api/auth/login', { method: 'POST', body: { email, password: 'before-1' } });
      const [mine, lost] = [await phone(me), await phone(other)];
      await open(lost, trip);
      const tab = await mine.context().newPage(); await open(tab, trip);
      await mine.goto(`${BASE}/my`); await sleep(1200);
      await mine.locator('#nav-menu-btn').click(); await mine.locator('#nav-settings').click(); await sleep(700);
      await mine.locator('#settings-current').fill('before-1');
      await mine.locator('#settings-new').fill('after-22'); await mine.locator('#settings-new2').fill('after-22');
      await sleep(1100); // a sign-in and its end inside one second are the same second
      await mine.locator('#settings-pass-submit').click();
      await mine.locator('#settings-pass-success', { hasText: 'במכשירים אחרים' }).waitFor();
      const whoIs = (p) => p.evaluate(() => TRIPMAKER.api('/api/me').then((u) => u.id, () => null));
      const token = (p) => p.evaluate(() => localStorage.getItem('tripmaker_token'));
      must(await whoIs(tab) === me.user.id && await token(tab), 'לשונית שנייה באותו דפדפן יצאה מהחשבון');
      await mine.goto(`${BASE}/my`); await mine.locator('text=רומא בבדיקה').first().waitFor();
      must(await whoIs(mine) === me.user.id, 'הדפדפן שבו שונתה הסיסמה יצא מהחשבון');
      must(await whoIs(lost) === null && !(await token(lost)), 'המכשיר האחר עדיין מחובר');
      await lost.locator('#auth-modal.open').waitFor();
      // and its cookie does not bring it back in (lib/way-back.js)
      const back = await fetch(`${BASE}/api/me`, { headers: { authorization: `Bearer ${other.token}` } });
      must(back.status === 401, 'המפתח הישן עדיין פותח');
    },
  },
  {
    name: 'gallery', said: 'טיול שפורסם בגלריה מופיע בדפים הציבוריים, ומי שהוריד, ערך או מחק אותו רואה את זה שם',
    async run({ BASE, api, person, romeTrip, must, sleep, db }) {
      // these pages are printed from a copy of the published trips (lib/public-trips.js)
      const me = await person('נועה לוי'); const trip = await romeTrip(me);
      const name = `גלריה ${Date.now().toString(36)}`;
      const patch = (body) => api(me, `/api/trips/${trip.id}`, { method: 'PATCH', body });
      const page = async (url) => { const r = await fetch(BASE + url); return { status: r.status, html: await r.text() }; };
      const shown = async (title) => (await page('/itineraries')).html.includes(title);
      // the copy is renewed behind the answer, so give it a moment, as a person would
      const soon = async (ok) => { for (let i = 0; i < 20; i++) { if (await ok()) return true; await sleep(150); } return false; };
      await db.query('UPDATE trips SET title = $2 WHERE id = $1', [trip.id, name]);
      must(!(await shown(name)), 'טיול פרטי מופיע בגלריה');
      await patch({ is_public: true });
      must(await soon(() => shown(name)), 'הטיול פורסם ולא מופיע בגלריה');
      must((await page(`/itineraries/${trip.id}`)).status === 200, 'לטיול שפורסם אין דף');
      const stop = (await api(me, base(trip))).items.find((i) => i.title === 'וילה בורגזה');
      await api(me, `${base(trip)}/items/${stop.id}`, { method: 'PATCH', body: { title: 'גני בורגזה' } });
      must(await soon(async () => (await page(`/itineraries/${trip.id}`)).html.includes('גני בורגזה')), 'תחנה שונתה, והדף הציבורי מראה את הישנה');
      await patch({ is_public: false });
      must(await soon(async () => !(await shown(name))), 'הטיול הוסר מהגלריה ועדיין מופיע בה');
      must((await page(`/itineraries/${trip.id}`)).status === 404, 'הטיול הוסר והדף שלו עדיין פתוח');
      await patch({ is_public: true }); must(await soon(() => shown(name)), 'פרסום חוזר לא הופיע');
      await api(me, `/api/trips/${trip.id}`, { method: 'DELETE' });
      must(await soon(async () => !(await shown(name))), 'הטיול נמחק ועדיין מופיע בגלריה');
    },
  },
];
