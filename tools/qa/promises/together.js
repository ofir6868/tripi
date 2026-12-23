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
      const build = () => fetch(`${BASE}${base(trip)}/plan/build`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${me.token}` }, body: JSON.stringify({ auto: true }) }).then((r) => r.status);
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
];
