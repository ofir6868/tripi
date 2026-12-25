// Shared geo helpers: destination autocomplete (Open-Meteo geocoding, Hebrew),
// 7-day weather (Open-Meteo forecast) and nearby hotels (OSM Overpass).
// All keyless public APIs — no signup required.
const GEO = {
  async searchPlaces(q) {
    if (!q || q.length < 2) return [];
    const url = 'https://geocoding-api.open-meteo.com/v1/search?count=7&language=he&format=json&name=' + encodeURIComponent(q);
    const res = await fetch(url);
    if (!res.ok) return [];
    const data = await res.json();
    return (data.results || []).map((r) => ({
      name: r.name,
      country: r.country || null,
      isCountry: r.feature_code === 'PCLI' || r.feature_code === 'PCL',
      admin: r.admin1 || null,
      lat: r.latitude,
      lon: r.longitude,
    }));
  },

  async forecast(lat, lon, days = 7) {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=${Math.min(days, 16)}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('weather unavailable');
    const d = (await res.json()).daily;
    return d.time.map((t, i) => ({
      date: t,
      code: d.weather_code[i],
      max: Math.round(d.temperature_2m_max[i]),
      min: Math.round(d.temperature_2m_min[i]),
      // the chance of rain, so one shower code alone doesn't call the day wet (trip-rain.js)
      rain: Number.isFinite(d.precipitation_probability_max?.[i]) ? d.precipitation_probability_max[i] : null,
    }));
  },

  // typical weather for trip dates beyond the 16-day forecast horizon: the same
  // date span in the previous two years (Open-Meteo archive, keyless), averaged
  // and re-keyed to the trip's own dates. Same {date, code, max, min} shape as
  // forecast() so every badge renderer works unchanged; `est: true` marks the
  // numbers as historical estimates, not a forecast.
  async typicalWeather(lat, lon, tripDates) {
    if (!tripDates || !tripDates.length) return [];
    const shift = (iso, years) => {
      const [y, m, d] = iso.split('-').map(Number);
      const dt = new Date(y - years, m - 1, d); // Feb 29 rolls to Mar 1 — fine for an estimate
      return TRIPMAKER.isoDate(dt);
    };
    const fetchYear = async (years) => {
      const url = `https://archive-api.open-meteo.com/v1/archive?latitude=${lat}&longitude=${lon}` +
        `&start_date=${shift(tripDates[0], years)}&end_date=${shift(tripDates[tripDates.length - 1], years)}` +
        '&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto';
      const res = await fetch(url);
      if (!res.ok) throw new Error('archive unavailable');
      return (await res.json()).daily;
    };
    const settled = await Promise.allSettled([fetchYear(1), fetchYear(2)]);
    const samples = settled
      .map((r, k) => (r.status === 'fulfilled' ? { years: k + 1, daily: r.value } : null))
      .filter(Boolean);
    if (!samples.length) return [];
    // look each trip date up by ITS OWN shifted date, never by array position —
    // a span crossing Feb 29 is a day shorter/longer in a non-leap sample year,
    // and positional pairing would smear every later day onto the wrong sample
    const at = (s, date) => {
      const i = (s.daily.time || []).indexOf(shift(date, s.years));
      return i < 0 ? {} : {
        max: s.daily.temperature_2m_max?.[i],
        min: s.daily.temperature_2m_min?.[i],
        code: s.daily.weather_code?.[i],
      };
    };
    return tripDates.map((date) => {
      const days = samples.map((s) => at(s, date));
      const maxs = days.map((d) => d.max).filter(Number.isFinite);
      const mins = days.map((d) => d.min).filter(Number.isFinite);
      const codes = days.map((d) => d.code).filter(Number.isFinite);
      if (!maxs.length || !mins.length) return null;
      return {
        date,
        // the harsher of the sampled codes — for packing, over-warning beats under
        code: codes.length ? Math.max(...codes) : 1,
        max: Math.round(maxs.reduce((a, b) => a + b, 0) / maxs.length),
        min: Math.round(mins.reduce((a, b) => a + b, 0) / mins.length),
        est: true,
      };
    }).filter(Boolean);
  },

  weatherIcon(code) {
    if (code === 0) return '☀️';
    if (code <= 2) return '🌤️';
    if (code === 3) return '☁️';
    if (code <= 48) return '🌫️';
    if (code <= 57) return '🌦️';
    if (code <= 67) return '🌧️';
    if (code <= 77) return '❄️';
    if (code <= 82) return '🌦️';
    if (code <= 86) return '🌨️';
    return '⛈️';
  },

  weatherLabel(code) {
    if (code === 0) return 'בהיר';
    if (code <= 2) return 'מעונן חלקית';
    if (code === 3) return 'מעונן';
    if (code <= 48) return 'ערפילי';
    if (code <= 57) return 'טפטוף';
    if (code <= 67) return 'גשום';
    if (code <= 77) return 'שלג';
    if (code <= 82) return 'ממטרים';
    if (code <= 86) return 'שלג';
    return 'סופות';
  },

  // driving legs between consecutive points, via the public OSRM server (keyless).
  // The in-flight promise is cached per coordinate chain, so a re-render reuses the
  // same answer (and two racing renders share one request); failures aren't kept.
  // The answer also carries the road itself — `legs.geometry`, [lat, lon] pairs for
  // the whole chain — which the trip map draws under its pins: one request serves
  // the travel rows and the map line, instead of each asking for its own.
  //
  // Two stops a short walk apart are walked: the router only knows cars, and a car between
  // the Colosseum and the Forum went round half of Rome (Dec 25 2026). Such a leg is
  // `walk: true` with its time on foot, and a straight line on the map; `drive` keeps the
  // car's minutes, which the "can't be reached in time" rule goes by on the server too.
  WALK_KM: 1.2,
  routeCache: new Map(),
  legsOf(points, route, waypoints) {
    const rad = Math.PI / 180;
    const apart = (a, b) => Math.hypot((b.lat - a.lat) * 111.2, (b.lon - a.lon) * 111.2 * Math.cos(a.lat * rad));
    const at = points.map((p) => ({ lat: +p.lat, lon: +p.lon }));
    const legs = route.legs.map((l, i) => {
      const drive = Math.round(l.duration / 60);
      const air = apart(at[i], at[i + 1]);
      if (air <= this.WALK_KM) {
        const km = air * 1.3; // streets are not a straight line
        return { minutes: Math.round(km / 0.08), km: +km.toFixed(1), walk: true, drive };
      }
      return { minutes: drive, km: l.distance >= 9500 ? Math.round(l.distance / 1000) : +(l.distance / 1000).toFixed(1), drive };
    });
    const road = route.geometry && route.geometry.coordinates;
    legs.geometry = null;
    if (Array.isArray(road)) {
      const line = [];
      let from = 0;
      legs.forEach((leg, i) => {
        // where on the road this leg ends: the point nearest to the stop the router snapped to
        const end = waypoints && waypoints[i + 1] && waypoints[i + 1].location;
        let to = road.length - 1;
        if (i < legs.length - 1 && end) {
          // the first pass by the stop counts: a day that ends where it began passes it twice
          let best = Infinity;
          for (let k = from; k < road.length; k++) {
            const d = Math.abs(road[k][0] - end[0]) + Math.abs(road[k][1] - end[1]);
            if (d < best - 1e-9) { best = d; to = k; }
            if (best < 2e-6) break;
          }
        }
        if (leg.walk) line.push([at[i].lat, at[i].lon], [at[i + 1].lat, at[i + 1].lon]);
        else for (let k = from; k <= to; k++) line.push([road[k][1], road[k][0]]);
        from = to;
      });
      legs.geometry = line;
    }
    return legs;
  },
  async routeLegs(points) {
    if (!points || points.length < 2) return [];
    const chain = points.map((p) => `${(+p.lon).toFixed(5)},${(+p.lat).toFixed(5)}`).join(';');
    if (this.routeCache.has(chain)) return this.routeCache.get(chain);
    const promise = (async () => {
      const res = await fetch(`https://router.project-osrm.org/route/v1/driving/${chain}?overview=full&geometries=geojson`);
      if (!res.ok) throw new Error('routing unavailable');
      const data = await res.json();
      const route = data.routes?.[0];
      if (!route || !route.legs) throw new Error('no route');
      return this.legsOf(points, route, data.waypoints);
    })();
    this.routeCache.set(chain, promise);
    try { return await promise; } catch (err) { this.routeCache.delete(chain); throw err; }
  },

  // opts: {country, limit, radius} — country is the trip's Hebrew country name,
  // which the server maps to the ISO code providers like LiteAPI ask for
  async hotelsNear(lat, lon, opts = {}) {
    const p = new URLSearchParams({ lat, lon });
    if (opts.country) p.set('country', opts.country);
    if (opts.limit) p.set('limit', opts.limit);
    if (opts.radius) p.set('radius', opts.radius);
    const res = await fetch('/api/hotels?' + p);
    if (!res.ok) throw new Error('hotels unavailable');
    return res.json();
  },

  // cheapest offer per hotel id for one night (or range) — {} when the active
  // content provider can't price, which the caller renders as "no price line"
  async hotelPrices(ids, { checkin, checkout, adults, currency } = {}) {
    if (!ids || !ids.length || !checkin || !checkout) return {};
    const p = new URLSearchParams({ ids: ids.join(','), checkin, checkout });
    if (adults) p.set('adults', adults);
    if (currency) p.set('currency', currency);
    const res = await fetch('/api/hotels/prices?' + p);
    if (!res.ok) return {};
    const out = await res.json();
    // prices that were not looked up at all (not "no room that night") — see routes/hotels.js
    if (res.headers.get('X-Prices') === 'off') Object.defineProperty(out, 'off', { value: true });
    return out;
  },

  async hotelDetail(id) {
    const res = await fetch('/api/hotels/detail?id=' + encodeURIComponent(id));
    if (!res.ok) throw new Error('hotel details unavailable');
    return res.json();
  },

  // POI autocomplete: Google Places via our own server (the key never reaches the
  // browser), Photon as the keyless fallback — no key, an error, or an empty answer
  // all land there. Google rows carry a place_id instead of coordinates; the picker
  // resolves it on pick via resolvePlace.
  async searchPois(q, biasLat, biasLon) {
    if (!q || q.length < 2) return [];
    try {
      let url = '/api/places/autocomplete?q=' + encodeURIComponent(q);
      if (Number.isFinite(biasLat) && Number.isFinite(biasLon)) url += `&lat=${biasLat}&lon=${biasLon}`;
      const res = await fetch(url);
      if (res.ok) {
        const rows = await res.json();
        if (rows.length) return rows;
      }
    } catch { /* fall through to Photon */ }
    return this.photonPois(q, biasLat, biasLon);
  },

  // placeId → {lat, lon}; null coordinates when the lookup fails — same as free text
  async resolvePlace(placeId) {
    try {
      const res = await fetch('/api/places/details?id=' + encodeURIComponent(placeId));
      if (!res.ok) return { lat: null, lon: null };
      return await res.json();
    } catch { return { lat: null, lon: null }; }
  },

  // Photon — keyless OSM autocomplete. The fallback above, and the coordinate source
  // for locateInBrowser, which needs lat/lon on every hit without a second request.
  async photonPois(q, biasLat, biasLon) {
    if (!q || q.length < 2) return [];
    // lang=en: Photon's default is the local OSM name — Greek script for Athens,
    // Kanji for Tokyo. Latin names our travelers can actually read, and the
    // server-side place verifier (lib/places.js) matches Latin tokens anyway.
    let url = 'https://photon.komoot.io/api/?limit=6&lang=en&q=' + encodeURIComponent(q);
    if (Number.isFinite(biasLat) && Number.isFinite(biasLon)) url += `&lat=${biasLat}&lon=${biasLon}`;
    let res;
    try { res = await fetch(url); } catch (e) { this.photonDown = true; throw e; }
    // Photon is one free server; when it is down (Dec 12: "upstream connect error" for
    // every request) the map's backfill goes straight to Nominatim instead of asking it
    // a hundred times first
    this.photonDown = res.status >= 500;
    if (!res.ok) return [];
    const data = await res.json();
    return (data.features || []).map((f) => {
      const p = f.properties || {};
      return {
        name: p.name || [p.street, p.housenumber].filter(Boolean).join(' '),
        detail: [p.city || p.county, p.country].filter(Boolean).join(', '),
        kind: p.osm_value || p.osm_key || '',
        lat: f.geometry?.coordinates?.[1],
        lon: f.geometry?.coordinates?.[0],
        cc: (p.countrycode || '').toLowerCase() || null, // locateInBrowser's country check
      };
    }).filter((r) => r.name);
  },

  // Nominatim — OSM's own geocoder, keyless. The second opinion for what Photon can't
  // place: it knows addresses and alternate names Photon's index drops. Its usage
  // policy allows one request a second and asks for caching, so calls are spaced
  // here (one queue for the whole page) and each query is answered once a visit.
  // {cc} narrows to one country; {near} only orders the results (no hard box —
  // the caller checks distance itself).
  _nomQueue: Promise.resolve(),
  _nomCache: new Map(),
  nominatim(q, { cc, near } = {}) {
    if (!q || q.length < 2) return Promise.resolve([]);
    const key = `${q}|${cc || ''}`;
    if (this._nomCache.has(key)) return this._nomCache.get(key);
    let url = 'https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&addressdetails=1&accept-language=en&q='
      + encodeURIComponent(q);
    if (cc) url += '&countrycodes=' + encodeURIComponent(cc);
    if (near && Number.isFinite(near.lat) && Number.isFinite(near.lon)) {
      const d = 1.5; // ~150km box to prefer, not to require (bounded=0)
      url += `&viewbox=${near.lon - d},${near.lat + d},${near.lon + d},${near.lat - d}`;
    }
    const run = this._nomQueue.then(async () => {
      const wait = new Promise((r) => setTimeout(r, 1100));
      try {
        const res = await fetch(url);
        if (!res.ok) { console.warn('geo: Nominatim answered', res.status); return []; }
        const rows = await res.json();
        return (Array.isArray(rows) ? rows : []).map((r) => ({
          name: r.name || (r.display_name || '').split(',')[0],
          detail: r.display_name || '',
          kind: r.type || '',
          lat: Number(r.lat),
          lon: Number(r.lon),
          cc: (r.address?.country_code || '').toLowerCase() || null,
        })).filter((r) => Number.isFinite(r.lat) && Number.isFinite(r.lon));
      } catch (e) {
        console.warn('geo: Nominatim lookup failed', e && e.message);
        return [];
      } finally {
        await wait;
      }
    });
    this._nomQueue = run.catch(() => {});
    this._nomCache.set(key, run);
    return run;
  },

  poiIcon(kind) {
    const map = {
      restaurant: '🍽️', cafe: '☕', bar: '🍸', fast_food: '🍔',
      hotel: '🏨', guest_house: '🏨', hostel: '🛏️',
      museum: '🖼️', attraction: '🎡', viewpoint: '🌄', artwork: '🎨',
      beach: '🏖️', beach_resort: '🏖️', peak: '⛰️', park: '🌳', garden: '🌷',
      castle: '🏰', ruins: '🏛️', monument: '🗿', place_of_worship: '⛪',
      airport: '✈️', station: '🚉', mall: '🛍️', marketplace: '🛒',
      city: '🏙️', town: '🏘️', village: '🏡', island: '🏝️',
    };
    return map[kind] || '📍';
  },

  // turn a text input into a place-picker dropdown; onPick({name, detail, lat, lon})
  attachPlaceAutocomplete(input, { getBias, onPick } = {}) {
    const wrap = document.createElement('div');
    wrap.className = 'autocomplete-wrap';
    input.parentNode.insertBefore(wrap, input);
    wrap.appendChild(input);
    const list = document.createElement('div');
    list.className = 'autocomplete-list glass';
    wrap.appendChild(list);

    let timer = null;
    let lastPicked = null;
    input.addEventListener('input', () => {
      lastPicked = null;
      clearTimeout(timer);
      const q = input.value.trim();
      if (q.length < 2) { list.classList.remove('open'); return; }
      timer = setTimeout(async () => {
        const bias = getBias ? getBias() : {};
        const places = await this.searchPois(q, bias.lat, bias.lon).catch(() => []);
        if (!places.length) { list.classList.remove('open'); return; }
        list.innerHTML = places.map((p, i) => `
          <button type="button" class="autocomplete-item" data-i="${i}">
            <span class="ac-icon">${this.poiIcon(p.kind)}</span>
            <span class="ac-name">${p.name.replace(/</g, '&lt;')}</span>
            <span class="ac-meta">${(p.detail || '').replace(/</g, '&lt;')}</span>
          </button>`).join('');
        list.classList.add('open');
        list.querySelectorAll('.autocomplete-item').forEach((btn) => {
          btn.onclick = async () => {
            const p = places[+btn.dataset.i];
            input.value = p.name;
            list.classList.remove('open');
            // a Google row carries a place_id, not coordinates — resolve now, so
            // getPicked and onPick hand over lat/lon the same way for every source
            if (p.place_id && p.lat == null) {
              const c = await this.resolvePlace(p.place_id);
              p.lat = c.lat;
              p.lon = c.lon;
            }
            lastPicked = p;
            if (onPick) onPick(p);
          };
        });
      }, 300);
    });
    input.addEventListener('keydown', (e) => {
      const open = list.classList.contains('open');
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        if (open) { e.preventDefault(); TRIPMAKER.acMove(list, e.key === 'ArrowDown' ? 1 : -1); }
      } else if (e.key === 'Enter' && open) {
        const act = list.querySelector('.autocomplete-item.active') || list.querySelector('.autocomplete-item');
        if (act) { e.preventDefault(); act.click(); }
      } else if (e.key === 'Escape') {
        list.classList.remove('open');
      }
    });
    document.addEventListener('click', (e) => {
      if (!wrap.contains(e.target)) list.classList.remove('open');
    });
    return { getPicked: () => lastPicked, clear: () => { lastPicked = null; } };
  },

  // place photos from Wikimedia Commons (keyless, CORS-enabled); [] when nothing relevant
  photoCache: new Map(),
  async placePhotos(query, limit = 8) {
    if (!query) return [];
    if (this.photoCache.has(query)) return this.photoCache.get(query);
    const url = 'https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*' +
      `&generator=search&gsrnamespace=6&gsrlimit=${limit}` +
      '&gsrsearch=' + encodeURIComponent('filetype:bitmap ' + query) +
      '&prop=imageinfo&iiprop=url|mime&iiurlwidth=480';
    try {
      const res = await fetch(url);
      const data = await res.json();
      const pages = Object.values(data.query?.pages || {}).sort((a, b) => (a.index || 0) - (b.index || 0));
      const photos = pages
        .map((p) => p.imageinfo?.[0])
        .filter((ii) => ii && /image\/(jpeg|png)/.test(ii.mime || ''))
        .map((ii) => ({ thumb: ii.thumburl || ii.url, full: ii.url }));
      this.photoCache.set(query, photos);
      return photos;
    } catch { return []; }
  },

  // fill a container with a horizontal photo strip; removes it when nothing found.
  // `lead` is the stop's own verified photo (trip-photos.js) — { thumb, full, credit,
  // link } — and takes the first slot, ahead of the search results, with its credit
  // shown when it is opened. It is the one photo in the strip we know is of this place.
  async renderGallery(container, query, { lead = null } = {}) {
    const esc = (s) => String(s || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const slot = (p, attrs = '') => `<span class="gal-ph skl"${attrs}><img src="${esc(p.thumb)}" data-full="${esc(p.full)}" loading="lazy" alt=""></span>`;
    const leadHtml = lead ? slot(lead, ` data-credit="${esc(lead.credit)}" data-link="${esc(lead.link)}" title="${esc(lead.credit)}"`) : '';
    container.innerHTML = leadHtml + '<span class="gal-ph skl"></span>'.repeat(lead ? 3 : 4);
    const wire = () => container.querySelectorAll('img:not([data-wired])').forEach((img) => {
      img.dataset.wired = '1';
      const reveal = () => { img.classList.add('loaded'); img.parentElement.classList.remove('skl'); };
      if (img.complete && img.naturalWidth) reveal(); else img.onload = reveal;
      img.onerror = () => img.parentElement.remove();
      img.onclick = (e) => {
        e.stopPropagation();
        const s = img.parentElement.dataset;
        TRIPMAKER.openLightbox(img.dataset.full, { caption: s.credit || '', link: s.link || '' });
      };
    });
    wire(); // the lead is on screen while the search runs
    const photos = query ? await this.placePhotos(query) : [];
    if (!photos.length && !lead) { container.remove(); return; }
    // each photo keeps shimmering in its own slot and fades in once decoded — no empty boxes, no reflow
    container.querySelectorAll('.gal-ph:not([data-credit])').forEach((el) => el.remove());
    container.insertAdjacentHTML('beforeend', photos.map((p) => slot(p)).join(''));
    wire();
  },
};
