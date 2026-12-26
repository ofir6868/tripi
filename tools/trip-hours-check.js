// The closed-door mark (public/js/trip-hours.js) after the trip's dates change: the next
// paint asks again, and an answer that was already on its way about the old dates never
// lands on the new ones.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const src = fs.readFileSync(path.join(__dirname, '../public/js/trip-hours.js'), 'utf8');
const waiting = [];
const sandbox = { fetch: () => new Promise((done) => waiting.push((stops) => done({ ok: true, json: async () => ({ stops }) }))) };
vm.createContext(sandbox);
vm.runInContext(`${src}\nthis.TripHours = TripHours;`, sandbox);
const { TripHours } = sandbox;
const page = { querySelectorAll: () => [] };
const SHUT = { 7: { verdict: 'closed' } };

(async () => {
  const first = TripHours.apply(page, 'x');
  waiting[0]({});
  await first;
  await TripHours.apply(page, 'x');
  assert.strictEqual(waiting.length, 1, 'a repaint reads the answer it already has');

  TripHours.invalidate();
  const second = TripHours.apply(page, 'x');
  assert.strictEqual(waiting.length, 2, 'new dates ask again');
  TripHours.invalidate(); // changed once more before the answer came
  const third = TripHours.apply(page, 'x');
  assert.strictEqual(waiting.length, 3, 'a request about the old dates is not waited on');
  waiting[2](SHUT);
  await third;
  waiting[1]({}); // the old answer arrives last
  await second;
  assert.strictEqual(TripHours.get(7).verdict, 'closed', 'the late old answer does not replace the new one');

  // the page itself: every way of changing the dates goes through applyDates
  const trip = fs.readFileSync(path.join(__dirname, '../public/js/trip.js'), 'utf8');
  const body = trip.slice(trip.indexOf('function applyDates()')).split('\n    }')[0];
  assert(body.indexOf('TripHours.invalidate()') > -1 && body.indexOf('TripHours.invalidate()') < body.indexOf('renderItinerary()'), 'applyDates drops the old marks before it draws');
  console.log('trip hours: 5 checks pass');
})().catch((e) => { console.log(`✗ ${e.message}`); process.exit(1); });
