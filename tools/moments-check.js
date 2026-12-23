// The moments (lib/moments.js), checked with no network, no key and no database: the
// clock arithmetic a missed bus hangs on (a local hour in a named zone → the instant,
// across a DST edge), the cleaner that refuses to guess a zone, the push copy, and the
// chat's moment_add action (lib/plan-actions.js) — shape, description, and that the
// action schema stays a strict one OpenAI will accept. Part of `npm test` (tools/check.js).
process.env.DATABASE_URL = '';

const assert = require('assert');
const moments = require('../lib/moments');
const actions = require('../lib/plan-actions');
const kinds = require('../public/js/moment-kinds');

let failed = 0;
const check = (name, fn) => {
  const bad = (err) => { failed++; console.log(`  ✗ ${name}\n    ${err.message}`); };
  try {
    const r = fn();
    if (r && r.then) waiting.push(r.then(() => console.log(`  ✓ ${name}`), bad)); else console.log(`  ✓ ${name}`);
  } catch (err) { bad(err); }
};
const waiting = [];

// ---- the clock ----
check('zone: Tokyo 08:30 is 23:30Z the night before', () => {
  assert.strictEqual(moments.zonedToUtc('2026-07-10T08:30', 'Asia/Tokyo').toISOString(), '2026-07-09T23:30:00.000Z');
});
check('zone: Jerusalem keeps summer and winter apart', () => {
  assert.strictEqual(moments.zonedToUtc('2026-07-10T08:30', 'Asia/Jerusalem').toISOString(), '2026-07-10T05:30:00.000Z');
  assert.strictEqual(moments.zonedToUtc('2026-01-10T08:30', 'Asia/Jerusalem').toISOString(), '2026-01-10T06:30:00.000Z');
});
check('zone: a round trip returns the same wall clock', () => {
  for (const [local, tz] of [['2026-03-28T23:15', 'Europe/Paris'], ['2026-11-01T01:30', 'America/New_York'], ['2026-12-31T23:59', 'Pacific/Auckland']]) {
    assert.strictEqual(moments.utcToZoned(moments.zonedToUtc(local, tz), tz), local, `${local} ${tz}`);
  }
});
check('zone: only real IANA names pass', () => {
  assert(moments.validTz('Asia/Tokyo'));
  assert(moments.validTz('America/Argentina/Buenos_Aires'));
  assert(!moments.validTz('Mars/Olympus'));
  assert(!moments.validTz(''));
  assert(!moments.validTz(null));
});

// ---- the cleaner ----
const trip = { id: 1, days: 7, start_date: '2026-07-08', destinations: [{ name: 'טוקיו', country: 'יפן', lat: 35.68, lon: 139.69 }] };
check('clean: a bus with its ticket, filed on the right trip day', () => {
  const m = moments.cleanMoment({ kind: 'transport', title: ' אוטובוס לקיוטו ', local_time: '2026-07-10T08:30', tz: 'Asia/Tokyo', details: { code: 'AB12', link: 'not-a-url', nope: 'x' }, docs: ['bus.jpg', { name: 'a.pdf', size: 12, message: 'm1', attachment: 'att==1', mime: 'application/pdf' }] }, trip);
  assert.strictEqual(m.title, 'אוטובוס לקיוטו');
  assert.strictEqual(m.lead_minutes, 45);
  assert.strictEqual(m.stop, 3);
  assert.deepStrictEqual(m.details, { code: 'AB12' });
  assert.deepStrictEqual(m.docs[0], { name: 'bus.jpg' });
  assert.deepStrictEqual(m.docs[1], { name: 'a.pdf', size: 12, message: 'm1', attachment: 'att==1', mime: 'application/pdf' });
  assert.strictEqual(m.starts_at.toISOString(), '2026-07-09T23:30:00.000Z');
});
check('clean: no zone anywhere is a refusal, never the server clock', () => {
  const m = moments.cleanMoment({ kind: 'flight', title: 'x', local_time: '2026-07-10T08:30' }, { ...trip, destinations: [] });
  assert(m.error && /לפי איזה שעון/.test(m.error));
});
check('clean: the trip zone fills in when the moment names none', () => {
  const m = moments.cleanMoment({ kind: 'flight', title: 'x', local_time: '2026-07-10T08:30' }, trip, { tz: 'Asia/Tokyo' });
  assert.strictEqual(m.tz, 'Asia/Tokyo');
  assert.strictEqual(m.lead_minutes, 180);
});
check('clean: an instant with a zone gets its wall clock back; a date far off is a typo', () => {
  const m = moments.cleanMoment({ kind: 'other', title: 'x', starts_at: '2026-07-09T23:30:00Z', tz: 'Asia/Tokyo' }, trip);
  assert.strictEqual(m.local_time, '2026-07-10T08:30');
  assert(moments.cleanMoment({ kind: 'other', title: 'x', local_time: '2041-01-01T10:00', tz: 'Asia/Tokyo' }, trip).error);
  assert(moments.cleanMoment({ kind: 'other', title: 'x' }, trip).error);
});
check('clean: a check-in carries its hotel; a bus does not', () => {
  const m = moments.cleanMoment({ kind: 'hotel_checkin', title: 'Granbell', local_time: '2026-07-08T15:00', tz: 'Asia/Tokyo', hotel: { name: 'Granbell', night_start: 1, night_end: 9, price_total: 900 } }, trip);
  assert.deepStrictEqual(m.hotel, { name: 'Granbell', night_start: 1, night_end: 6, price_total: 900, link: null, note: null });
  assert.strictEqual(moments.cleanMoment({ kind: 'transport', title: 'x', local_time: '2026-07-08T15:00', tz: 'Asia/Tokyo', hotel: { name: 'y' } }, trip).hotel, null);
});
check('clean: lead is bounded and the status is one of ours', () => {
  assert.strictEqual(moments.cleanMoment({ title: 'x', local_time: '2026-07-08T15:00', tz: 'Asia/Tokyo', lead_minutes: 99999, status: 'weird' }, trip).lead_minutes, 7 * 24 * 60);
  assert.strictEqual(moments.cleanMoment({ title: 'x', local_time: '2026-07-08T15:00', tz: 'Asia/Tokyo', status: 'proposed' }, trip).status, 'proposed');
});
check('clean: a gmail source gets its link, an unknown type becomes manual', () => {
  assert.strictEqual(moments.cleanSource({ type: 'gmail', id: 'abc' }).link, 'https://mail.google.com/mail/u/0/#all/abc');
  assert.strictEqual(moments.cleanSource({ type: 'hack' }).type, 'manual');
});

// ---- the words ----
check('copy: time left is said as the traveller would', () => {
  assert.strictEqual(kinds.leadText(45), 'עוד 45 דקות');
  assert.strictEqual(kinds.leadText(120), 'עוד שעתיים');
  assert.strictEqual(kinds.leadText(180, { prefix: '' }), '3 שעות');
  assert.strictEqual(kinds.leadText(1440), 'עוד יום');
  assert.strictEqual(kinds.leadText(0), 'עכשיו');
});
check('copy: the push names the thing, the hour and the document', () => {
  const c = moments.pushCopy({ kind: 'transport', title: 'אוטובוס לקיוטו', local_time: '2026-07-10T08:30', details: { code: 'AB12', platform: '4' }, docs: [{ name: 't.jpg' }] }, 45);
  assert.strictEqual(c.title, '🚌 עוד 45 דקות: אוטובוס לקיוטו');
  assert(/08:30/.test(c.body) && /AB12/.test(c.body) && /רציף 4/.test(c.body) && /המסמך נפתח/.test(c.body));
  const f = moments.pushCopy({ kind: 'flight', title: 'x', local_time: '2026-07-10T08:30', details: { from: 'TLV', to: 'NRT', number: 'LY91' }, docs: [] }, 170);
  assert(/TLV ← NRT/.test(f.title) && /LY91/.test(f.body));
  const h = moments.pushCopy({ kind: 'hotel_checkin', title: 'Granbell', local_time: '2026-07-08T15:00', details: { code: 'R1', address: 'Shibuya 1-1' }, docs: [] }, 90);
  assert(/צ׳ק-אין בGranbell מ-15:00/.test(h.title) && /R1/.test(h.body));
  assert(c.title.length <= 90 && c.body.length <= 180);
});

// ---- the chat's action ----
check('action: moment_add is shaped here and described for the card', () => {
  const out = actions.cleanActions([
    { kind: 'moment_add', moment: { kind: 'transport', title: 'אוטובוס לקיוטו', local_time: '2026-07-10T08:30', tz: 'Asia/Tokyo', lead_minutes: null, details: { code: 'X1' }, docs: ['bus.pdf'], hotel: null } },
    { kind: 'moment_add', moment: { kind: 'hotel_checkin', title: 'Granbell', local_time: '2026-07-08T15:00', tz: 'Bad/Zone', hotel: { name: 'Granbell', night_start: 1, night_end: 3, price_total: 900 } } },
    { kind: 'moment_add', moment: { kind: 'flight', title: 'no time' } },
  ], trip, []);
  assert.strictEqual(out.length, 2);
  assert.strictEqual(out[0].moment.tz, 'Asia/Tokyo');
  assert.strictEqual(out[0].moment.stop, false);
  assert.strictEqual(out[1].moment.tz, null); // resolved from the trip at write time
  assert.strictEqual(out[1].moment.hotel.name, 'Granbell');
  const d = actions.describeAction(out[0], [], null);
  assert.strictEqual(d.kind, 'moment');
  assert(/אוטובוס לקיוטו/.test(d.title) && /08:30/.test(d.when) && /45 דקות לפני/.test(d.note));
});
check('action: the schema is strict — every property required, no extras, moment nullable', () => {
  const walk = (node, path) => {
    if (!node || typeof node !== 'object') return;
    if (node.type === 'object' || (Array.isArray(node.type) && node.type.includes('object'))) {
      assert.strictEqual(node.additionalProperties, false, `${path}: additionalProperties`);
      const keys = Object.keys(node.properties || {});
      assert.deepStrictEqual([...(node.required || [])].sort(), keys.sort(), `${path}: required ≠ properties`);
      for (const k of keys) walk(node.properties[k], `${path}.${k}`);
    }
    if (node.items) walk(node.items, `${path}[]`);
  };
  walk(actions.ACTION_SCHEMA, 'action');
  assert(actions.KINDS.includes('moment_add'));
  assert.deepStrictEqual(actions.ACTION_SCHEMA.properties.moment.type, ['object', 'null']);
});
// ---- whose clock ----
const tokyo = { base: 'Asia/Tokyo', days: { 1: 'Asia/Tokyo', 2: 'Asia/Tokyo', 7: 'Asia/Tokyo' } };
check('clock: the flight out is on the home clock, the flight home on the destination\'s', () => {
  assert.strictEqual(moments.zoneAt(tokyo, trip, '2026-07-08T07:10', 'flight'), 'Asia/Jerusalem');
  assert.strictEqual(moments.zoneAt(tokyo, trip, '2026-07-14T11:40', 'flight'), 'Asia/Tokyo');
  assert.strictEqual(moments.zoneAt(tokyo, trip, '2026-07-01T10:00', 'other'), 'Asia/Jerusalem');
});
check('clock: a leg between two zones leaves on the clock of the place it leaves from', () => {
  const z = { base: 'Asia/Bangkok', days: { 1: 'Asia/Bangkok', 2: 'Asia/Bangkok', 3: 'Asia/Makassar' } };
  assert.strictEqual(moments.zoneAt(z, trip, '2026-07-10T09:00', 'flight'), 'Asia/Bangkok');
  assert.strictEqual(moments.zoneAt(z, trip, '2026-07-10T15:00', 'hotel_checkin'), 'Asia/Makassar');
});

check('clock: a connecting flight on day 1 leaves on its own airport\'s clock', async () => {
  const start = new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10);
  const t = { ...trip, start_date: start, days: 5, destinations: [{ name: 'קולומבו', country: 'סרי לנקה' }] };
  const leg = (id, time, code) => ({ id, day_number: 1, time_label: time, title: 'טיסה', category: 'נסיעה', transit: { mode: 'flight', from: { code }, to: { code: 'CMB' }, dep: time } });
  const items = [leg(1, '06:00', 'TLV'), leg(2, '13:00', 'DXB')];
  const zones = await moments.zonesForTrip(t, items);
  assert.deepStrictEqual(moments.suggestions(t, { items, zones }).map((s) => s.tz), ['Asia/Jerusalem', 'Asia/Dubai']);
});

// ---- from the itinerary ----
check('plan: legs and booked hotels are offered; a metro, a landing, an idea and the past are not', () => {
  const day = 86400000;
  const start = new Date(Date.now() + 10 * day).toISOString().slice(0, 10);
  const t = { ...trip, start_date: start };
  const items = [
    { id: 1, day_number: 1, time_label: '07:10', title: 'טיסה מתל אביב לטוקיו', category: 'נסיעה' },
    { id: 2, day_number: 1, time_label: '21:30', title: 'נחיתה בטוקיו', category: 'נסיעה' },
    { id: 3, day_number: 2, time_label: '10:00', title: 'מטרו לשיבויה', category: 'נסיעה' },
    { id: 4, day_number: 4, time_label: '09:12', title: 'שינקנסן לקיוטו', category: 'נסיעה' },
  ];
  const hotels = [{ id: 7, name: 'A', status: 'booked', night_start: 1 }, { id: 8, name: 'B', status: 'idea', night_start: 4 }];
  const got = moments.suggestions(t, { items, hotels, rows: [], zones: tokyo });
  assert.deepStrictEqual(got.map((x) => x.source.item || `h${x.source.hotel}`), [1, 'h7', 4]);
  assert.strictEqual(got[0].tz, 'Asia/Jerusalem');
  assert.strictEqual(moments.suggestions(t, { items, hotels, rows: [{ item_id: 4 }], zones: tokyo }).length, 2);
  assert.strictEqual(moments.suggestions({ ...t, start_date: '2020-01-01' }, { items, hotels, rows: [], zones: tokyo }).length, 0);
  assert.strictEqual(moments.suggestions({ ...t, start_date: null }, { items, hotels, rows: [], zones: tokyo }).length, 0);
});

// ---- the phone's own calendar ----
check('calendar: one alarm per reminder, folded to 75 bytes, text escaped', () => {
  const starts_at = new Date('2026-07-10T00:12:00Z');
  const ics = moments.icsFor({ share_code: '123456' }, [{ id: 5, kind: 'transport', title: 'רכבת, מטוקיו; לקיוטו ועוד שם ארוך מאוד שלא נכנס בשורה אחת של קובץ יומן', starts_at, lead_minutes: 45, details: { code: 'AB12' } }], 'https://x.y');
  assert(/DTSTART:20260710T001200Z\r\n/.test(ics) && /TRIGGER:-PT45M\r\n/.test(ics) && /UID:moment-5@/.test(ics));
  assert(ics.split('\r\n').every((l) => Buffer.byteLength(l) <= 75));
  assert(ics.replace(/\r\n /g, '').includes('רכבת\\, מטוקיו\\; לקיוטו'));
});

check('words: half an hour is not rounded away, and a title names its own kind', () => {
  assert.notStrictEqual(kinds.leadText(90), kinds.leadText(120));
  assert.strictEqual(kinds.guessKind('טיסה לרומא'), 'flight');
  assert.strictEqual(kinds.guessKind('רכבת לפירנצה'), 'transport');
});

check('words: days ahead are counted on the calendar of the moment’s own clock', () => {
  const away = (local, at, tz, now) => kinds.awayText(local, Date.parse(at), tz, Date.parse(now)).text;
  // an evening in December, a ring before dawn: rounding the hours said eleven
  assert.strictEqual(away('2027-01-03T04:10', '2027-01-03T02:10Z', 'Asia/Jerusalem', '2026-12-22T19:05Z'), 'עוד 12 ימים');
  assert.strictEqual(away('2027-01-03T23:50', '2027-01-03T21:50Z', 'Asia/Jerusalem', '2026-12-22T05:00Z'), 'עוד 12 ימים');
  assert.strictEqual(away('2026-12-24T01:00', '2026-12-23T23:00Z', 'Asia/Jerusalem', '2026-12-22T19:10Z'), 'עוד יומיים');
  assert.strictEqual(away('2026-12-23T18:00', '2026-12-23T16:00Z', 'Asia/Jerusalem', '2026-12-22T19:10Z'), 'מחר');
  assert.strictEqual(away('2026-12-23T04:10', '2026-12-23T02:10Z', 'Asia/Jerusalem', '2026-12-22T19:10Z'), 'עוד 7 שעות');
  // already the 23rd in Tokyo
  assert.strictEqual(kinds.awayText('2026-12-23T09:00', Date.parse('2026-12-23T00:00Z'), 'Asia/Tokyo', Date.parse('2026-12-22T19:00Z')).days, 0);
});

check('kinds: one table serves the server and the browser', () => {
  assert.strictEqual(moments.KINDS, kinds.KINDS);
  assert.deepStrictEqual(moments.KIND_KEYS, kinds.KIND_KEYS);
  assert(kinds.KIND_KEYS.every((k) => Number.isInteger(kinds.KINDS[k].lead) && kinds.KINDS[k].emoji && kinds.KINDS[k].label));
});
check('routes: the extract schema is strict too, and the gmail query is bounded in time', () => {
  const r = require('../routes/moments');
  const walk = (node, path) => {
    if (!node || typeof node !== 'object') return;
    if (node.type === 'object' || (Array.isArray(node.type) && node.type.includes('object'))) {
      assert.strictEqual(node.additionalProperties, false, path);
      assert.deepStrictEqual([...(node.required || [])].sort(), Object.keys(node.properties || {}).sort(), path);
      for (const k of Object.keys(node.properties || {})) walk(node.properties[k], `${path}.${k}`);
    }
    if (node.items) walk(node.items, `${path}[]`);
  };
  walk(r.EXTRACT_SCHEMA, 'extract');
  assert(/after:2026\/1\/\d+/.test(r.gmailQuery({ start_date: '2026-07-08' })));
  assert(/-category:promotions/.test(r.gmailQuery({})));
});

Promise.all(waiting).then(() => {
console.log(failed ? `${failed} check(s) failed` : 'moments: all checks pass');
process.exit(failed ? 1 : 0);
});
