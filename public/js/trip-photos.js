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
    if (!cache || !cache.pending || follow) return;
    // the last ask is over and some stops are still being looked up: their held room
    // becomes the stop's picture tile for this visit (the next visit has the answer)
    if (tries >= 4) { painted.forEach((el) => { if (el.isConnected) settle(el); else painted.delete(el); }); return; }
    tries++;
    follow = setTimeout(async () => {
      follow = null;
      const data = await fetchPhotos(code);
      if (!cache) return;
      if (!data || !data.stops) { painted.forEach((el) => { if (el.isConnected) settle(el); }); return; }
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
    if (!cache || !cache.more) return;
    if (round > 2) { if (container.isConnected) settle(container); return; }
    const want = [];
    const ids = [...container.querySelectorAll('.sc-media[data-photo-stop]')].map((tile) => tile.dataset.photoStop);
    container.querySelectorAll('.dv-media[data-day-stops]').forEach((tile) => dayCands(tile).slice(0, 3).forEach((c) => ids.push(c.id)));
    ids.forEach((id) => {
      if (cache.stops[id] || (!round && asked.has(id)) || want.includes(id)) return;
      if (round && !asked.has(id)) return;
      want.push(id);
    });
    if (!want.length) { if (!round) settle(container); return; }
    want.forEach((id) => asked.add(id));
    let left = 0;
    for (let i = 0; i < want.length; i += 60) {
      const data = await fetchPhotos(code, want.slice(i, i + 60));
      if (!data || !data.stops || !cache) { if (container.isConnected) settle(container); return; }
      cache.stops = { ...cache.stops, ...data.stops };
      left += data.pending || 0;
      if (container.isConnected) draw(container);
    }
    if (!left) { store(code, cache.stops); if (container.isConnected) settle(container); }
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

  // Every stop on the route opens on its photo across the card (ds.css .ph-box), and the
  // card holds that room from its very first frame, whether the answer is in or not: a
  // quiet moving tone until the picture has arrived and decoded, then the picture fades
  // in. Nothing grows, nothing jumps, and a brand-new trip — whose photos the server is
  // still looking up — looks the same as one opened for the tenth time (Ofir, 2026-12-15:
  // a new trip showed its photos as small stamps on the side, the old way). A photo too
  // narrow to spread across a card sits whole in the middle of the box, over a soft blur
  // of itself (.ph-fit); a stop that ends with no photo at all keeps the box as its
  // picture tile, the stop's sign large on its tone (.ph-none, settle()).
  function hold(container) {
    container.querySelectorAll('.tm-route .sc-media[data-photo-stop]').forEach((tile) => {
      if (tile.classList.contains('ph-box')) return;
      tile.classList.add('ph-box');
      tile.closest('.stop-card')?.classList.add('ph-card');
    });
  }

  // nothing more is coming for the boxes still waiting in this container
  function settle(container) {
    container.querySelectorAll('.tm-route .sc-media.ph-box:not(.has-photo)').forEach((tile) => {
      if (!tile.querySelector('img')) tile.classList.add('ph-none');
    });
    container.querySelectorAll('.dv-media[data-day-stops]').forEach((tile) => {
      if (!tile.querySelector('img')) tile.classList.add('ph-none');
    });
  }

  function paint(tile, photo, known) {
    if (tile.querySelector('img')) return; // a repaint must not stack a second image
    const route = !!tile.closest('.tm-route');
    const fit = route && !!photo.w && photo.w < WIDE_MIN;
    const key = `${photo.url}|${route ? (fit ? 'f' : 'w') : 's'}`;
    if (route) {
      tile.classList.add('ph-box');
      tile.classList.remove('ph-none');
      tile.closest('.stop-card')?.classList.add('ph-card');
      if (fit) { tile.classList.add('ph-fit'); tile.style.setProperty('--ph-bg', `url(${JSON.stringify(photo.url)})`); }
    } else tile.classList.add('photo-sm');
    // the day drawn again (after a delete, a move, an undo, a day tapped back to): the
    // picture the old card showed, already decoded, moves into the new one — a new image
    // would be picked from its srcset a beat later and the card would blink to its emoji
    const prev = seen.get(key);
    const reuse = prev && !prev.isConnected && prev.complete && prev.naturalWidth ? prev : null;
    if (reuse) {
      tile.appendChild(reuse);
      tile.classList.add('has-photo');
    } else {
      const img = new Image();
      img.alt = '';
      img.decoding = 'async';
      img.referrerPolicy = 'no-referrer';
      if (!known) img.loading = 'lazy';
      // a stop with a photo opens on it across the whole card (ds.css), up to ~560px wide on a
      // 3x phone — the 330px thumb is the tile's, the 960px copy is the card's
      // (a narrow one is shown at its own size, so its own file is the copy)
      if (photo.large && photo.large !== photo.url && !fit) {
        img.srcset = `${photo.url} 330w, ${photo.large} 960w`;
        img.sizes = route ? '(max-width: 560px) 92vw, 560px' : '64px';
      }
      // shown only once it has actually arrived and decoded: until then the held tone is
      // the box, and if it never does the box keeps the stop's sign (.ph-none)
      let shown = false;
      const show = () => {
        if (shown || !img.isConnected) return;
        shown = true;
        img.parentNode.classList.add('has-photo'); // the tile it sits in now (a redraw may have moved it)
        seen.set(key, img);
      };
      img.onload = () => { (img.decode ? img.decode() : Promise.resolve()).then(show, show); };
      img.onerror = () => {
        const t = img.parentNode || tile;
        img.remove(); t.querySelector('.ph-note')?.remove();
        t.classList.remove('photo-sm', 'ph-generic', 'ph-fit', 'has-photo');
        if (t.classList.contains('ph-box')) t.classList.add('ph-none');
      };
      img.src = photo.url;
      tile.appendChild(img);
    }
    // a picture of the activity, not of this very place (lib/generic-photos.js): it says so
    if (photo.generic && !tile.querySelector('.ph-note')) {
      tile.classList.add('ph-generic');
      const note = document.createElement('em');
      note.className = 'ph-note';
      note.textContent = 'להמחשה';
      tile.appendChild(note);
    }
    if (photo.credit) tile.title = `📷 ${photo.credit}`;
  }

  // ---- "כל הימים": one picture a day (TripCalendar.renderDays) ----
  // Each day's tile lists its stops with a score (trip-calendar.js dayPhotoCandidates,
  // lower is better); the best one with a photo is the day's picture, an illustration
  // counted 60 worse than a real photo. The 330px copy fills a 68px tile at 3x. A tile
  // keeps its room and its day's colour until the picture has decoded, then it fades in;
  // a later, better answer (a stop the server was still looking up) replaces it the same way.
  const dayShown = new Map(); // photo url -> the decoded <img> a day tile showed it in
  function dayCands(tile) {
    return (tile.dataset.dayStops || '').split(',').filter(Boolean).map((p) => {
      const [id, sc] = p.split(':');
      return { id, s: +sc || 0 };
    }).sort((a, b) => a.s - b.s);
  }
  function pickDay(tile) {
    const stops = cache && cache.stops;
    if (!stops) return null;
    let best = null, bs = Infinity;
    for (const c of dayCands(tile)) {
      const p = stops[c.id];
      if (!p || !p.url) continue;
      const s = c.s + (p.generic ? 60 : 0);
      if (s < bs) { bs = s; best = p; }
    }
    return best;
  }
  function paintDay(tile, photo, known) {
    if (tile.dataset.shown === photo.url) return;
    tile.dataset.shown = photo.url;
    tile.classList.remove('ph-none');
    const old = [...tile.querySelectorAll('img')];
    const prev = dayShown.get(photo.url);
    if (prev && !prev.isConnected && prev.complete && prev.naturalWidth) {
      // the list drawn again (a name saved, a day moved): the picture it showed moves in as it was
      tile.insertBefore(prev, tile.firstChild);
      old.forEach((o) => o.remove());
      return;
    }
    const img = new Image();
    img.alt = '';
    img.decoding = 'async';
    img.referrerPolicy = 'no-referrer';
    if (!known) img.loading = 'lazy';
    const show = () => {
      if (!img.isConnected) return;
      img.classList.add('on');
      dayShown.set(photo.url, img);
      setTimeout(() => old.forEach((o) => o.remove()), 400);
    };
    img.onload = () => { (img.decode ? img.decode() : Promise.resolve()).then(show, show); };
    img.onerror = () => {
      img.remove();
      if (tile.dataset.shown === photo.url) delete tile.dataset.shown;
      if (!tile.querySelector('img')) tile.classList.add('ph-none');
    };
    img.src = photo.url;
    tile.insertBefore(img, tile.firstChild);
    if (photo.credit) tile.title = `📷 ${photo.credit}`;
  }
  function drawDays(container, known) {
    container.querySelectorAll('.dv-media[data-day-stops]').forEach((tile) => {
      const p = pickDay(tile);
      if (p) paintDay(tile, p, known);
    });
  }

  function draw(container, known = false) {
    const stops = cache && cache.stops;
    if (!stops) return;
    container.querySelectorAll('.sc-media[data-photo-stop]').forEach((tile) => {
      const photo = stops[tile.dataset.photoStop];
      if (photo && photo.url) paint(tile, photo, known);
    });
    drawDays(container, known);
    // the server's whole answer for this trip is in: what has no photo now won't get one
    if (fresh && !cache.pending && !cache.more) settle(container);
  }

  async function apply(container, code) {
    if (!container || !code) return;
    // the room for every photo, in the same pass that drew the cards
    hold(container);
    if (!cache) { const st = stored(code); if (st) cache = { stops: st, pending: 0 }; }
    // whatever is already known goes on in that same pass
    if (cache && cache.stops) { painted.add(container); draw(container, true); }
    const data = await load(code);
    if (!data || !data.stops) { if (container.isConnected) settle(container); return; }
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
