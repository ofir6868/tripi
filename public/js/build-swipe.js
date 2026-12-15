// While Tzafi builds a trip (trip-plan.js showOverlay), the wait is the destination
// itself: a stack of the places worth knowing there, one strong photo at a time. The
// traveller can mark a card ♥ or ✕ (buttons, a swipe, the arrow keys), or just watch —
// the cards move on by themselves every few seconds, so nobody has to do anything. What
// got a ♥ is woven into the route once it lands (merge(), called by trip.js): each place
// joins the day whose stops sit nearest it, never one that's far from every stop, and
// never one the route already has. The deck comes from routes/swipe.js.
(function () {
  const AUTO_MS = 4200;
  const PAUSE_MS = 9000;
  const MAX_ADD = 5;
  const NEAR_KM = 0.25;
  const FAR_KM = 45;
  const likesKey = (code) => 'tm_swipe_likes_' + code;
  const en = () => document.documentElement.lang === 'en';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const L = (he, english) => (en() ? english : he);
  const reduced = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function readLikes(code) {
    try { return JSON.parse(localStorage.getItem(likesKey(code)) || '[]') || []; } catch { return []; }
  }
  function writeLikes(code, list) {
    try {
      if (list.length) localStorage.setItem(likesKey(code), JSON.stringify(list.slice(-20)));
      else localStorage.removeItem(likesKey(code));
    } catch { /* the likes stay in this tab only */ }
  }

  // a photo is shown only once it is decoded, so no card ever paints half a picture
  function decoded(src) {
    return new Promise((ok) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => (img.decode ? img.decode().catch(() => {}) : Promise.resolve()).then(() => ok(true));
      img.onerror = () => ok(false);
      img.src = src;
    });
  }

  // opts.worth(): asked once, when the first cards are ready — false keeps the deck off
  // the screen. A stack that shows for two seconds and vanishes reads as a glitch (Ofir,
  // 2026-12-14: "מפחיד אותי שזה יופיע לשניה או שתיים או שלוש ואז ... יתבאסו"), so the
  // page shows it only while the build still has a while to go — and once it is up, it
  // stays until the traveller taps "המסלול מוכן" (ready()).
  function start(host, code, opts = {}) {
    if (!host || !code) return { stop() {}, shown: () => false, ready: () => Promise.resolve() };
    const overlay = host.closest('.ai-overlay');
    let stopped = false;
    let queue = [];
    const seen = new Set();
    const likes = readLikes(code);
    const liked = new Set(likes.map((c) => c.q));
    let timer = null;
    let pausedUntil = 0;
    let root = null;
    let dragging = false;
    let touchedAt = 0; // the traveller's last swipe or tap on the deck

    const take = (cards) => {
      for (const c of cards || []) {
        if (!c || !c.img || seen.has(c.q)) continue;
        seen.add(c.q);
        queue.push(c);
      }
    };

    // every photo lies on the pile at its own small angle, the same each time it comes
    // round (a hash of its name), so the pile looks dropped by hand, not stacked by a machine
    function pose(q) {
      let h = 2166136261;
      for (const ch of String(q)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
      const u = (k) => (((h >>> (k * 5)) & 31) / 31) * 2 - 1;
      const sgn = (k) => (u(k) < 0 ? -1 : 1);
      const r = sgn(0) * (3.5 + Math.abs(u(5)) * 5);
      return `--r:${r.toFixed(1)}deg;--x:${(sgn(1) * (6 + Math.abs(u(1)) * 12)).toFixed(0)}px;--y:${(u(2) * 6).toFixed(0)}px;--tr:${(u(3) * 6).toFixed(1)}deg;--kx:${(50 + u(4) * 30).toFixed(0)}%`;
    }

    function cardHtml(c) {
      const name = en() ? String(c.q || '').split(',')[0] : c.t;
      return `<div class="bs-card" data-q="${esc(c.q)}" style="${pose(c.q)}">
        <div class="bs-print">
          <div class="bs-photo">
            <img alt="" decoding="async" draggable="false" src="${esc(c.img)}">
            <i class="bs-grain" aria-hidden="true"></i>
            <span class="bs-stamp yes" aria-hidden="true" data-no-i18n>${L('בא לי', 'Yes')}</span>
            <span class="bs-stamp no" aria-hidden="true" data-no-i18n>${L('פחות', 'Skip')}</span>
          </div>
          <div class="bs-cap" data-no-i18n>
            <b dir="auto">${esc(name)}</b>
            ${!en() && c.line ? `<span class="bs-hand">${esc(c.line)}</span>` : ''}
            ${c.credit ? `<small class="bs-credit" dir="ltr">${esc(c.credit)}</small>` : ''}
          </div>
        </div>
        <i class="bs-tape" aria-hidden="true"></i>
      </div>`;
    }

    // the top four photos are on the pile; the rest wait in the queue
    function paint() {
      const stack = root.querySelector('.bs-stack');
      const want = queue.slice(0, 4);
      const have = [...stack.children].filter((el) => !el.classList.contains('out'));
      have.forEach((el, i) => { if (!want[i] || el.dataset.q !== want[i].q) el.remove(); });
      const now = [...stack.children].filter((el) => !el.classList.contains('out'));
      for (let i = now.length; i < want.length; i++) {
        stack.insertAdjacentHTML('beforeend', cardHtml(want[i]));
      }
      [...stack.children].filter((el) => !el.classList.contains('out')).forEach((el, i) => {
        el.style.setProperty('--i', i);
        el.classList.toggle('top', i === 0);
        el.classList.toggle('is-liked', liked.has(el.dataset.q));
      });
      // the next one waits decoded too
      if (queue[4]) decoded(queue[4].img);
    }

    // a card leaves: ♥ to the right, ✕ to the left, or, when the deck moves on by
    // itself, it fades back and the next one comes forward — it is not counted as either
    function leave(kind) {
      if (stopped || !queue.length) return;
      const stack = root.querySelector('.bs-stack');
      const el = stack.querySelector('.bs-card.top');
      const c = queue.shift();
      if (kind === 'yes' && !liked.has(c.q)) {
        liked.add(c.q);
        likes.push({ t: c.t, q: c.q, lat: c.lat, lon: c.lon, cat: c.cat, line: c.line });
        writeLikes(code, likes);
        TRIPMAKER.track?.('plan_swipe', { code, like: true });
      } else if (kind === 'no') {
        TRIPMAKER.track?.('plan_swipe', { code, like: false });
      }
      // a card nobody decided on comes back at the end; a decided one is done
      if (kind === 'pass') queue.push(c);
      if (el) {
        el.classList.add('out', 'out-' + kind);
        el.classList.remove('top');
        // a decided photo flies off; one nobody decided on slides out and is tucked back
        // under the pile, the way a stack of prints is leafed through
        setTimeout(() => el.remove(), reduced() ? 0 : kind === 'pass' ? 900 : 620);
      }
      if (!queue.length) { finish(); return; }
      paint();
      count();
    }

    function count() {
      const n = likes.length;
      const hint = root.querySelector('.bs-hint');
      hint.textContent = n
        ? L(`${n === 1 ? 'מקום אחד נשמר' : `${n} מקומות נשמרו`} — נשלב במסלול`, `${n} saved for your route`)
        : L('מה מעניין אתכם שם?', 'What catches your eye?');
    }

    // the pile ran out: the same crossfade back to the plain loader
    function finish() {
      clearInterval(timer);
      if (overlay) overlay.classList.add('deck-swap');
      setTimeout(() => {
        root.querySelector('.bs-stack').innerHTML = '';
        root.querySelector('.bs-act').hidden = true;
        root.classList.remove('bs-in');
        root.hidden = true;
        if (overlay) overlay.classList.remove('has-deck');
        const back = () => overlay && overlay.classList.remove('deck-swap');
        requestAnimationFrame(back);
        setTimeout(back, 80);
      }, reduced() ? 0 : 260);
    }

    function hold() { pausedUntil = Date.now() + PAUSE_MS; touchedAt = Date.now(); }

    function wire() {
      root.addEventListener('click', (e) => {
        const b = e.target.closest('.bs-yes, .bs-no');
        if (!b) return;
        hold();
        leave(b.classList.contains('bs-yes') ? 'yes' : 'no');
      });
      // a drag of the top card follows the finger 1:1. It is decided past a quarter of the
      // card's width, or by a quick flick (0.4 px/ms) of any length past 30 px; short of
      // both it springs back. Right is ♥, as everywhere else people swipe.
      // It took two or three tries to fling a card (Ofir, 2026-12-14): the stack let the
      // browser take a vertical pan (touch-action: pan-y), so a swipe that started a little
      // off the horizontal was cancelled half way and sprang back; a third of the width with
      // no flick counted was far; and the deck's own timer could move the card on mid-drag.
      const stack = root.querySelector('.bs-stack');
      let drag = null;
      const at = (e) => ({ x: e.clientX, t: e.timeStamp || performance.now() });
      stack.addEventListener('pointerdown', (e) => {
        const el = e.target.closest('.bs-card.top');
        if (!el || drag) return;
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        // the card's own small angle, read once: every move after this writes one
        // transform and two opacities and nothing else (Ofir, 2026-12-15: the drag felt
        // stuck on an iPhone, "כאילו fps נמוך" — each move used to set four custom
        // properties on the card, and every element in it had its style worked out again)
        const r0 = parseFloat(getComputedStyle(el).getPropertyValue('--r')) || 0;
        drag = {
          el, x: e.clientX, w: el.offsetWidth, id: e.pointerId, dx: 0, last: at(e), prev: at(e), r0, raf: 0,
          yes: el.classList.contains('is-liked') ? null : el.querySelector('.bs-stamp.yes'),
          no: el.querySelector('.bs-stamp.no'),
        };
        dragging = true;
        try { el.setPointerCapture(e.pointerId); } catch { /* an old browser: the stack still gets the moves */ }
        el.classList.add('drag');
        hold();
      });
      stack.addEventListener('pointermove', (e) => {
        if (!drag || e.pointerId !== drag.id) return;
        e.preventDefault();
        const dx = e.clientX - drag.x;
        drag.dx = dx;
        drag.prev = drag.last;
        drag.last = at(e);
        // one write a frame, however many moves the finger sends in it
        if (!drag.raf) drag.raf = requestAnimationFrame(() => paintDrag(drag));
      });
      const paintDrag = (d) => {
        if (!d) return;
        d.raf = 0;
        const reach = d.w / 4;
        d.el.style.transform = `translate3d(${d.dx}px, 0, 0) rotate(${(d.r0 * 0.15 + d.dx / 16).toFixed(2)}deg)`;
        if (d.yes) d.yes.style.opacity = Math.max(0, Math.min(1, d.dx / reach)).toFixed(3);
        if (d.no) d.no.style.opacity = Math.max(0, Math.min(1, -d.dx / reach)).toFixed(3);
      };
      const end = (e) => {
        if (!drag || (e && e.pointerId !== drag.id)) return;
        const { el, dx, w, last, prev, raf, yes, no } = drag;
        if (raf) cancelAnimationFrame(raf);
        drag = null;
        dragging = false;
        hold();
        const dt = Math.max(1, last.t - prev.t);
        const v = (last.x - prev.x) / dt; // px per ms, over the last move
        el.classList.remove('drag');
        if (yes) yes.style.opacity = '';
        if (no) no.style.opacity = '';
        // the card flies off or springs back from where the finger left it: the
        // stylesheet's transition takes it from this last inline transform
        el.style.transform = '';
        const flick = Math.abs(v) >= 0.4 && Math.abs(dx) > 30 && Math.sign(v) === Math.sign(dx);
        if (Math.abs(dx) > w / 4 || flick) leave(dx > 0 ? 'yes' : 'no');
      };
      stack.addEventListener('pointerup', end);
      stack.addEventListener('pointercancel', end);
      stack.addEventListener('lostpointercapture', end);
      root.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        e.preventDefault();
        hold();
        leave(e.key === 'ArrowRight' ? 'yes' : 'no');
      });
    }

    function mount() {
      if (stopped || root || !queue.length) return;
      if (opts.worth && !opts.worth()) { stopped = true; return; }
      root = document.createElement('div');
      root.className = 'bs';
      root.tabIndex = 0;
      root.setAttribute('aria-label', L('מקומות ביעד: ♥ כדי לשלב במסלול, ✕ כדי לדלג', 'Places at your destination: ♥ to add to your route, ✕ to skip'));
      root.setAttribute('data-no-i18n', '');
      root.innerHTML = `<div class="bs-inner">
        <div class="bs-stack"></div>
        <div class="bs-act">
          <button type="button" class="bs-yes" aria-label="${L('בא לי, לשלב במסלול', 'Add to my route')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.3s-7.6-4.6-9.2-9.4C1.6 7.3 3.9 4 7.3 4c2 0 3.6 1.1 4.7 2.7C13.1 5.1 14.7 4 16.7 4c3.4 0 5.7 3.3 4.5 6.9-1.6 4.8-9.2 9.4-9.2 9.4z"/></svg></button>
          <span class="bs-hint" aria-live="polite"></span>
          <button type="button" class="bs-no" aria-label="${L('פחות בשבילי', 'Skip')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
        </div></div>`;
      // one crossfade, not a re-layout on screen: the loader fades out, the screen is
      // rearranged while nothing shows (Tzafi and the estimate leave, the deck takes
      // their room), and the deck rises in with the title and the bar over it
      const swapMs = reduced() ? 0 : 260;
      if (overlay) overlay.classList.add('deck-swap');
      setTimeout(() => {
        if (stopped) { if (overlay) overlay.classList.remove('deck-swap'); return; }
        const title = host.querySelector('.ai-overlay-title');
        (title || host.firstChild).after(root);
        wire();
        paint();
        count();
        if (overlay) overlay.classList.add('has-deck');
        root.getBoundingClientRect(); // the start pose lands before the rise
        // a frame, or a short timer where frames are held back (a tab in the
        // background, a slow phone): the deck never stays laid out and unseen
        let shown = false;
        const rise = () => {
          if (shown || !root) return;
          shown = true;
          root.classList.add('bs-in');
          if (overlay) overlay.classList.remove('deck-swap');
        };
        requestAnimationFrame(rise);
        setTimeout(rise, 80);
        // once in, a card may fly past the edges of the room it rose in
        setTimeout(() => root && root.classList.add('bs-open'), 450);
      }, swapMs);
      timer = setInterval(() => {
        if (document.hidden || dragging || Date.now() < pausedUntil) return;
        leave('pass');
      }, AUTO_MS);
    }

    async function load(again) {
      let r = null;
      try { r = await TRIPMAKER.api(`/api/trips/code/${encodeURIComponent(code)}/swipe`); } catch { r = null; }
      if (stopped || !r) return;
      const fresh = (r.cards || []).filter((c) => c && c.img && !seen.has(c.q));
      // the deck opens on a card whose photo is already decoded
      // the deck opens only once the three prints on top are decoded and their
      // handwriting face is in: a pile that fills in, or a caption that changes its
      // letters, is the "חד וגליצ'י" entrance Ofir saw (2026-12-14)
      if (!root && fresh.length) {
        const first = [];
        const face = document.fonts && document.fonts.load
          ? document.fonts.load("700 24px 'Amatic SC'", 'אב').catch(() => {}) : Promise.resolve();
        for (const c of fresh.slice(0, 8)) { if (await decoded(c.img)) { first.push(c); if (first.length === 3) break; } }
        await face;
        if (stopped) return;
        take(first);
        take(fresh.filter((c) => !first.includes(c)));
        mount();
      } else if (root) {
        take(fresh);
        paint();
      }
      if (r.pending && !again) setTimeout(() => { if (!stopped) load(true); }, 7000);
    }
    load(false);

    // the trip is ready. A traveller who is in the middle of the deck (touched it in the
    // last few seconds) gets a button and leaves when they choose; one who was only
    // watching it go by is taken to the route, as without the deck — a button they never
    // asked for was in the way (Ofir, 2026-12-14: "הכפתור מוצג כשלא צריך").
    // The button lives on <body>, above the overlay, in a layer of its own: inside the
    // overlay, under its backdrop blur, every card that moved (the auto-advance tucks one
    // under the pile at z-index 20) repainted it, and it seemed to come in again.
    const ENGAGED_MS = 12000;
    let button = null;
    function ready() {
      if (!root || root.hidden || !overlay) return Promise.resolve();
      if (!(touchedAt && Date.now() - touchedAt < ENGAGED_MS) && !dragging) return Promise.resolve();
      if (button) return button.wait;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'bs-ready';
      b.setAttribute('data-no-i18n', '');
      // the arrow points the way the page reads: left in Hebrew, right in English. An
      // SVG, not "‹": that sign is mirrored by the text direction and came out backwards
      const arrow = en()
        ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'
        : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
      b.innerHTML = `<b>${L('המסלול מוכן', 'Your route is ready')}</b>${arrow}`;
      // one way in: the press itself (pointerup) as well as click, so a tap that the
      // deck's drag or a fast finger turns into no click still goes through. The button
      // says it is opening at once, and the cards fade, so a slow page load never looks
      // like a dead tap.
      const wait = new Promise((done) => {
        let gone = false;
        const go = (e) => {
          if (e) { e.preventDefault(); e.stopPropagation(); }
          if (gone) return;
          gone = true;
          b.classList.add('busy');
          b.setAttribute('aria-busy', 'true');
          b.querySelector('b').textContent = L('פותחים את המסלול…', 'Opening your route…');
          root?.classList.add('leaving');
          TRIPMAKER.track?.('plan_swipe_go', { code, liked: likes.length });
          done();
        };
        b.addEventListener('pointerup', go);
        b.addEventListener('click', go);
        b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') go(e); });
      });
      button = { el: b, wait };
      document.body.appendChild(b);
      requestAnimationFrame(() => requestAnimationFrame(() => b.classList.add('in')));
      TRIPMAKER.track?.('plan_swipe_ready', { code, liked: likes.length });
      return wait;
    }

    return {
      stop() {
        stopped = true;
        clearInterval(timer);
        if (button) button.el.remove();
      },
      shown: () => !!root,
      ready,
    };
  }

  const km = (a, b) => {
    const r = Math.PI / 180;
    const dLat = (b.lat - a.lat) * r;
    const dLon = (b.lon - a.lon) * r;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2;
    return 12742 * Math.asin(Math.sqrt(h));
  };
  const has = (v) => typeof v === 'number' && isFinite(v);

  // Which day each liked place joins: the one whose stops are nearest it. A place far from
  // every stop (a day trip the route doesn't make) and one the route already has are left
  // out. Pure, so tools/swipe-check.js can hold it to that.
  function plan(likes, items, days) {
    const placed = (items || []).filter((it) => has(it.lat) && has(it.lon) && it.day_number >= 1);
    const out = [];
    const count = {};
    for (const it of items || []) count[it.day_number] = (count[it.day_number] || 0) + 1;
    for (const c of likes || []) {
      if (out.length >= MAX_ADD || !has(c.lat) || !has(c.lon)) continue;
      const title = String(c.t || '').trim();
      const dup = (items || []).some((it) => (title && String(it.title || '').includes(title))
        || (has(it.lat) && has(it.lon) && km(it, c) < NEAR_KM));
      if (dup || out.some((o) => o.title === title)) continue;
      let best = null;
      for (const it of placed) {
        if (days && it.day_number > days) continue;
        const d = km(it, c);
        if (!best || d < best.d || (d === best.d && (count[it.day_number] || 0) < (count[best.day] || 0))) best = { d, day: it.day_number };
      }
      if (!best || best.d > FAR_KM) continue;
      count[best.day] = (count[best.day] || 0) + 1;
      out.push({ day_number: best.day, title, category: c.cat || 'אטרקציה', place_query: c.q, lat: c.lat, lon: c.lon, note: c.line || null });
    }
    return out;
  }

  // On the trip page, once the route is in: the liked places go in quietly, one by one,
  // and a single line says how many joined. Runs once per trip; the likes are cleared.
  async function merge({ code, items, days, addItem, toast }) {
    const likes = readLikes(code);
    if (!likes.length || !items || !items.length) return;
    writeLikes(code, []);
    const adds = plan(likes, items, days);
    let n = 0;
    for (const a of adds) {
      try { await addItem(a); n++; } catch { break; }
    }
    if (n && toast) toast(L(`♥ ${n === 1 ? 'המקום שסימנתם נוסף' : `${n} המקומות שסימנתם נוספו`} למסלול`, `♥ ${n} place${n === 1 ? '' : 's'} you liked added to your route`), 'ok');
    if (n) TRIPMAKER.track?.('plan_swipe_merged', { code, added: n, liked: likes.length });
  }

  const api = { start, merge, plan };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else window.BuildSwipe = api;
})();
