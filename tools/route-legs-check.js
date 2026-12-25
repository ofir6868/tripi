// GEO.legsOf (public/js/geo.js): a short way between two stops is walked and drawn straight,
// a long one is driven and drawn on the road, and the line stays one line through every stop.
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const GEO = new Function(`${fs.readFileSync(path.join(__dirname, '..', 'public/js/geo.js'), 'utf8')}\nreturn GEO;`)();

// Colosseum → Forum (a walk the car makes in 2.1 km) → the Vatican (a drive) → a café beside it
const stops = [{ lat: 41.8902, lon: 12.4922 }, { lat: 41.8925, lon: 12.4853 }, { lat: 41.9029, lon: 12.4534 }, { lat: 41.9035, lon: 12.456 }];
const road = [[12.4922, 41.89], [12.50, 41.88], [12.48, 41.885], [12.4853, 41.8926], [12.47, 41.90], [12.4534, 41.903], [12.45, 41.91], [12.456, 41.9036]];
const legs = GEO.legsOf(stops, {
  legs: [{ duration: 240, distance: 2100 }, { duration: 900, distance: 4200 }, { duration: 120, distance: 900 }],
  geometry: { coordinates: road },
}, [road[0], road[3], road[5], road[7]].map((location) => ({ location })));

assert.deepStrictEqual(legs.map((l) => !!l.walk), [true, false, true]);
assert.ok(legs[0].minutes >= 8 && legs[0].minutes <= 12, `the Forum is ${legs[0].minutes} minutes on foot`);
assert.ok(legs[0].km < 1, `and ${legs[0].km} km`);
assert.strictEqual(legs[0].drive, 4);
assert.deepStrictEqual([legs[1].minutes, legs[1].km, legs[1].drive], [15, 4.2, 15]);
// [lat, lon]: the walk is its two stops, the drive is the road from the Forum to the Vatican
assert.deepStrictEqual(legs.geometry, [
  [41.8902, 12.4922], [41.8925, 12.4853],
  [41.8926, 12.4853], [41.90, 12.47], [41.903, 12.4534],
  [41.9029, 12.4534], [41.9035, 12.456],
]);
// a router that sent no line, or no waypoints, still answers with minutes
assert.strictEqual(GEO.legsOf(stops.slice(0, 2), { legs: [{ duration: 240, distance: 2100 }] }).geometry, null);
console.log('route-legs: a short way is walked, a long one follows the road');
