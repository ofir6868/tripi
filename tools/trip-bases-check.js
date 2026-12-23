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

// 9. the country of each day (Ofir, 2026-12-23: "בכל הימים אי אפשר לדעת מה באיזה מדינה")
{
  const D = (...names) => names.map((n) => (Array.isArray(n) ? { name: n[0], country: n[1] } : { name: n, country: n }));
  let id = 0;
  const S = (day_number, area, q, lat, lon, category = 'תרבות', time_label = null) => ({ id: ++id, day_number, area, place_query: q, lat, lon, category, time_label, title: q || 'x' });
  const line = (trip, items) => B.countries(trip, items).slice(1).map((x) => `${x.from ? `${x.from}>` : ''}${x.cc}`).join(' ');
  const three = D('תאילנד', 'לאוס', 'וייטנאם');
  const asia = [
    S(1, 'תאילנד', 'Wat Pho, Bangkok, Thailand', 13.75, 100.49), S(2, 'תאילנד', 'Doi Suthep, Chiang Mai, Thailand', 18.8, 98.92),
    S(4, 'לאוס', null, null, null, 'נסיעה', '08:00'), S(4, 'לאוס', 'Night Market, Luang Prabang, Laos', 19.89, 102.13, 'תרבות', '18:00'),
    S(5, 'לאוס', 'Kuang Si, Luang Prabang, Laos', 19.75, 101.99),
    S(6, 'וייטנאם', null, null, null, 'נסיעה', '09:00'), S(6, 'וייטנאם', 'Hoan Kiem Lake, Hanoi, Vietnam', 21.03, 105.85, 'תרבות', '16:00')];
  // a free day stays where the trip is; a flight day belongs to where it lands and says where from
  assert.strictEqual(line({ days: 7, destinations: three }, asia), 'th th th th>la la la>vn vn');
  // days moved by hand: the list says what is true now
  assert.strictEqual(line({ days: 3, destinations: three }, [S(1, 'תאילנד', 'A, Bangkok, Thailand', 1, 1), S(2, 'לאוס', 'B, Vientiane, Laos', 2, 2), S(3, 'תאילנד', 'C, Bangkok, Thailand', 1, 1)]), 'th la th');
  // cities as destinations, an area no destination names, and a trip saved with no country at all
  assert.strictEqual(line({ days: 3, destinations: D(['מינכן', 'גרמניה'], ['ציריך', 'שווייץ']) }, [S(1, 'מינכן', null, 1, 1), S(3, 'ציריך', null, 2, 2)]), 'de de ch');
  assert.strictEqual(line({ days: 2, destinations: [] }, [S(1, null, 'Old Town, Prague, Czech Republic', 50, 14), S(2, null, 'Schonbrunn, Vienna, Austria', 48, 16)]), 'cz at');
  // the bus day has its morning stop over the border
  assert.strictEqual(line({ days: 2, destinations: D('בוליביה', "צ'ילה") }, [S(1, 'בוליביה', 'Salar, Uyuni, Bolivia', -20, -67), S(2, "צ'ילה", 'Terminal, Uyuni, Bolivia', -20, -67, 'תרבות', '07:00'), S(2, "צ'ילה", 'Plaza, San Pedro de Atacama, Chile', -22.9, -68.2, 'תרבות', '19:00')]), 'bo bo>cl');
  // a wrong map name doesn't move a day abroad; a whole day over the border does
  assert.strictEqual(line({ days: 2, destinations: D(['ניס', 'צרפת']) }, [S(1, 'ניס', 'Promenade, Savannah, Georgia', 43.7, 7.2), S(1, 'ניס', 'Old Town, Nice, France', 43.7, 7.2), S(2, 'ניס', 'Casino, Monte Carlo, Monaco', 43.74, 7.43), S(2, 'ניס', 'Palace, Monaco-Ville, Monaco', 43.73, 7.42)]), 'fr mc');
  assert.strictEqual(line({ days: 2, destinations: D('יפן') }, []), 'null null');
  // what a list of days reads
  const st = { trip: { days: 7, destinations: three }, items: asia };
  B.seed({ 'Bangkok|13.8,100.5': 'בנגקוק', 'Chiang Mai|18.8,98.9': "צ'יאנג מאי", 'Luang Prabang|19.9,102.1': 'לואנג פרבאנג', 'Hanoi|21.0,105.8': 'האנוי' });
  const w = B.where(st);
  assert.strictEqual(w.many, true);
  assert.deepStrictEqual(w.days.filter((x) => x && x.starts).map((x) => `${x.country}-${x.to}`), ['תאילנד-3', 'לאוס-5', 'וייטנאם-7']);
  assert.strictEqual(w.days[4].from, "צ'יאנג מאי");
  assert.deepStrictEqual(w.days.slice(1).map((x) => x.city), ['בנגקוק', "צ'יאנג מאי", "צ'יאנג מאי", 'לואנג פרבאנג', 'לואנג פרבאנג', 'האנוי', 'האנוי']);
  const one = B.where({ trip: { days: 2, destinations: D(['ליסבון', 'פורטוגל']) }, items: [S(1, 'ליסבון', ...LIS), S(2, 'ליסבון', ...LIS)] });
  assert.deepStrictEqual([one.many, one.cities, one.days[1].city], [false, false, '']);
}

console.log('trip-bases: nights follow the route, day trips keep their bed, towns are read off the map names');
