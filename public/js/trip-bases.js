// Where each night of the trip is slept: the towns the route itself moves between.
//
// Why (2026-12-22): a week in Sicily is one area, "סיציליה", and every screen that asked
// "which city is this night in?" asked for the area — so all six nights were offered in
// Palermo while the route was already in Agrigento, Syracuse and Catania. The stops know:
// a night belongs to the town its day ends in. This file reads the nights off the stops,
// and it is the one answer for the hotels page, the night cards, the readiness card, the
// moves between towns and the weather of each day (browser and server load the same file).
//
// Rules, in the order they are asked for night N (between day N and N+1):
//   · the night's point is the day's last stop with a pin; a ride written after it
//     ("נסיעה לסירקוזה" at the end of the day) means the night is where the next morning is
//   · up to STAY_KM from where last night was: same bed. Sintra is a day out of Lisbon,
//     Potsdam a day out of Berlin; nobody changes hotels for them
//   · further, but the next morning is back near the bed: a day trip, same bed
//   · otherwise the trip has moved, and a new base opens at that point
//   · the traveller's own split counts too: a new area (Kyoto → Osaka, Mestre → Venice)
//     opens a base even when it is near
//
// The town's name is read off the stops' map names ("Valley of the Temples, Agrigento,
// Sicily, Italy"): the part most of the base's stops share, a part that other bases share
// too (Sicily, Tenerife) being the region and not a town. It is English; the Hebrew one
// comes from the server (lib/town-names.js) and stays in the browser. Until it is in, and
// for a trip that never leaves one town, the area's own name is shown, as it always was.
const TripBases = (() => {
  const STAY_KM = 40;     // a day out this near ends in the same bed
  const NEAR_KM = 15;     // the same town and its edges
  const BACK_KM = 130;    // the longest there-and-back in one day
  const APART_KM = 5;     // two areas closer than this are one place under two names
  const TOWN_KM = 20;     // whose stops name a base

  const TRAVEL = 'נסיעה';
  const at = (x) => (x && x.lat != null && x.lon != null && Number.isFinite(+x.lat) && Number.isFinite(+x.lon)
    && !(+x.lat === 0 && +x.lon === 0) ? { lat: +x.lat, lon: +x.lon } : null);
  const km = (a, b) => {
    const r = Math.PI / 180;
    const h = Math.sin((b.lat - a.lat) * r / 2) ** 2
      + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lon - a.lon) * r / 2) ** 2;
    return 12742 * Math.asin(Math.sqrt(h));
  };

  // ---- countries (2026-12-23, Ofir on a trip through three of them: "בכל הימים אי אפשר
  // לדעת מה באיזה מדינה") ----
  // The country was always in the data, under three names: the area ("לאוס", "ציריך" whose
  // destination says שווייץ) and the end of the map name (Laos). All of them come to one
  // code here. countries.js is the page's own global, and a require on the server.
  const lands = () => (typeof COUNTRIES !== 'undefined' ? COUNTRIES : typeof require !== 'undefined' ? require('./countries.js') : null);
  const flat = (x) => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\([^)]*\)/g, '').replace(/&/g, 'and').replace(/[.'’]/g, '').replace(/^the /i, '').replace(/\s+/g, ' ').trim().toLowerCase();
  let english2cc = null;
  function englishTable() {
    if (english2cc) return english2cc;
    english2cc = new Map();
    try {
      const names = new Intl.DisplayNames(['en'], { type: 'region' });
      for (let i = 65; i < 91; i++) for (let j = 65; j < 91; j++) {
        const cc = String.fromCharCode(i, j).toLowerCase();
        if (lands().nameByCc(cc)) english2cc.set(flat(names.of(cc.toUpperCase())), cc);
      }
    } catch { /* a very old browser: the names below, and Hebrew */ }
    for (const [n, cc] of Object.entries({
      usa: 'us', us: 'us', 'united states of america': 'us', uk: 'gb', 'great britain': 'gb', england: 'gb', scotland: 'gb', wales: 'gb', 'northern ireland': 'gb',
      'czech republic': 'cz', czechia: 'cz', turkey: 'tr', turkiye: 'tr', korea: 'kr', 'republic of korea': 'kr', uae: 'ae', 'lao pdr': 'la', 'viet nam': 'vn',
      'hong kong': 'hk', macau: 'mo', macao: 'mo', burma: 'mm', 'ivory coast': 'ci', 'bosnia-herzegovina': 'ba', macedonia: 'mk', vatican: 'va', holland: 'nl', 'cape verde': 'cv', 'russian federation': 'ru',
    })) if (lands().nameByCc(cc)) english2cc.set(n, cc);
    return english2cc;
  }
  const ccMemo = new Map();
  function ccOf(name) {
    if (!name || !lands()) return null;
    if (!ccMemo.has(name)) ccMemo.set(name, lands().ccByName(name) || englishTable().get(flat(name)) || null);
    return ccMemo.get(name);
  }

  // which country each day belongs to: the one its last stop is in, the way a night belongs
  // to the town the day ends in. → [ , { cc, from }] by day; `from` is the country the
  // traveller woke in, on a day that crosses a border. A day with nothing on it is still in
  // the country of the day before (the trip hasn't moved), and the first days take the next's.
  function countries(trip, items) {
    const days = Math.max(parseInt(trip && trip.days, 10) || 1, 1);
    const dests = Array.isArray(trip && trip.destinations) ? trip.destinations.filter((d) => d && d.name) : [];
    const areaCc = new Map(dests.map((d) => [d.name, d.cc || ccOf(d.country) || ccOf(d.name)]));
    const declared = new Set([...areaCc.values()].filter(Boolean));
    const ofArea = (it) => (it.area ? areaCc.get(it.area) || ccOf(it.area) : null);
    const byDay = new Map();
    for (const it of items || []) { if (!byDay.has(it.day_number)) byDay.set(it.day_number, []); byDay.get(it.day_number).push(it); }
    const hour = (it) => { const m = /(\d{1,2}):(\d{2})/.exec(String(it.time_label || '')); return m ? +m[1] * 60 + +m[2] : null; };
    const out = [];
    for (let d = 1; d <= days; d++) {
      const list = (byDay.get(d) || []).slice();
      if (list.some((it) => hour(it) != null)) list.sort((a, b) => (hour(a) ?? 1e4) - (hour(b) ?? 1e4));
      const stops = list.filter((it) => it.category !== TRAVEL);
      const named = stops.map((it) => ccOf(partsOf(it.place_query).country));
      // a map name may send a stop to a country the trip never mentions: a day in Monaco,
      // or a mistake ("Savannah, Georgia"). It counts when the whole day agrees on it
      const whole = named.length > 1 && named[0] && named.every((c) => c === named[0]);
      const at1 = (it, i) => (named[i] && (!declared.size || declared.has(named[i]) || whole) ? named[i] : null) || ofArea(it) || null;
      const ccs = stops.map(at1).filter(Boolean);
      const rides = list.filter((it) => it.category === TRAVEL);
      const cc = ccs[ccs.length - 1] || rides.map(ofArea).filter(Boolean).pop() || null;
      out[d] = { cc, seen: new Set(ccs), ride: rides.length > 0, from: null };
    }
    let next = null;
    for (let d = days; d >= 1; d--) { if (out[d].cc) next = out[d].cc; else if (!out.slice(1, d).some((x) => x && x.cc)) out[d].cc = next; }
    for (let d = 2; d <= days; d++) {
      const prev = out[d - 1].cc;
      if (!out[d].cc) out[d].cc = prev;
      if (prev && out[d].cc && out[d].cc !== prev && (out[d].ride || out[d].seen.has(prev))) out[d].from = prev;
    }
    return out.map((x) => x && { cc: x.cc, from: x.from });
  }

  // the parts of a map name after the place itself and before the country
  function partsOf(query) {
    const p = String(query || '').split(',').map((x) => x.replace(/\b\d{4,}\b/g, '').trim()).filter(Boolean);
    const country = p.length >= 2 ? p.pop() : null;
    return { own: p[0] || null, rest: p.slice(1), country };
  }

  // { trip: {days, destinations}, items } → the bases in order:
  // [{ from, to, lat, lon, area, town, country, one }] over nights 1..days-1.
  // `one`: the area holds this base alone, so the area's own name says where it is.
  function compute(trip, items) {
    const days = Math.max(parseInt(trip && trip.days, 10) || 1, 1);
    const byDay = new Map();
    for (const it of items || []) {
      if (!byDay.has(it.day_number)) byDay.set(it.day_number, []);
      byDay.get(it.day_number).push(it);
    }
    // the day as it is read: by the hour, and stops with none after the ones that have it
    const hour = (it) => { const m = /(\d{1,2}):(\d{2})/.exec(String(it.time_label || '')); return m ? +m[1] * 60 + +m[2] : Infinity; };
    for (const list of byDay.values()) {
      const at0 = new Map(list.map((it, i) => [it, i]));
      list.sort((a, b) => (hour(a) === hour(b) ? at0.get(a) - at0.get(b) : hour(a) - hour(b)));
    }
    const dests = Array.isArray(trip && trip.destinations) ? trip.destinations.filter((d) => d && d.name) : [];
    const day = [];
    let area = null;
    for (let d = 1; d <= days; d++) {
      const list = byDay.get(d) || [];
      const pins = list.filter((it) => it.category !== TRAVEL && at(it));
      const lastPin = pins[pins.length - 1] || null;
      const named = list.filter((it) => it.area);
      const own = named.length ? named[named.length - 1].area : null;
      if (own) area = own;
      const tail = lastPin ? list.slice(list.indexOf(lastPin) + 1) : list;
      // a ride with no hour on a day that has hours may be the morning's: it says nothing
      const end = tail[tail.length - 1] || null;
      const ride = end && end.category === TRAVEL && (end.time_label || !list.some((it) => it.time_label)) ? end : null;
      day[d] = { pins, last: lastPin, first: pins[0] || null, area: own || area, ride };
    }
    // days before the first named area belong to it
    let ahead = null;
    for (let d = days; d >= 1; d--) { if (day[d].area) ahead = day[d].area; else day[d].area = ahead; }

    const out = [];
    for (let n = 1; n < days; n++) {
      const here = day[n];
      const base = out[out.length - 1] || null;
      const prev = out[out.length - 2] || null;
      let next = null; // the next morning that has a pin, and it is the very next day
      if (day[n + 1] && day[n + 1].first) next = at(day[n + 1].first);
      let p = at(here.last);
      let stop = here.last;
      if (p && here.ride) {
        if (/חזרה|חוזרים|\bback\b|return/i.test(here.ride.title || '') && prev && prev.lat != null) { p = { lat: prev.lat, lon: prev.lon }; stop = null; }
        else if (next && km(p, next) > STAY_KM) { p = next; stop = null; }
      }
      const open = (pt) => out.push({ from: n, to: n, lat: pt ? pt.lat : null, lon: pt ? pt.lon : null, area: here.area || null, stop });
      if (!base) { open(p); continue; }
      const moved = !!here.area && !!base.area && here.area !== base.area;
      const pinned = base.lat != null;
      if (!p) { if (moved) open(null); else base.to = n; continue; }
      if (!pinned) { if (moved) open(p); else { base.lat = p.lat; base.lon = p.lon; base.stop = stop; base.to = n; } continue; }
      const d = km(p, base);
      if (moved && d > APART_KM) { open(p); continue; }
      if (d <= NEAR_KM) { base.to = n; continue; }
      if (next) {
        const nb = km(next, base);
        if (d <= BACK_KM && nb <= STAY_KM && nb < km(next, p)) { base.to = n; continue; }
        // two days out in a row (Segovia, then Toledo, then Madrid again): still Madrid's bed
        const later = day[n + 2] && day[n + 2].pins.some((x) => km(at(x), base) <= NEAR_KM);
        if (d <= BACK_KM / 1.7 && later && km(next, p) > NEAR_KM) { base.to = n; continue; }
      }
      if (d <= STAY_KM && !(next && km(next, p) <= 8 && km(next, base) > NEAR_KM)) { base.to = n; continue; }
      open(p);
    }

    name(out, items || [], dests);
    // the same town twice in a row is one stay (two of its corners, 16 km apart)
    const merged = [];
    for (const b of out) {
      const last = merged[merged.length - 1];
      if (last && last.town && last.town === b.town && last.area === b.area) { last.to = b.to; continue; }
      merged.push(b);
    }
    for (const b of merged) {
      // the area's name is enough when the area is one place: one base, no stop far from it
      b.one = merged.filter((x) => x.area === b.area).every((x) => x === b || (x.town && x.town === b.town))
        && !(b.lat != null && (items || []).some((it) => it.area === b.area && it.category !== TRAVEL && at(it) && km(at(it), b) > STAY_KM))
        // "לאוס" says nothing about where in Laos the bed is, even when it is the only one there
        && !(b.town && ccOf(b.area) && ccOf(b.town) !== ccOf(b.area));
      delete b.stop;
    }
    return merged;
  }

  // The regions map names write after the town. A trip across Italy with one town in Sicily
  // has nothing to compare "Palermo, Sicily" with, and "the later of two is the city"
  // ("Ortigia, Syracuse") made the region the town: hotels in "Sicily". Only names that are
  // no town's name are here; a stop that names nothing nearer keeps the region.
  const REGIONS = new Set(('Sicily|Sicilia|Sardinia|Sardegna|Tuscany|Toscana|Lombardy|Lombardia|Lazio|Veneto|Campania|Liguria|Puglia|Apulia|Piedmont|Umbria|Calabria|Basilicata|Abruzzo|Emilia-Romagna|South Tyrol|Trentino-Alto Adige|Trentino|'
    + 'Andalusia|Andalucía|Catalonia|Basque Country|Galicia|Asturias|Cantabria|Castile and León|Castile-La Mancha|Balearic Islands|Canary Islands|Tenerife|Gran Canaria|Lanzarote|Fuerteventura|Mallorca|Majorca|Menorca|'
    + 'Algarve|Alentejo|Madeira|Azores|Provence|Normandy|Brittany|Alsace|Burgundy|Corsica|Occitanie|Nouvelle-Aquitaine|Île-de-France|Grand Est|Provence-Alpes-Côte d\'Azur|Auvergne-Rhône-Alpes|'
    + 'Bavaria|Saxony|Hesse|Baden-Württemberg|North Rhine-Westphalia|Tyrol|Styria|Carinthia|Crete|Peloponnese|Attica|Thessaly|Epirus|Cyclades|Dalmatia|Istria|Transylvania|Cappadocia|'
    + 'England|Scotland|Wales|Northern Ireland|Cornwall|Hokkaido|Honshu|Kyushu|Shikoku|Bali|Lombok|Java|'
    + 'California|Florida|Texas|Nevada|Arizona|Utah|Colorado|Oregon|Hawaii|Massachusetts|Illinois|Louisiana|Tennessee|Pennsylvania|Wyoming|Montana|British Columbia|Alberta|Ontario|Quebec|'
    + 'New South Wales|Queensland|Tasmania|Rajasthan|Kerala|Goa|Himachal Pradesh|Uttar Pradesh').split('|'));
  const isRegion = (s) => REGIONS.has(s) || /^[A-Z]{2}$/.test(s) || /\b(Province|Region|County|Prefecture|Governorate|Oblast)$/i.test(s);

  // each base's town and country, off its stops' map names
  function name(bases, items, dests) {
    const pinned = bases.filter((b) => b.lat != null);
    const mine = new Map(pinned.map((b) => [b, []]));
    for (const it of items) {
      const p = at(it);
      if (!p || !it.place_query || it.category === TRAVEL) continue;
      // its nearest base, and any other at the same spot (back in Madrid for a second stay)
      const ds = pinned.map((b) => km(p, b));
      const bd = Math.min(...ds);
      if (bd <= TOWN_KM) pinned.forEach((b, i) => { if (ds[i] <= bd + 2) mine.get(b).push(it); });
    }
    const region = regions(items);
    for (const b of bases) {
      const its = mine.get(b) || [];
      const votes = new Map();
      const vote = (s, w, i) => { const v = votes.get(s) || { n: 0, i: 0, c: 0 }; v.n += w; v.i += i; v.c++; votes.set(s, v); };
      const lands = new Map();
      for (const it of its) {
        const { own, rest, country } = partsOf(it.place_query);
        const w = it === b.stop ? 2 : 1;
        const near = rest.filter((s) => !region.has(s));
        const inner = near.filter((s) => !isRegion(s));
        const towns = inner.length ? inner : near;
        if (towns.length) towns.forEach((s, i) => vote(s, w, i));
        else if (own) vote(own, w * 0.5, 0);
        if (country) lands.set(country, (lands.get(country) || 0) + 1);
      }
      // two parts that always come together are a quarter and its city ("Ortigia, Syracuse"):
      // the later one is the city
      const top = [...votes].sort((x, y) => y[1].n - x[1].n || y[1].i / y[1].c - x[1].i / x[1].c)[0];
      b.town = top && /[A-Za-z\u00c0-\u024f\u05d0-\u05ea]/.test(top[0]) ? top[0].slice(0, 60) : null;
      const land = [...lands].sort((x, y) => y[1] - x[1])[0];
      b.country = land ? land[0].slice(0, 60) : null;
      if (b.lat == null) { const d = dests.find((x) => x.name === b.area && at(x)); if (d) { b.lat = +d.lat; b.lon = +d.lon; } }
    }
  }

  // a part of the map names shared by stops that are far apart is the region (Sicily),
  // never the town — by the share of far pairs, so one misplaced pin doesn't make Athens one
  function regions(items) {
    const seen = new Map();
    const region = new Set();
    for (const it of items) {
      const p = at(it);
      if (!p || !it.place_query || it.category === TRAVEL) continue;
      for (const s of partsOf(it.place_query).rest) {
        if (!seen.has(s)) seen.set(s, []);
        if (seen.get(s).length < 40) seen.get(s).push(p);
      }
    }
    for (const [s, ps] of seen) {
      let far = 0, all = 0;
      for (let i = 0; i < ps.length; i++) for (let j = 0; j < i; j++) { all++; if (km(ps[i], ps[j]) > STAY_KM) far++; }
      if (far && (far / all > 0.2 || ps.length === 2)) region.add(s);
    }
    return region;
  }

  // ---- the Hebrew names, kept in the browser ----
  const STORE = 'tm_towns';
  let names = null; // "Agrigento|37.3,13.6" → "אגריג׳נטו", or null when there is none
  const keyOf = (b) => `${b.town}|${(+b.lat).toFixed(1)},${(+b.lon).toFixed(1)}`;
  function known() {
    if (names) return names;
    names = {};
    try { names = JSON.parse(localStorage.getItem(STORE) || '{}') || {}; } catch { /* private mode: asked again next visit */ }
    return names;
  }
  const english = () => typeof document !== 'undefined' && document.documentElement.lang === 'en';
  const needs = (b) => !!b.town && b.lat != null && !b.one && !/[\u05d0-\u05ea]/.test(b.town) && known()[keyOf(b)] === undefined;

  // what the traveller reads for a base
  function label(b, fallback = '') {
    if (!b) return fallback;
    if (b.one || !b.town) return b.area || fallback;
    if (english() || /[\u05d0-\u05ea]/.test(b.town)) return b.town;
    // a Hebrew page shows no English name (docs/ux-rules.md R8): a town with none keeps the area's
    return known()[keyOf(b)] || b.area || fallback;
  }
  // what a map or a booking site finds without guessing between two Syracuses
  const query = (b, fallback = '') => (b && !b.one && b.town ? [b.town, b.country].filter(Boolean).join(', ') : (b && b.area) || fallback);

  // the names the trip's own answer already carried (routes/trips.js): the first paint has them
  const seed = (map) => { if (map) Object.assign(known(), map); };

  // the bases of the trip on the page, computed once per state of its stops
  const memo = new WeakMap();
  function of(state) {
    const t = state.trip;
    const sig = `${t.days}|${(state.items || []).map((it) => `${it.id}:${it.day_number}:${it.lat ?? ''}:${it.time_label || ''}:${it.area || ''}:${it.category || ''}`).join(',')}`;
    const hit = memo.get(state);
    if (hit && hit.sig === sig) return hit.bases;
    const bases = compute(t, state.items || []);
    memo.set(state, { sig, bases });
    return bases;
  }
  // the countries of the trip on the page, day by day (countries() above), kept the same way
  const landMemo = new WeakMap();
  function landsOf(state) {
    const t = state.trip;
    const sig = `${t.days}|${(t.destinations || []).map((d) => d && `${d.name}/${d.country}`).join()}|${(state.items || []).map((it) => `${it.day_number}:${it.time_label || ''}:${it.area || ''}:${it.category || ''}:${it.place_query || ''}`).join(',')}`;
    const hit = landMemo.get(state);
    if (hit && hit.sig === sig) return hit.v;
    const v = countries(t, state.items || []);
    landMemo.set(state, { sig, v });
    return v;
  }
  const ofNight = (state, n) => of(state).find((b) => n >= b.from && n <= b.to) || null;
  // the base a day is spent from: the bed it ends in, and on the last day the one it woke in
  const ofDay = (state, d) => ofNight(state, d) || of(state).slice(-1)[0] || null;

  // what a list of days says about where each one is:
  // { many: more than one country, days: [ , { cc, country, city, from, starts, to }] }
  // `starts`: the first day of a run in one country, with `to` its last. `city`: the town the
  // day is spent from, '' when it isn't known or the whole trip stays in one. `from`: on a
  // day that crosses, where it set out from (its town, or its country's name).
  function where(state) {
    const byDay = landsOf(state);
    const n = byDay.length - 1;
    const many = new Set(byDay.filter(Boolean).map((x) => x.cc).filter(Boolean)).size > 1;
    const nameOf = (cc) => (cc && lands() && lands().nameByCc(cc)) || '';
    const town = (d) => {
      const b = ofDay(state, d);
      if (!b) return '';
      const land = ccOf(b.country);
      if (land && byDay[d].cc && land !== byDay[d].cc) return ''; // the bed is over the border
      const l = label(b);
      return l && !ccOf(l) ? l : ''; // a country's name is the heading's to say
    };
    const towns = byDay.map((x, d) => (x ? town(d) : ''));
    const cities = new Set(towns.filter(Boolean)).size > 1;
    const out = byDay.map((x, d) => x && { cc: x.cc, country: nameOf(x.cc), city: cities || many ? towns[d] : '', from: '', starts: false, to: d });
    let run = null;
    for (let d = 1; d <= n; d++) {
      if (!run || out[d].cc !== run.cc) { run = out[d]; run.starts = true; }
      run.to = d;
      if (byDay[d].from) out[d].from = towns[d - 1] || nameOf(byDay[d].from);
    }
    return { many, cities, days: out };
  }

  // ask for the Hebrew names this trip still misses, once; `done` runs only if some came
  let asking = null;
  const askedFor = new Set();
  function load(state, done) {
    if (english()) return Promise.resolve(false);
    const want = of(state).filter((b) => needs(b) && !askedFor.has(keyOf(b)));
    // two screens may wait for the same answer (the itinerary, and the hotels page over it)
    if (!want.length) return asking ? asking.then((got) => { if (got && done) done(); return got; }) : Promise.resolve(false);
    want.forEach((b) => askedFor.add(keyOf(b)));
    // twenty to a question (routes/towns.js): a two-month trip sleeps in more towns than that,
    // and the ones past the twentieth were marked as asked and never were
    const all = [...new Map(want.map((b) => [keyOf(b), b])).entries()].slice(0, 80);
    const parts = [];
    for (let i = 0; i < all.length; i += 20) parts.push(all.slice(i, i + 20));
    asking = Promise.all(parts.map((q) => fetch(`/api/towns?q=${encodeURIComponent(q.map(([, b]) => `${b.town.replace(/[|;]/g, ' ')}|${(+b.lat).toFixed(1)}|${(+b.lon).toFixed(1)}`).join(';'))}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data || !Array.isArray(data.names)) return false;
        let got = false;
        q.forEach(([k], i) => { if (data.names[i] !== undefined && data.names[i] !== false) { known()[k] = data.names[i]; got = true; } });
        return got;
      })
      .catch(() => false)))
      .then((gots) => {
        const got = gots.some(Boolean);
        try { localStorage.setItem(STORE, JSON.stringify(Object.fromEntries(Object.entries(known()).slice(-300)))); } catch { /* full or private: they hold for this visit */ }
        if (got && done) done();
        return got;
      })
      .finally(() => { asking = null; });
    return asking;
  }

  return { compute, regions, countries, ccOf, where, keyOf, seed, of, ofNight, ofDay, label, query, load, km, partsOf };
})();

if (typeof module !== 'undefined') module.exports = TripBases;
