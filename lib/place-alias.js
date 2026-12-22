// The same place, asked for in other words.
//
// The answers we bought from Google are kept by the exact text of the question
// (lib/places.js, place_search.v1), and a model never words a question the same way twice:
// "Meiji Jingu, Tokyo, Japan" one day, "Meiji Jingu Shrine, Shibuya City, Tokyo, Japan"
// the next. On 2026-12-22 the table held 2,858 paid searches, and 294 of the 2,266 that
// ended in a pin had bought a place already bought under another wording — on a door that
// opens 150 times a day.
//
// So a place Google vouched for is also filed under its name: a key made of the name
// (case, accents, hyphens, spacing, articles, plural s and the order of the words do not
// count) and the country. A later question that lands on the same key reuses it, but only
// when its area agrees too. Everything here is text work: no network, no database.
//
// The bias is one-sided. A miss costs one search; a wrong reuse puts a traveller's pin on
// another place and keeps it there. So:
//   the whole name must be equal: "Osaka Castle Park" never answers for "Osaka Castle"
//   every part of the area the question names must be borne out, by the place's own
//     address or by the area it was first asked with: "Ichiran, Shinjuku, Tokyo" is not
//     the Ichiran we hold in Shibuya. For a one-of-a-kind sight ("Takeshita Street,
//     Harajuku, Tokyo") one part is enough: addresses rarely name the neighbourhood
//   an answer that was itself off (a hotel, a car park, a numbered twin) is not filed
//   two different places under one key in the same area → no answer (lib/places.js)

const strip = (s) => String(s || '')
  .replace(/&/g, ' and ').replace(/ß/g, 'ss').replace(/ø/gi, 'o').replace(/ł/gi, 'l')
  .replace(/đ/gi, 'd').replace(/æ/gi, 'ae').replace(/ı/g, 'i')
  .toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/['’‘ʼ`´-]/g, '');
const words = (s) => strip(s).replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(Boolean);
// a name written in a script this file cannot read has no key at all, rather than the key
// of whatever Latin crumbs it carries ("春 cafe" is not every "cafe")
const unreadable = (s) => /[^\u0000-\u024f\u1e00-\u1eff\u2000-\u206f\u0300-\u036f\u02b0-\u02ff]/.test(String(s || ''));

const ARTICLES = new Set(['the', 'le', 'la', 'les', 'el', 'il', 'lo', 'de', 'di', 'del', 'della', 'dei', 'des', 'du', 'da', 'do', 'of', 'and', 'a', 'al', 'at', 'in']);
// one word for one kind of place, whichever language the name was written in
const KINDS = {
  museo: 'museum', musei: 'museum', museu: 'museum', musee: 'museum', muzeum: 'museum',
  mercado: 'market', mercato: 'market', marche: 'market', mercat: 'market', markt: 'market',
  galleria: 'gallery', galeria: 'gallery', galerie: 'gallery', playa: 'beach', praia: 'beach', spiaggia: 'beach', plage: 'beach',
  parco: 'park', parque: 'park', parc: 'park', terme: 'bath', mausoleo: 'mausoleum',
  piazza: 'square', plaza: 'square', placa: 'square', praca: 'square', chiesa: 'church', iglesia: 'church', eglise: 'church', igreja: 'church',
  castello: 'castle', castillo: 'castle', castelo: 'castle', palazzo: 'palace', palacio: 'palace', palais: 'palace',
  ponte: 'bridge', puente: 'bridge', pont: 'bridge', torre: 'tower', catacombe: 'catacomb', saint: 'st', sankt: 'st', sainte: 'st',
};
// kinds of place there is one of by a given name in a given city. Eateries, shops, hotels,
// clinics and "walking street" are not on it: those have branches and namesakes
const SIGHTS = new Set(['museum', 'gallery', 'park', 'garden', 'temple', 'shrine', 'jingu', 'jinja', 'taisha', 'wat', 'church', 'cathedral', 'basilica',
  'palace', 'castle', 'fort', 'fortress', 'tower', 'bridge', 'station', 'observatory', 'aquarium', 'zoo', 'waterfall', 'monument', 'memorial', 'airport',
  'street', 'square', 'promenade', 'cave', 'crossing', 'stadium', 'theatre', 'theater', 'mausoleum', 'catacomb', 'opera']);
// words that name a kind and not a place: a name made only of these is a description
const PLAIN = new Set([...SIGHTS, 'market', 'beach', 'bay', 'lake', 'island', 'mountain', 'viewpoint', 'view', 'point', 'river', 'village', 'town', 'old', 'new', 'city', 'central',
  'night', 'day', 'morning', 'floating', 'walking', 'shopping', 'food', 'national', 'local', 'main', 'grand', 'big', 'great', 'white', 'black', 'red', 'blue', 'golden', 'green',
  'north', 'south', 'east', 'west', 'upper', 'lower', 'center', 'centre', 'mall', 'cooking', 'clas', 'class', 'tour', 'restaurant', 'cafe', 'bar', 'hotel', 'port', 'harbor', 'harbour', 'pier',
  'art', 'history', 'historic', 'modern', 'science', 'royal', 'botanical', 'water', 'hot', 'spring', 'area', 'district', 'quarter', 'house', 'st', 'mary', 'peter', 'paul', 'john', 'george', 'nicholas',
  'war', 'freedom', 'independence', 'peace', 'victory', 'railway', 'train', 'bus', 'international', 'municipal', 'public', 'first', 'second', 'one', 'two']);
// a business that borrows the name of the sight beside it
const TRADES = new Set(['resort', 'hotel', 'hostel', 'guesthouse', 'apartment', 'villa', 'tour', 'office', 'agency', 'parking', 'car', 'restaurant', 'ristorante', 'restaurante',
  'cafe', 'coffee', 'bar', 'pub', 'shop', 'store', 'souvenir', 'supermarket', 'spa', 'massage', 'clinic', 'pharmacy', 'school', 'rental', 'taxi']);
const WORSHIP = new Set(['temple', 'shrine', 'jingu', 'jinja', 'taisha', 'wat', 'church', 'cathedral', 'basilica']); // Google swaps these freely
const singular = (w) => (w.length >= 5 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w);

function nameWords(name) {
  const all = words(name).map(singular).map((w) => KINDS[w] || w);
  let w = all.filter((t) => !ARTICLES.has(t));
  if (!w.length) w = all;
  // "Meiji Jingu Shrine", "Wat Pho Temple": the kind said twice, in two languages
  if (w.some((t) => /^(jingu|jinja|taisha)$/.test(t))) w = w.filter((t) => t !== 'shrine');
  if (w.some((t) => t === 'wat' || /.{3,}(ji|dera)$/.test(t))) w = w.filter((t) => t !== 'temple');
  return w;
}
// two keys to a name: as it is written, without the spaces ("Wat Xieng Thong" / "Wat
// Xiengthong"), and with its words sorted ("Bazurto Market" / "Mercado de Bazurto")
function nameKeys(name) {
  if (unreadable(name)) return [];
  const w = nameWords(name);
  const joined = w.join('');
  if (joined.length < 4) return [];
  return w.length > 1 ? [joined, '~' + [...w].sort().join(' ')] : [joined];
}

// ---- the area ----
const COUNTRY = { usa: 'unitedstates', us: 'unitedstates', unitedstatesofamerica: 'unitedstates', uk: 'unitedkingdom', england: 'unitedkingdom', scotland: 'unitedkingdom',
  uae: 'unitedarabemirates', czechrepublic: 'czechia', turkiye: 'turkey', macao: 'macau', korea: 'southkorea', republicofkorea: 'southkorea', holland: 'netherlands', thenetherlands: 'netherlands' };
// places written both as a country and as a city of the one around them
const CITY_STATES = { vaticancity: 'italy', hongkong: 'china', macau: 'china' };
const countryKey = (s) => { const j = words(s).join(''); const c = COUNTRY[j] || j; return CITY_STATES[c] || c; };
const FILLER = new Set(['city', 'prefecture', 'province', 'district', 'ward', 'state', 'county', 'municipality', 'region', 'island', 'islands', 'ko', 'koh', 'ku', 'de', 'of', 'the']);
const areaWords = (s) => words(s).filter((t) => !FILLER.has(t));

// "Name, area, area, country" → { name, inner: [[words]…], country }
function parse(query) {
  const p = String(query || '').split(',').map((x) => x.trim()).filter(Boolean);
  if (p.length < 2) return null; // no country, nothing to hold a namesake to
  const last = p[p.length - 1];
  const lastKey = words(last).join('');
  const inner = p.slice(1, -1);
  if (CITY_STATES[COUNTRY[lastKey] || lastKey]) inner.push(last);
  const country = countryKey(last);
  // "Sigiriya to Kandy, Sri Lanka" is a journey: its pin is one end of it
  if (!country || /\bto\b/i.test(p[0])) return null;
  return { name: p[0], inner: inner.map(areaWords).filter((x) => x.length), country };
}
// "Wat Saket (Golden Mount)": the name outside the brackets is a name of its own
function names(name) {
  const m = String(name).match(/^([^(]*)\(([^)]*)\)/);
  return m && m[1].trim() ? [name, m[1]] : [name];
}

// the keys a question looks under
function keysOf(query) {
  const p = parse(query);
  if (!p) return [];
  return [...new Set(names(p.name).flatMap(nameKeys))].map((k) => `${k}|${p.country}`);
}
// the keys a vouched place is filed under: the names it was asked by, and the name it
// answered with (in English, or in its own language when that is the one that matched).
// None when Google answered with something beside the place: "Railay Viewpoint" came back
// as the Railay Viewpoint Resort, "Silk Street Market" as its car park, "Phi Phi
// Viewpoint" as number 2 of three. The one stop that asked keeps that pin, as before; it
// is not handed on to the next wording.
function filingKeys(query, placeName) {
  const p = parse(query);
  if (!p) return [];
  const asked = nameWords(p.name);
  const told = nameWords(String(placeName || '').replace(/[(（[].*$/, ''));
  if (told.some((w) => !asked.includes(w) && (TRADES.has(w) || /^\d$/.test(w)))) return [];
  // and when the two names disagree on what the place is: "Gonoura Port" is not the Gonoura
  // Bridge, "White Sand Dunes" are not the red ones
  const kinds = (list, other) => list.filter((w) => PLAIN.has(w) && !other.includes(w)).map((w) => WORSHIP.has(w) ? 'worship' : w);
  const a = kinds(asked, told), t = kinds(told, asked);
  if (a.length && t.length && !a.some((k) => t.includes(k))) return [];
  return [...new Set([...names(p.name), placeName].flatMap(nameKeys))].map((k) => `${k}|${p.country}`);
}

const has = (list, w) => list.includes(w) || (w.length >= 5 && list.some((x) => x.startsWith(w))) || (w.length >= 6 && list.join('').includes(w));
const isSight = (name) => {
  const w = nameWords(name);
  return !w.some((t) => TRADES.has(t)) && w.some((t) => SIGHTS.has(t)) && w.some((t) => t.length > 2 && !PLAIN.has(t));
};
// Does the question's area agree with a place we hold? askedAs: the question that bought it
function areaAgrees(query, askedAs, address) {
  const q = parse(query), o = parse(askedAs);
  if (!q || !o || q.country !== o.country) return false;
  const addr = areaWords(address);
  const own = nameWords(q.name);
  if (!q.inner.length) return !o.inner.length; // "The Old Church, Italy" could be any of them
  const sight = isSight(q.name);
  // Two questions that each name an area the other does not: "Mae Haad Beach, Ko Tao" and
  // "Mae Haad Beach, Ko Pha-ngan" are two beaches on two islands, and the address of the
  // first carries the name of both. A one-of-a-kind sight may be described either way
  const lone = (xs, ys) => xs.some((part) => !ys.some((o2) => part.every((w) => has(o2, w)) || o2.every((w) => has(part, w))));
  if (!sight && lone(q.inner, o.inner) && lone(o.inner, q.inner)) return false;
  const borne = q.inner.filter((part) => part.every((w) => has(addr, w) || o.inner.some((op) => has(op, w))));
  if (borne.length === q.inner.length) return true;
  // the part that only repeats the name ("Belém Tower, Belém, Lisbon") says nothing new
  const open = q.inner.filter((part) => !borne.includes(part) && !part.every((w) => own.includes(w)));
  return borne.length > 0 && (!open.length || sight);
}

module.exports = { keysOf, filingKeys, areaAgrees, parse, nameKeys, isSight };
