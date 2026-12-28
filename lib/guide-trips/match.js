// Which ready routes answer a place somebody chose on /plan: the ones offered to whoever says
// "לא עכשיו" to the AI (public/js/plan-chat.js), who used to be left with the same build
// button and no other way on (13 people saw that sheet by Dec 28 2026; the two who kept
// refusing got no trip).
//
// A place is answered by its own guide, a country by the guides inside it too, and a town by
// the guide whose route sleeps there (קיוטו → יפן). Nothing looser: a route that never passes
// through the place they named is not an answer, and an empty trip is offered instead.
const guideTrips = require('./index');
const seo = require('../seo');
const DESTINATIONS = require('../../public/js/destinations.js');

const PER_PLACE = 3; // a country with eight guides is not a list to read
const MOST = 4;

const norm = (s) => DESTINATIONS.normalize(String(s || ''));
const isCountry = (d) => d.country && norm(d.country) === norm(d.name);
const areasOf = (slug) => [...new Set(guideTrips.get(slug).days.map((x) => x.area))];

const LIST = seo.DESTINATIONS.filter((d) => guideTrips.has(d.slug)).map((d) => ({
  d, name: norm(d.dest), country: norm(d.country), towns: new Set(areasOf(d.slug).map(norm)),
}));

function forPlace(place) {
  const name = norm(place.name);
  if (!name) return [];
  const own = LIST.filter((g) => g.name === name);
  if (isCountry(place)) return [...own, ...LIST.filter((g) => g.country === name && g.name !== name)].slice(0, PER_PLACE);
  if (own.length) return own;
  // the same town name in another country is another town
  const land = norm(place.country);
  return LIST.filter((g) => g.towns.has(name) && (!land || g.country === land)).slice(0, 1);
}

// what the card shows of a route: the place, how long, where it goes, a photo. A town that
// brought its country's route is among the three places, or the card reads as another trip.
const thumb = (url) => (url || '').replace(/([?&]w=)\d+/, '$1360').replace(/&h=\d+/, '&h=240') || null;
function card({ d }, asked) {
  const { days } = guideTrips.get(d.slug);
  const areas = areasOf(d.slug);
  const all = areas.length > 1 ? areas : days.map((x) => x.name);
  const at = all.findIndex((x) => asked.has(norm(x)));
  const places = at > 2 ? [...all.slice(0, 2), all[at]] : all.slice(0, 3);
  return { slug: d.slug, name: d.dest, days: days.length, places, photo: thumb(seo.cardImage(d)) };
}

// places: [{ name, country }] in the order they were chosen; one from each before a second
// from any, so a trip to three countries is not answered with three routes in the first
function readyRoutes(places) {
  const lists = places.map(forPlace);
  const out = [];
  for (let i = 0; i < PER_PLACE; i++) {
    for (const l of lists) if (l[i] && !out.includes(l[i])) out.push(l[i]);
  }
  const asked = new Set(places.map((x) => norm(x.name)));
  return out.slice(0, MOST).map((g) => card(g, asked));
}

module.exports = { readyRoutes };
