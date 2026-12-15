// A stop's photo, on its card's tile.
//
// The server decides which stops have a photo we can vouch for (routes/photos.js,
// lib/stop-photos.js); this only draws. Like the closed-door mark (trip-hours.js) it is a
// pass over cards that already exist, not part of the card template: the itinerary
// renders at full speed without waiting on Wikimedia or Google, and a stop with no photo
// — or a photo that fails to load — keeps exactly the emoji tile it had.
const TripPhotos = (() => {
  let cache = null;    // { stops } — the last answer for this trip
  let pending = null;  // one request in flight, however many renders ask for it
  let follow = null;   // the timer of a follow-up ask while the server is still looking
  let tries = 0;
  const seen = new Map(); // photo (and tile size) -> the decoded <img> this page last showed it in
  const painted = new Set(); // the containers apply() has drawn into, for a follow-up to redraw

  function fetchPhotos(code, ids) {
    const q = ids && ids.length ? `?ids=${ids.join(',')}` : '';
    return fetch(`/api/trips/code/${encodeURIComponent(code)}/photos${q}`)
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null);
  }

  // The last answer for each of the last few trips, kept in the browser: a trip opened
  // again draws its photos in the same pass as the cards, so no card grows under the
  // reader's thumb when the answer comes back (Ofir, 2026-12-14: "שתמונות לא יטענו בבום
  // כזה ויקפיצו את המסך"). The fresh answer is still asked for, and only adds to it.
  const STORE = 'tm_stop_photos';
  const KEEP = 6;
  function stored(code) {
    try { const all = JSON.parse(localStorage.getItem(STORE) || '{}'); return (all[code] && all[code].stops) || null; } catch { return null; }
  }
  function store(code, stops) {
    try {
      const all = JSON.parse(localStorage.getItem(STORE) || '{}') || {};
      const slim = {};
      for (const [id, p] of Object.entries(stops || {})) slim[id] = { url: p.url, large: p.large, w: p.w, credit: p.credit, link: p.link, generic: p.generic || undefined };
      all[code] = { t: Date.now(), stops: slim };
      const keys = Object.keys(all).sort((a, b) => all[b].t - all[a].t);
      keys.slice(KEEP).forEach((k) => delete all[k]);
      localStorage.setItem(STORE, JSON.stringify(all));
    } catch { /* full or private: the photos simply arrive the slow way */ }
  }

  let fresh = false; // the server was asked on this page (a stored answer alone is not enough)
  async function load(code) {
    if (cache && fresh) return cache;
    if (pending) return pending;
    // the answer trip.html asked for before the scripts, taken once
    const first = window.__tripFirst && window.__tripFirst.code === code && window.__tripFirst.photos;
    if (first) window.__tripFirst.photos = null;
    pending = (first || fetchPhotos(code)).then((data) => {
      pending = null;
      fresh = true;
      if (data && data.stops) {
        cache = { stops: { ...((cache && cache.stops) || {}), ...data.stops }, pending: data.pending || 0, more: !!data.more };
        if (!cache.pending) store(code, cache.stops);
      } else if (!cache) cache = data;
      followUp(code);
      return cache;
    });
    return pending;
  }

  // A trip nobody has looked at yet: the server answers what it found in time and says how
  // many stops it is still looking up (routes/photos.js). Ask again a few times, a little
  // later each time, and lay the new photos over the tiles already on screen.
  function followUp(code) {
    if (!cache || !cache.pending || tries >= 4 || follow) return;
    tries++;
    follow = setTimeout(async () => {
      follow = null;
      const data = await fetchPhotos(code);
      if (!data || !data.stops || !cache) return;
      cache = { stops: { ...cache.stops, ...data.stops }, pending: data.pending || 0, more: cache.more };
      if (!cache.pending) store(code, cache.stops);
      painted.forEach((el) => { if (el.isConnected) draw(el); else painted.delete(el); });
      followUp(code);
    }, 1500 * tries);
  }

  // A long trip: the trip-wide answer covers its first stops only (`more`, routes/photos.js).
  // Cards past them are asked for by id, the ones on screen, once each — a stop the
  // server is still looking up is asked again a little later, twice at most.
  const asked = new Set();
  async function fillRest(container, code, round = 0) {
    if (!cache || !cache.more || round > 2) return;
    const want = [];
    container.querySelectorAll('.sc-media[data-photo-stop]').forEach((tile) => {
      const id = tile.dataset.photoStop;
      if (cache.stops[id] || (!round && asked.has(id)) || want.includes(id)) return;
      if (round && !asked.has(id)) return;
      want.push(id);
    });
    if (!want.length) return;
    want.forEach((id) => asked.add(id));
    let left = 0;
    for (let i = 0; i < want.length; i += 60) {
      const data = await fetchPhotos(code, want.slice(i, i + 60));
      if (!data || !data.stops || !cache) return;
      cache.stops = { ...cache.stops, ...data.stops };
      left += data.pending || 0;
      if (container.isConnected) draw(container);
    }
    if (!left) store(code, cache.stops);
    else setTimeout(() => { if (container.isConnected) fillRest(container, code, round + 1); }, 2000 * (round + 1));
  }

  // Right after a build, before the route is first shown (trip-plan.js): ask for the
  // photos of the stops the route opens on, and decode them here. The page that then
  // opens draws them in its first pass — the answer from localStorage (stored()), the
  // pictures from the browser's cache — so the first look at the route already has its
  // photos (Ofir, 2026-12-14: "עדיף לטעון עוד כמה שניות ושיהיה במבט הראשון את התמונות").
  // Never longer than `ms`: what isn't in by then fades in on the route, in its held room.
  async function prewarm(code, ids, ms = 4000) {
    const want = [...new Set((ids || []).map(String))].slice(0, 12);
    if (!code || !want.length) return 0;
    const until = Date.now() + ms;
    const wait = (t) => new Promise((ok) => setTimeout(ok, Math.max(0, t)));
    const got = {};
    const decoding = [];
    const decodeOne = (p) => new Promise((ok) => {
      const img = new Image();
      img.decoding = 'async';
      img.referrerPolicy = 'no-referrer';
      img.onload = () => (img.decode ? img.decode().catch(() => {}) : Promise.resolve()).then(ok);
      img.onerror = ok;
      // the copy the card will ask for: the wide one for a card-wide photo (paint())
      img.src = p.large && (!p.w || p.w >= WIDE_MIN) ? p.large : p.url;
    });
    while (Date.now() < until) {
      const data = await Promise.race([fetchPhotos(code, want), wait(until - Date.now()).then(() => null)]);
      if (data && data.stops) {
        for (const id of want) {
          const p = data.stops[id];
          if (p && p.url && !got[id]) { got[id] = p; decoding.push(decodeOne(p)); }
        }
      }
      if (!data || !data.pending || want.every((id) => got[id])) break;
      await wait(Math.min(1200, until - Date.now()));
    }
    if (Object.keys(got).length) store(code, { ...(stored(code) || {}), ...got });
    await Promise.race([Promise.all(decoding), wait(until - Date.now())]);
    return Object.keys(got).length;
  }

  // a stop was added or its place changed — ask again (the server answers from its cache)
  function invalidate() { cache = null; fresh = false; tries = 0; asked.clear(); if (follow) { clearTimeout(follow); follow = null; } }

  // the photo we hold for a stop, if the answer is already in — for the stop sheet
  const get = (id) => (cache && cache.stops && cache.stops[id]) || null;

  // below this width a picture stays the small tile: spread across a whole card it blurs
  const WIDE_MIN = 600;

  // known: the answer was already here when the card was drawn, so the card is laid out
  // at its photo's size from the start, a quiet tone holding the place until the picture
  // has decoded and fades in. A photo that arrives later opens its box with a short
  // growth instead of a jump (ds.css .ph-open), and only once it has fully decoded.
  function paint(tile, photo, known) {
    if (tile.querySelector('img')) return; // a repaint must not stack a second image
    let wide = (!photo.w || photo.w >= WIDE_MIN) && !!tile.closest('.tm-route');
    // A photo that lands after its card is already on screen stays in the card's small
    // tile for this visit: a row that grows into a photo card under the reader's eyes is
    // a swap (Ofir, 2026-12-15), and one above the screen would push the page. Below the
    // screen it may still open the card — nobody sees it, and nothing above the reader moves. The next visit has the answer stored and draws
    // the photo card from its first frame.
    if (wide && !known) {
      const r = tile.getBoundingClientRect();
      if (r.top < window.innerHeight) wide = false;
    }
    const key = `${photo.url}|${wide ? 'w' : 's'}`;
    // the day drawn again (after a delete, a move, an undo, a day tapped back to): the
    // picture the old card showed, already decoded, moves into the new one — a new image
    // would be picked from its srcset a beat later and the card would blink to its emoji
    const prev = seen.get(key);
    const reuse = prev && !prev.isConnected && prev.complete && prev.naturalWidth ? prev : null;
    const img = reuse || new Image();
    if (!wide) tile.classList.add('photo-sm');
    else if (known || reuse) { tile.classList.add('ph-box'); tile.closest('.stop-card')?.classList.add('ph-card'); }
    else img.loading = 'lazy';
    if (reuse) {
      tile.appendChild(img);
      tile.classList.add('has-photo');
    } else {
      img.alt = '';
      img.decoding = 'async';
      img.referrerPolicy = 'no-referrer';
      // a stop with a photo opens on it across the whole card (ds.css), up to ~560px wide on a
      // 3x phone — the 330px thumb is the tile's, the 960px copy is the card's
      if (photo.large && photo.large !== photo.url) {
        img.srcset = `${photo.url} 330w, ${photo.large} 960w`;
        img.sizes = wide ? '(max-width: 560px) 92vw, 560px' : '64px';
      }
      // shown only once it has actually arrived and decoded: until then, and forever if it
      // never does, the emoji underneath is the tile
      let shown = false;
      const show = () => {
        if (shown || !img.isConnected) return;
        shown = true;
        const t = img.parentNode; // the tile it sits in now (a redraw may have moved it)
        if (wide && !t.classList.contains('ph-box')) {
          t.style.setProperty('--ph-from', t.offsetHeight + 'px');
          t.classList.add('ph-box', 'ph-open');
          t.closest('.stop-card')?.classList.add('ph-card');
          t.addEventListener('animationend', () => t.classList.remove('ph-open'), { once: true });
        }
        t.classList.add('has-photo');
        seen.set(key, img);
      };
      img.onload = () => { (img.decode ? img.decode() : Promise.resolve()).then(show, show); };
      img.onerror = () => {
        const t = img.parentNode || tile;
        img.remove(); t.querySelector('.ph-note')?.remove(); t.classList.remove('photo-sm', 'ph-box', 'ph-generic'); t.closest('.stop-card')?.classList.remove('ph-card');
      };
      img.src = photo.url;
      tile.appendChild(img);
    }
    // a picture of the activity, not of this very place (lib/generic-photos.js): it says so
    if (photo.generic) {
      tile.classList.add('ph-generic');
      const note = document.createElement('em');
      note.className = 'ph-note';
      note.textContent = 'להמחשה';
      tile.appendChild(note);
    }
    if (photo.credit) tile.title = `📷 ${photo.credit}`;
  }

  function draw(container, known = false) {
    const stops = cache && cache.stops;
    if (!stops) return;
    container.querySelectorAll('.sc-media[data-photo-stop]').forEach((tile) => {
      const photo = stops[tile.dataset.photoStop];
      if (photo && photo.url) paint(tile, photo, known);
    });
  }

  async function apply(container, code) {
    if (!container || !code) return;
    if (!cache) { const st = stored(code); if (st) cache = { stops: st, pending: 0 }; }
    // whatever is already known goes on in the same pass that drew the cards
    if (cache && cache.stops) { painted.add(container); draw(container, true); }
    const data = await load(code);
    if (!data || !data.stops) return;
    painted.add(container);
    draw(container);
    fillRest(container, code);
  }

  // Before the itinerary's first paint (trip.js): give the photos' answer up to `ms` to
  // arrive, so each card that has a photo is drawn at its photo's size from the start —
  // a quiet box the picture fades into — instead of a row that grows when it lands.
  // A trip whose answer this browser already keeps (stored()) doesn't wait at all.
  const pause = (t) => new Promise((ok) => setTimeout(ok, Math.max(0, t)));
  function ready(code, ms = 900) {
    if (!code || (cache && cache.stops) || stored(code)) return Promise.resolve();
    return Promise.race([load(code).catch(() => null), pause(ms)]);
  }

  return { apply, invalidate, get, load, prewarm, ready };
})();
