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
  const painted = new Set(); // the containers apply() has drawn into, for a follow-up to redraw

  function fetchPhotos(code) {
    return fetch(`/api/trips/code/${encodeURIComponent(code)}/photos`)
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null);
  }

  async function load(code) {
    if (cache) return cache;
    if (pending) return pending;
    pending = fetchPhotos(code).then((data) => {
      cache = data; pending = null;
      followUp(code);
      return data;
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
      cache = { stops: { ...cache.stops, ...data.stops }, pending: data.pending || 0 };
      painted.forEach((el) => { if (el.isConnected) draw(el); else painted.delete(el); });
      followUp(code);
    }, 1500 * tries);
  }

  // a stop was added or its place changed — ask again (the server answers from its cache)
  function invalidate() { cache = null; tries = 0; if (follow) { clearTimeout(follow); follow = null; } }

  // the photo we hold for a stop, if the answer is already in — for the stop sheet
  const get = (id) => (cache && cache.stops && cache.stops[id]) || null;

  // below this width a picture stays the small tile: spread across a whole card it blurs
  const WIDE_MIN = 600;

  function paint(tile, photo) {
    if (tile.querySelector('img')) return; // a repaint must not stack a second image
    const img = new Image();
    img.alt = '';
    img.decoding = 'async';
    img.loading = 'lazy';
    img.referrerPolicy = 'no-referrer';
    const wide = !photo.w || photo.w >= WIDE_MIN;
    if (!wide) tile.classList.add('photo-sm');
    // a stop with a photo opens on it across the whole card (ds.css), up to ~560px wide on a
    // 3x phone — the 330px thumb is the tile's, the 960px copy is the card's
    if (photo.large && photo.large !== photo.url) {
      img.srcset = `${photo.url} 330w, ${photo.large} 960w`;
      img.sizes = wide && tile.closest('.tm-route') ? '(max-width: 560px) 92vw, 560px' : '64px';
    }
    // shown only once it has actually arrived: until then, and forever if it never does,
    // the emoji underneath is the tile
    img.onload = () => tile.classList.add('has-photo');
    img.onerror = () => { img.remove(); tile.classList.remove('photo-sm'); };
    img.src = photo.url;
    tile.appendChild(img);
    if (photo.credit) tile.title = `📷 ${photo.credit}`;
  }

  function draw(container) {
    const stops = cache && cache.stops;
    if (!stops) return;
    container.querySelectorAll('.sc-media[data-photo-stop]').forEach((tile) => {
      const photo = stops[tile.dataset.photoStop];
      if (photo && photo.url) paint(tile, photo);
    });
  }

  async function apply(container, code) {
    if (!container || !code) return;
    const data = await load(code);
    if (!data || !data.stops) return;
    painted.add(container);
    draw(container);
  }

  return { apply, invalidate, get, load };
})();
