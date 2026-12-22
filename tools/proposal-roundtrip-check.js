// A proposal in the trip's chat is cleaned twice: once when the model's answer becomes a
// card, and again when the traveller taps אישור and the browser hands that same card back
// (routes/ai.js applyClientOps). A shape the second pass does not recognise is dropped in
// silence, and the tap answers "אין שינויים לבצע" with nothing added. It happened to hotels
// (2026-11-03) and again to flights (2026-12-21, found by the owner in his own trip), each
// time in the one kind nobody had tried. So: every kind the chat may propose, cleaned,
// carried through JSON and cleaned again, has to come out the same — and a kind added
// without a case here fails too.
const assert = require('assert');
const { cleanActions, KINDS } = require('../lib/plan-actions');

const trip = { id: 1, days: 6, start_date: '2027-03-10', end_date: '2027-03-15', destination: 'רומא' };
const hotels = [{ id: 7, name: 'Hotel Artemide', night_start: 1, night_end: 3, status: 'idea' }];
const RAW = {
  hotel_add: { kind: 'hotel_add', name: 'Hotel Artemide', night_start: 2, night_end: 4, status: 'booked', stars: 4, price_total: 2400, link: 'https://example.com/h', note: 'עם ארוחת בוקר', lat: 41.9, lon: 12.49 },
  hotel_update: { kind: 'hotel_update', id: 7, status: 'booked', night_end: 5, price_total: 1800 },
  hotel_delete: { kind: 'hotel_delete', id: 7 },
  budget_set: { kind: 'budget_set', total: 12000, currency: 'EUR', travelers: 2 },
  budget_clear: { kind: 'budget_clear' },
  dates_set: { kind: 'dates_set', start_date: '2027-04-02', end_date: '2027-04-08', days: null, keep_calendar: true },
  moment_add: {
    kind: 'moment_add',
    moment: {
      kind: 'hotel_checkin', title: 'צ׳ק-אין', local_time: '2027-03-10T15:00', tz: 'Europe/Rome', lead_minutes: 60,
      details: { code: 'ABC123' }, docs: ['booking.pdf'],
      hotel: { name: 'Hotel Artemide', night_start: 1, night_end: 3, price_total: 2400, note: null },
    },
  },
  trip_update: { kind: 'trip_update', title: 'רומא וטוסקנה', description: 'שישה ימים', destinations: [{ name: 'רומא', country: 'איטליה', query: 'Rome, Italy' }] },
  leg_set: {
    kind: 'leg_set',
    leg: { id: null, day_number: 6, title: 'טיסה הביתה', mode: 'flight', from_code: 'FCO', from_name: 'רומא', to_code: 'TLV', to_name: 'תל אביב', dep: '09:50', arr: '14:10', carrier: 'אל על', number: 'LY 386', booking: 'X7K2P', seat: '12A', ticket: null },
  },
};
// an end moved alone, and a leg the ticket belongs to: the other half of two kinds
const MORE = [
  { kind: 'dates_set', start_date: null, end_date: '2027-03-18', days: null, keep_calendar: false },
  { kind: 'dates_set', start_date: null, end_date: null, days: 8, keep_calendar: false },
  { kind: 'leg_set', leg: { ...RAW.leg_set.leg, id: 41, day_number: null, title: null, ticket: 'boarding.pdf' } },
  { kind: 'hotel_update', id: 7, link: 'https://example.com/x', note: 'קומה גבוהה', stars: 5, name: 'Artemide' },
];

let n = 0;
for (const kind of KINDS) assert(RAW[kind], `the chat may propose "${kind}" and no case here walks it through אישור`);
for (const raw of [...Object.values(RAW), ...MORE]) {
  const card = cleanActions([raw], trip, hotels);
  assert.strictEqual(card.length, 1, `${raw.kind}: a good proposal never reached the card`);
  const back = cleanActions(JSON.parse(JSON.stringify(card)), trip, hotels);
  assert.deepStrictEqual(back, card, `${raw.kind}: what אישור sends back is not what the card showed`);
  n++;
}
console.log(`proposals: ${n} shapes of ${KINDS.length} kinds survive the tap on אישור`);
