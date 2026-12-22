// public/js/trip-bases.js with no network: where each night is slept, read off the stops.
// The case it was written for first: a week in Sicily, one area on paper, whose six nights
// were all offered in Palermo while the route was in Agrigento, Syracuse and Catania.
const assert = require('assert');
const B = require('../public/js/trip-bases.js');

// a day as [query, lat, lon] rows; a string is a ride ('נסיעה') with that title
const trip = (area, days, destinations) => {
  let id = 0;
  const items = days.flatMap((rows, i) => rows.map((r) => {
    const a = Array.isArray(area) ? area[i] : area;
    return typeof r === 'string'
      ? { id: ++id, day_number: i + 1, title: r, category: 'נסיעה', area: a, lat: null, lon: null }
      : { id: ++id, day_number: i + 1, title: r[0], category: r[3] || 'תרבות', area: a, place_query: r[0], lat: r[1], lon: r[2] };
  }));
  return B.compute({ days: days.length, destinations: destinations || [] }, items);
};
const show = (bs) => bs.map((b) => `${b.from}-${b.to} ${b.one ? b.area : b.town}`);

// 1. Sicily: the nights follow the route
const PAL = ['Palermo Cathedral, Palermo, Sicily, Italy', 38.11, 13.36];
const PAL2 = ['Ballaro Market, Palermo, Sicily, Italy', 38.11, 13.36];
const MON = ['Monreale Cathedral, Monreale, Sicily, Italy', 38.08, 13.29];
const CEF = ['Cefalu Cathedral, Cefalù, Sicily, Italy', 38.04, 14.02];
const AGR = ['Valley of the Temples, Agrigento, Sicily, Italy', 37.29, 13.59];
const AGR2 = ['Trattoria dei Templi, Agrigento, Sicily, Italy', 37.30, 13.59];
const SYR = ['Ortigia Market, Syracuse, Sicily, Italy', 37.06, 15.29];
const SYR2 = ['Neapolis Archaeological Park, Syracuse, Sicily, Italy', 37.08, 15.28];
const NOTO = ['Noto Cathedral, Noto, Sicily, Italy', 36.89, 15.07];
const CAT = ['Piazza del Duomo, Catania, Sicily, Italy', 37.50, 15.09];
const TAO = ['Teatro Antico di Taormina, Taormina, Sicily, Italy', 37.85, 15.29];
{
  const bs = trip('סיציליה', [[PAL, PAL2], [MON, PAL], ['נסיעה לאגריג׳נטו', AGR, AGR2], ['נסיעה לסירקוזה', SYR2, SYR], [NOTO, SYR], [TAO, CAT], [CAT]]);
  assert.deepStrictEqual(show(bs), ['1-2 Palermo', '3-3 Agrigento', '4-5 Syracuse', '6-6 Catania']);
  assert.strictEqual(bs[2].country, 'Italy');
  assert.ok(B.km(bs[2], { lat: 37.06, lon: 15.29 }) < 3, 'the hotels are looked up in Syracuse');
}
// a quarter and its city always together: the city is the name ("Ortigia, Syracuse")
{
  const ORT = ['Cathedral of Syracuse, Ortigia, Syracuse, Italy', 37.06, 15.29];
  assert.deepStrictEqual(show(trip('סיציליה', [[CAT], [TAO], [ORT], [ORT, NOTO], [AGR], [PAL]])), ['1-1 Catania', '2-2 Taormina', '3-4 Syracuse', '5-5 Agrigento']);
}
// a day trip that comes home at night (Cefalù, 58 km) keeps the bed; one that goes on doesn't
assert.deepStrictEqual(show(trip('סיציליה', [[PAL], [CEF], [PAL2], [AGR]])), ['1-3 Palermo']);
assert.deepStrictEqual(show(trip('סיציליה', [[PAL], [CEF], [CEF, SYR], [SYR2]])), ['1-1 Palermo', '2-2 Cefalù', '3-3 Syracuse']);

// 2. day trips out of a city change nothing: the area's own name, as before
const LIS = ['Time Out Market, Lisbon, Portugal', 38.71, -9.15];
const LIS2 = ['Belém Tower, Belém, Lisbon, Portugal', 38.69, -9.22];
const SIN = ['Pena Palace, Sintra, Portugal', 38.79, -9.39];
const CAS = ['Boca do Inferno, Cascais, Portugal', 38.69, -9.43];
const POR = ['Ribeira Square, Porto, Portugal', 41.14, -8.61];
{
  const bs = trip(['ליסבון', 'ליסבון', 'ליסבון', 'ליסבון', 'פורטו', 'פורטו'], [[LIS], [LIS2], [SIN], [CAS], ['רכבת לפורטו', POR], [POR]]);
  assert.deepStrictEqual(show(bs), ['1-4 ליסבון', '5-5 פורטו']);
  assert.ok(B.km(bs[0], { lat: 38.71, lon: -9.15 }) < 1, 'the bed is in Lisbon, not in Cascais');
}

// 3. Madrid: Toledo is slept in, and the train back at the end of a day is a night in Madrid;
// Segovia the day after is there and back
const MAD = ['Plaza Mayor, Madrid, Spain', 40.42, -3.71];
const TOL = ['Toledo Cathedral, Toledo, Spain', 39.86, -4.02];
const SEG = ['Aqueduct of Segovia, Segovia, Spain', 40.95, -4.12];
assert.deepStrictEqual(show(trip('מדריד ומרכז ספרד', [[MAD], [MAD], ['רכבת לטולדו', TOL], [TOL, 'חזרה למדריד ברכבת'], ['רכבת לסגוביה', SEG], [MAD]])),
  ['1-2 Madrid', '3-3 Toledo', '4-5 Madrid']);
// two far days in a row and Madrid again: one bed
assert.deepStrictEqual(show(trip('מדריד', [[MAD], [SEG], [TOL], [MAD]])), ['1-3 Madrid']);

// 4. an island is a region, whatever the map names put last
const TEN = [['Plaza de la Candelaria, Santa Cruz de Tenerife, Tenerife, Spain', 28.47, -16.25], ['TEA, Santa Cruz de Tenerife, Tenerife, Spain', 28.46, -16.25]];
const ADE = [['Puerto Colón, Adeje, Tenerife, Spain', 28.08, -16.74], ['Playa del Duque, Adeje, Tenerife, Spain', 28.09, -16.74]];
assert.deepStrictEqual(show(trip('טנריף', [TEN, TEN, ADE, ADE])), ['1-2 Santa Cruz de Tenerife', '3-3 Adeje']);

// 4b. one town of a region on a trip across the country: the town, not the region (2026-12-22),
// while a quarter still gives way to its city
const ROM = ['Colosseum, Rome, Italy', 41.89, 12.49];
assert.deepStrictEqual(show(trip('איטליה', [[PAL, PAL2], [ROM], [['Uffizi Gallery, Florence, Tuscany, Italy', 43.77, 11.26]], [ROM]])), ['1-1 Palermo', '2-2 Rome', '3-3 Florence']);
assert.deepStrictEqual(show(trip('איטליה', [[ROM], [['Ortigia Market, Ortigia, Syracuse, Italy', 37.06, 15.29]], [ROM]])), ['1-1 Rome', '2-2 Syracuse']);
assert.deepStrictEqual(show(trip('ארה"ב', [[['Bellagio, Las Vegas, NV, USA', 36.11, -115.17]], [['Griffith Observatory, Los Angeles, California, USA', 34.12, -118.30]], [ROM]])), ['1-1 Las Vegas', '2-2 Los Angeles']);

// 5. the traveller's own split stands even when the two are near, and an area's two names
// for one place (a real trip: "אתונה ואטיקה" and "יוון", both in central Athens) are one bed
const MES = ['Piazza Ferretto, Mestre, Italy', 45.49, 12.24];
const VEN = ['Rialto Bridge, Venice, Italy', 45.44, 12.34];
assert.deepStrictEqual(show(trip(['מסטרה', 'ונציה', 'ונציה'], [[MES], [VEN], [VEN]])), ['1-1 מסטרה', '2-2 ונציה']);
const ATH = ['Roman Agora, Athens, Greece', 37.97, 23.73];
assert.strictEqual(trip(['אתונה ואטיקה', 'יוון', 'אתונה ואטיקה'], [[ATH], [ATH], [ATH]]).length, 1);

// 6. a city trip, a trip with no pins, a trip with no stops: nothing to split
assert.deepStrictEqual(show(trip('ליסבון', [[LIS], [LIS2], [LIS]])), ['1-2 ליסבון']);
assert.deepStrictEqual(show(trip(['קיוטו', 'קיוטו', 'אוסקה', 'אוסקה'], [[['A', null, null]], [['B', null, null]], [['C', null, null]], [['D', null, null]]])), ['1-2 קיוטו', '3-3 אוסקה']);
assert.deepStrictEqual(trip('רומא', [[], [], []]).map((b) => [b.from, b.to, b.town]), [[1, 2, null]]);
assert.deepStrictEqual(trip('רומא', [[LIS]]), []);

// 7. days still empty in the middle sleep where the trip already is
assert.deepStrictEqual(show(trip('סיציליה', [[PAL], [], [AGR, AGR2], [], [SYR, SYR2]])), ['1-2 Palermo', '3-4 Agrigento']);

console.log('trip-bases: nights follow the route, day trips keep their bed, towns are read off the map names');
