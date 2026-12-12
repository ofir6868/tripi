// Flight search without the network: how a leg's title becomes a route, how the
// sandbox's test fares are told apart from real ones, and how a flight number reads.
const fs = require('fs');
const path = require('path');
const fs_ = require('../lib/flight-search');

global.window = { addEventListener() {} };
global.AIRPORTS = require('../public/js/airports.js');
global.TRIPMAKER = { esc: (s) => s };
// eslint-disable-next-line no-eval
const TripFlights = eval(`${fs.readFileSync(path.join(__dirname, '../public/js/trip-flights.js'), 'utf8')}; TripFlights`);

let failed = 0;
const eq = (what, got, want) => {
  if (JSON.stringify(got) !== JSON.stringify(want)) { failed++; console.error(`✗ ${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); }
};

const leg = (t, n) => { const r = TripFlights.parseLeg(t, n); return [r.from && r.from.code, r.to && r.to.code]; };
eq('seoul to jeju', leg('טיסה מסיאול לג׳ג׳ו'), ['ICN', 'CJU']);
eq('the note names gimpo', leg("טיסה מסיאול לג'ג'ו", 'יוצאים מגימפו'), ['GMP', 'CJU']);
eq('domestic with a filler word', leg('טיסה פנימית מג׳ג׳ו לבוסאן'), ['CJU', 'PUS']);
eq('an adjective before the route', leg('טיסה מוקדמת מתל אביב לבנגקוק'), ['TLV', 'BKK']);
eq('to before from', leg('טיסה לרומא מתל אביב'), ['TLV', 'FCO']);
eq('names that start with the prefix letters', leg('טיסה ממילאנו ללונדון'), ['MXP', 'LHR']);
eq('no route, nothing guessed', leg('טיסה הביתה'), [null, null]);

const mk = (code, no, dep, arr, min) => ({
  journeyKey: code + no,
  segments: [{ originCode: 'TLV', destinationCode: 'TBS', departureTime: `2027-01-15T${dep}:00`, arrivalTime: `2027-01-15T${arr}:00`, duration: { minutes: min }, flight: { marketingNumber: no }, carrier: { marketingCode: code, marketingName: code } }],
  totalDuration: { minutes: min },
  cheapestOffer: { pricing: { display: { total: 500, currency: 'ILS' } } },
});
const log = console.log; console.log = () => {};
const kept = fs_.dropTestInventory([
  mk('IZ', '417', '08:20', '12:55', 155), // real
  mk('SK', '921', '20:03', '23:03', 60), // 1,250km in an hour
  mk('TG', '900', '10:00', '13:00', 300), mk('TK', '900', '10:00', '13:00', 300), // one flight, two airlines
].map(fs_.normJourney));
console.log = log;
eq('only the real flight is left', kept.map((j) => j.flightNumbers), [['IZ 417']]);
eq('the provider id never leaves the server', 'seller' in kept[0], false);
const demo = mk('ND', '371', '10:40', '11:59', 79);
demo.segments[0].carrier.marketingName = 'Nuitée Air';
eq("the provider's demo airline is not a flight", fs_.normJourney(demo), null);

console.log(failed ? `${failed} wrong` : 'flights: legs read, test fares dropped, flight numbers whole');
process.exit(failed ? 1 : 0);
