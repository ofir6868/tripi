// Motion: one system for how TripMaker moves under a finger (Dec 15, after "same design,
// same layout, only motion changes"). Every page loads this before its own scripts; the
// timings live here and as CSS tokens in style.css (--ease-*, --dur-*), and nowhere else.
//
// The rules it keeps (docs/ux-rules.md R1, R5):
//   - the finger leads. A press answers on touch-down, a drag follows the finger, and a
//     touch during any of these animations ends it on the spot (settle()) so the finger
//     never waits for the screen to finish a thought.
//   - short: 90ms down, about a third of a second for anything that travels.
//   - nothing moves on first paint, and nothing moves at all under prefers-reduced-motion
//     (every helper here jumps to its end state).
//   - WAAPI, not CSS classes, for anything that may be interrupted: an Animation can be
//     finished or reversed from wherever it is; a class can only start over.
//
// What uses it:
//   press        every button, chip and card (this file, on its own)
//   glidePill    a segmented control's highlight travels to the new choice (.seg here;
//                the day strip in trip-calendar.js)
//   slide        a new day comes in from the side it lives on (RTL: the next day is to
//                the left), and follows the finger while a swipe is under way
//   listFlip     cards keep their place across a repaint: the ones that stay glide to
//                their new slot, a new one grows in, a removed one shrinks out
//   expandFrom   the stop sheet opens out of the card that was tapped and closes back into it
//   sheetDrag    a sheet follows the finger down and goes away past a point, or springs back
//   undoToast    "X נמחקה · ביטול" that slides up, counts down, and can be swiped away
//   from page to page   what a tap on a link does before the next page is here: the page
//                is asked for on touch-down, the link stays pressed, and a way back is a
//                real step back (the page as it was left, scroll and all). The film itself
//                is the browser's, directed by js/page-shell.js and style.css.
const TMMotion = (() => {
  const mq = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: true };
  const reduced = () => mq.matches || typeof Element === 'undefined' || !Element.prototype.animate;
  const canScale = typeof CSS !== 'undefined' && CSS.supports && CSS.supports('scale', '1');

  // the one curve family — mirrored by the --ease-* tokens in style.css
  const EASE = {
    out: 'cubic-bezier(.22, 1, .36, 1)',        // things arriving: fast start, long soft landing
    spring: 'cubic-bezier(.34, 1.45, .64, 1)',  // a release: a small overshoot, like iOS
    in: 'cubic-bezier(.4, 0, 1, 1)',            // things leaving
    move: 'cubic-bezier(.2, .8, .2, 1)',        // a slot-to-slot glide (sorting, pills)
  };
  const DUR = { press: 90, release: 340, fast: 180, base: 260, slow: 360 };

  // ---------- interruptible animations ----------
  // Anything registered here ends at its final frame the moment a finger comes down
  // anywhere: the next gesture starts from a settled screen, never from mid-flight.
  const live = new Set();
  function run(el, frames, opts = {}) {
    if (reduced() || !el || !el.animate) return null;
    const a = el.animate(frames, { duration: DUR.base, easing: EASE.out, ...opts });
    if (opts.interruptible !== false) {
      live.add(a);
      const drop = () => live.delete(a);
      a.addEventListener('finish', drop);
      a.addEventListener('cancel', drop);
    }
    return a;
  }
  function settle(except) {
    live.forEach((a) => { if (a !== except) try { a.finish(); } catch { /* already gone */ } });
  }
  // a promise that resolves when an animation (or nothing) is over
  const done = (a) => (a && a.finished ? a.finished.catch(() => {}) : Promise.resolve());

  // ---------- press ----------
  // Touch-down scales the thing pressed by its size (a card barely, a small button
  // more), release springs it back with a small overshoot. `scale` is its own CSS
  // property, so it stacks on whatever transform a button already wears (a centered
  // pill is translate(-50%)) instead of replacing it.
  const PRESS = [
    'button', '.btn', '[role="button"]', 'a.chip', '.chip[data-v]', '.cds-btn', '.cal-cell',
    '.cal-devt', '.item-card.tappable', '.map-stop', '.trip-card', '.night-card.is-tap',
    '.night-booked.is-tap', '.rec-card', '.ch-card', '.doc-tile', '.mo-row', '.mo-offer', '.mo-docadd', '.tt-head', 'summary',
    '.next-trip', '.ht-tile', '.my-next', '.copyable', '.st-act',
  ].join(',');
  const NO_PRESS = '[data-no-press], .drag-ghost, .leaflet-container, .maplibregl-map, input, textarea, select';
  let pressed = null; // { el, anim, x, y, timer }

  function depthOf(el) {
    const r = el.getBoundingClientRect();
    if (r.width > 240 || r.height > 96) return 0.985; // a card: the surface dips, it doesn't shrink
    if (r.width < 52 && r.height < 52) return 0.9;   // an icon button
    return 0.96;
  }
  function pressDown(el) {
    const to = depthOf(el);
    const anim = el.animate([{ scale: '1' }, { scale: String(to) }], { duration: DUR.press, easing: 'ease-out', fill: 'forwards' });
    return anim;
  }
  function release(p, tapped) {
    if (!p) return;
    clearTimeout(p.timer);
    const { el, anim } = p;
    if (!anim) {
      // a tap quicker than the touch delay still gets its dip, all in one go
      if (tapped && el.isConnected) {
        el.animate([{ scale: '1' }, { scale: String(depthOf(el)), offset: 0.3 }, { scale: '1' }],
          { duration: DUR.release, easing: 'ease-out' });
      }
      return;
    }
    const from = getComputedStyle(el).scale;
    anim.cancel();
    const start = from && from !== 'none' ? from : '1';
    if (start === '1') return;
    el.animate([{ scale: start }, { scale: '1' }], { duration: DUR.release, easing: EASE.spring });
  }
  function onDown(e) {
    // a finger on the glass ends whatever was still moving
    settle();
    if (pressed) { release(pressed); pressed = null; }
    if (reduced() || !canScale || (e.button != null && e.button > 0)) return;
    if (!e.isPrimary) return;
    const el = e.target.closest && e.target.closest(PRESS);
    if (!el || el.closest(NO_PRESS) || el.disabled || el.getAttribute('aria-disabled') === 'true') return;
    if (document.body.classList.contains('dragging')) return;
    const p = { el, anim: null, x: e.clientX, y: e.clientY, timer: 0 };
    // in a list a finger that lands to scroll should not light up the card under it:
    // a touch waits a beat (like iOS's scroll views), a mouse answers at once
    const go = () => { if (pressed === p) p.anim = pressDown(el); };
    if (e.pointerType === 'mouse') go(); else p.timer = setTimeout(go, 60);
    pressed = p;
  }
  function onMove(e) {
    if (!pressed || !e.isPrimary) return;
    if (Math.hypot(e.clientX - pressed.x, e.clientY - pressed.y) > 10) { release(pressed); pressed = null; }
  }
  function onUp(e) { if (pressed) { release(pressed, e.type === 'pointerup'); pressed = null; } }

  // ---------- origin of a tap ----------
  // The card a sheet should open out of: whatever was pressed last, if that was a
  // moment ago (a map pin or a keyboard open has none, and the sheet rises instead).
  let lastTap = { el: null, t: 0 };
  function origin(selector, maxAge = 900) {
    const { el, t } = lastTap;
    if (!el || !el.isConnected || performance.now() - t > maxAge) return null;
    return el.closest(selector);
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('pointerdown', (e) => {
      lastTap = { el: e.target, t: performance.now() };
      onDown(e);
    }, { capture: true, passive: true });
    document.addEventListener('pointermove', onMove, { capture: true, passive: true });
    document.addEventListener('pointerup', onUp, { capture: true, passive: true });
    document.addEventListener('pointercancel', onUp, { capture: true, passive: true });
    // iOS Safari only runs :active (and some pointer timing) once the page listens to touches
    document.addEventListener('touchstart', () => {}, { passive: true });
  }

  // ---------- a highlight that travels ----------
  // A copy of the chosen item's highlight flies from the old choice to the new one,
  // and the real one shows when it lands — the segmented-control feel, without a
  // second permanently-positioned element to keep in sync with the layout.
  function glidePill(box, fromEl, toEl, opts = {}) {
    if (reduced() || !box || !fromEl || !toEl || fromEl === toEl) return null;
    const b = box.getBoundingClientRect();
    const f = fromEl.getBoundingClientRect();
    const t = toEl.getBoundingClientRect();
    if (!f.width || !t.width) return null;
    const cs = getComputedStyle(toEl);
    const pill = document.createElement('i');
    pill.className = 'tm-pill';
    pill.setAttribute('aria-hidden', 'true');
    Object.assign(pill.style, {
      left: `${t.left - b.left + box.scrollLeft}px`, top: `${t.top - b.top + box.scrollTop}px`,
      width: `${t.width}px`, height: `${t.height}px`,
      borderRadius: cs.borderRadius,
      background: opts.background || (cs.backgroundImage !== 'none' ? cs.backgroundImage : cs.backgroundColor),
      boxShadow: cs.boxShadow,
    });
    box.classList.add('tm-gliding');
    toEl.classList.add('tm-glide-to');
    box.appendChild(pill);
    // Choices of (nearly) one width glide by transform alone, which the compositor runs
    // even while the page is busy drawing what the tap asked for; a width keyframe would
    // hold the whole glide on the main thread and it would stall with the page.
    const same = Math.abs(f.width - t.width) <= t.width * 0.15;
    const a = run(pill, same ? [
      { transform: `translate(${f.left - t.left}px, ${f.top - t.top}px)` },
      { transform: 'translate(0, 0)' },
    ] : [
      { transform: `translate(${f.left - t.left}px, ${f.top - t.top}px)`, width: `${f.width}px` },
      { transform: 'translate(0, 0)', width: `${t.width}px` },
    ], { duration: opts.duration || DUR.base + 20, easing: EASE.move });
    const end = () => { pill.remove(); toEl.classList.remove('tm-glide-to'); box.classList.remove('tm-gliding'); };
    if (!a) { end(); return null; }
    a.addEventListener('finish', end);
    a.addEventListener('cancel', end);
    return a;
  }

  // Every .seg on every page: the choice is made by the page's own handler; this only
  // watches where the highlight was before the tap and flies it to where it is after.
  if (typeof document !== 'undefined') {
    document.addEventListener('click', (e) => {
      const btn = e.target.closest && e.target.closest('.seg button, .seg [role="radio"]');
      if (!btn || reduced()) return;
      const seg = btn.closest('.seg');
      if (seg.classList.contains('has-thumb')) return; // it moves its own thumb (trip.js)
      const activeOf = (s) => s.querySelector('.active, [aria-checked="true"], [aria-pressed="true"], .on');
      const from = activeOf(seg);
      if (!from || from === btn) return;
      const fromRect = from.getBoundingClientRect();
      requestAnimationFrame(() => {
        // the handler may have rebuilt the row; find it again by position in the page
        const now = seg.isConnected ? seg : null;
        if (!now) return;
        const to = activeOf(now);
        if (!to || to === from && from.isConnected) return;
        // a stand-in for where the old highlight was (it may have been re-rendered)
        const ghost = from.isConnected ? from : { getBoundingClientRect: () => fromRect };
        glidePill(now, ghost, to);
      });
    }, true);
  }

  // ---------- a day that comes in from its own side ----------
  // dir: +1 = the next day, which in Hebrew lives to the LEFT, so it enters from the
  // left; -1 enters from the right. `from` is where a finger left it (px), if a swipe
  // carried it there.
  function slideIn(els, dir, from) {
    if (reduced() || !dir) return [];
    const start = from != null ? -from * 0.6 : -dir * 44;
    return [...els].filter(Boolean).map((el) => run(el, [
      { transform: `translateX(${start}px)`, opacity: 0.2 },
      { transform: 'translateX(0)', opacity: 1 },
    ], { duration: DUR.slow, easing: EASE.out }));
  }
  function slideOut(els, dir, from = 0) {
    if (reduced() || !dir) return Promise.resolve();
    const w = Math.min(innerWidth, 520);
    const anims = [...els].filter(Boolean).map((el) => run(el, [
      { transform: `translateX(${from}px)`, opacity: 1 },
      { transform: `translateX(${dir * w * 0.45}px)`, opacity: 0 },
    ], { duration: DUR.fast - 40, easing: EASE.in, fill: 'forwards' }));
    return Promise.all(anims.map(done));
  }

  // ---------- cards that keep their place across a repaint ----------
  // snapshot() before the repaint, play() after: the cards are matched by key.
  function snapshot(root, selector, keyOf) {
    const map = new Map();
    if (!root) return map;
    root.querySelectorAll(selector).forEach((el) => {
      const k = keyOf(el);
      if (k == null || k === '') return;
      map.set(String(k), { rect: el.getBoundingClientRect(), node: el });
    });
    return map;
  }
  function play(root, selector, keyOf, before, opts = {}) {
    if (reduced() || !root || !before || !before.size) return;
    const seen = new Set();
    const added = [];
    root.querySelectorAll(selector).forEach((el) => {
      const k = String(keyOf(el));
      const b = before.get(k);
      if (!b) { added.push(el); return; }
      seen.add(k);
      const a = el.getBoundingClientRect();
      const dx = b.rect.left - a.left, dy = b.rect.top - a.top;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
      run(el, [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'translate(0, 0)' }], { duration: DUR.slow, easing: EASE.move });
    });
    // a page that just filled up (first answer from the server, a whole new route) is
    // not a change to show off: only a handful of newcomers next to known cards grow in
    if (added.length && added.length <= (opts.maxNew || 3) && seen.size) {
      added.forEach((el, i) => run(el, [
        { opacity: 0, transform: 'scale(.94)' },
        { opacity: 1, transform: 'scale(1)' },
      ], { duration: DUR.slow, easing: EASE.spring, delay: 60 + i * 40 }));
    }
    // the removed ones leave from where they were: a copy shrinks and fades in place
    const host = opts.ghostHost || document.body;
    const hr = host === document.body ? { left: -scrollX, top: -scrollY } : host.getBoundingClientRect();
    before.forEach((b, k) => {
      if (seen.has(k) || !b.node || added.length > 6) return;
      if (b.rect.bottom < 0 || b.rect.top > innerHeight) return;
      const ghost = b.node.cloneNode(true);
      ghost.classList.add('tm-leaving');
      ghost.removeAttribute('id');
      Object.assign(ghost.style, {
        position: 'absolute', margin: '0', pointerEvents: 'none', zIndex: '5',
        left: `${b.rect.left - hr.left}px`, top: `${b.rect.top - hr.top}px`,
        width: `${b.rect.width}px`, height: `${b.rect.height}px`,
      });
      host.appendChild(ghost);
      const a = run(ghost, [
        { opacity: 1, transform: 'scale(1)' },
        { opacity: 0, transform: 'scale(.9)' },
      ], { duration: DUR.base, easing: EASE.in, fill: 'forwards' });
      if (!a) { ghost.remove(); return; }
      done(a).then(() => ghost.remove());
    });
  }

  // ---------- a sheet out of a card ----------
  // The sheet starts as the card — same place, same size, the card's corners — and
  // opens to its own shape: translate to the card's top, clip to the card's box, then
  // let both go. Text is never scaled, so nothing in it stretches on the way.
  function boxClip(card, sheet) {
    const c = card.getBoundingClientRect();
    const s = sheet.getBoundingClientRect();
    const ty = c.top - s.top;
    const r = getComputedStyle(card).borderTopLeftRadius || '14px';
    const right = Math.max(0, s.right - c.right), left = Math.max(0, c.left - s.left);
    const bottom = Math.max(0, s.height - c.height);
    return { ty, clip: `inset(0px ${right}px ${bottom}px ${left}px round ${r})` };
  }
  function expandFrom(card, sheet, backdrop) {
    if (reduced() || !sheet) return null;
    const visible = card && card.isConnected && (() => {
      const r = card.getBoundingClientRect();
      return r.width > 0 && r.bottom > 0 && r.top < innerHeight;
    })();
    if (backdrop) run(backdrop, [{ opacity: 0 }, { opacity: 1 }], { duration: DUR.base, easing: 'linear' });
    if (!visible) return null; // no card on screen: the sheet's own rise (CSS) does it
    sheet.style.animation = 'none';
    const { ty, clip } = boxClip(card, sheet);
    const end = getComputedStyle(sheet).borderTopLeftRadius || '24px';
    const a = run(sheet, [
      { transform: `translateY(${ty}px)`, clipPath: clip },
      { transform: 'translateY(0)', clipPath: `inset(0px 0px 0px 0px round ${end} ${end} 0px 0px)` },
    ], { duration: DUR.slow + 40, easing: EASE.out });
    // the contents catch up a beat later, so the first frames read as the card, growing
    const kids = [...sheet.children];
    kids.forEach((k) => run(k, [{ opacity: 0 }, { opacity: 0, offset: 0.25 }, { opacity: 1 }], { duration: DUR.slow + 40, easing: 'linear' }));
    return a;
  }
  // back into the card if it is still on screen, down off the screen if not
  function collapse(card, sheet, backdrop) {
    if (reduced() || !sheet) return Promise.resolve();
    const visible = card && card.isConnected && (() => {
      const r = card.getBoundingClientRect();
      return r.width > 0 && r.bottom > 40 && r.top < innerHeight - 40;
    })();
    const from = getComputedStyle(sheet).transform;
    const frames = visible
      ? (() => { const { ty, clip } = boxClip(card, sheet); return [{ transform: from === 'none' ? 'translateY(0)' : from, clipPath: 'inset(0px 0px 0px 0px round 24px 24px 0px 0px)' }, { transform: `translateY(${ty}px)`, clipPath: clip, opacity: 0.6 }]; })()
      : [{ transform: from === 'none' ? 'translateY(0)' : from }, { transform: `translateY(${sheet.getBoundingClientRect().height + 40}px)` }];
    const a = run(sheet, frames, { duration: visible ? DUR.base + 40 : DUR.base, easing: visible ? EASE.move : EASE.in, fill: 'forwards' });
    const b = backdrop ? run(backdrop, [{ opacity: getComputedStyle(backdrop).opacity }, { opacity: 0 }], { duration: DUR.base, easing: 'linear', fill: 'forwards' }) : null;
    return Promise.all([done(a), done(b)]).then(() => {
      [a, b].forEach((x) => x && x.cancel());
    });
  }

  // ---------- a sheet the finger can pull down ----------
  // From its grab bar, or from anywhere on it while it is scrolled to the top: the
  // sheet follows the finger 1:1 down (and resists going up), and on release goes away
  // past a third of its height or on a flick, springs back otherwise. onDismiss()
  // returns false when the page said no (unsaved edits), and then it springs back too.
  function sheetDrag(sheet, { handle, onDismiss } = {}) {
    if (!sheet || sheet.tmDrag) return;
    sheet.tmDrag = true;
    let y0 = 0, x0 = 0, t0 = 0, dy = 0, mode = null, samples = [];
    sheet.addEventListener('touchstart', (e) => {
      if (e.touches.length !== 1) { mode = 'no'; return; }
      const onHandle = handle && e.target.closest(handle);
      const atTop = sheet.scrollTop <= 0;
      const formy = e.target.closest('input, textarea, select, [contenteditable], .stop-gallery, .item-mini-map, .leaflet-container, .maplibregl-map, .seg');
      mode = onHandle || (atTop && !formy) ? null : 'no';
      x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; t0 = performance.now(); dy = 0;
      samples = [{ y: y0, t: t0 }];
    }, { passive: true });
    sheet.addEventListener('touchmove', (e) => {
      if (mode === 'no') return;
      const t = e.touches[0];
      const ddy = t.clientY - y0, ddx = t.clientX - x0;
      if (mode == null) {
        if (Math.abs(ddy) < 8 && Math.abs(ddx) < 8) return;
        // only a pull downward, mostly vertical, from the top of the sheet's scroll
        if (ddy <= 0 || Math.abs(ddx) > Math.abs(ddy) || sheet.scrollTop > 0) { mode = 'no'; return; }
        mode = 'drag';
        settle();
        y0 = t.clientY; // start from here, so the sheet doesn't jump by the dead zone
      }
      if (e.cancelable) e.preventDefault(); // the sheet moves, not the page behind it
      dy = Math.max(0, t.clientY - y0);
      const up = Math.min(0, t.clientY - y0);
      const shown = dy || up * 0.15; // a pull upward barely gives
      sheet.style.transform = `translateY(${shown}px)`;
      samples.push({ y: t.clientY, t: performance.now() });
      if (samples.length > 6) samples.shift();
    }, { passive: false });
    const end = () => {
      if (mode !== 'drag') { mode = null; return; }
      mode = null;
      const a = samples[0], b = samples[samples.length - 1];
      const v = b && a && b.t > a.t ? (b.y - a.y) / (b.t - a.t) : 0; // px per ms
      const h = sheet.getBoundingClientRect().height;
      const from = sheet.style.transform || 'translateY(0)';
      sheet.style.transform = '';
      const go = dy > h / 3 || (v > 0.5 && dy > 24);
      if (go && onDismiss && onDismiss({ from }) !== false) return;
      run(sheet, [{ transform: from }, { transform: 'translateY(0)' }], { duration: DUR.release, easing: EASE.spring });
    };
    sheet.addEventListener('touchend', end, { passive: true });
    sheet.addEventListener('touchcancel', end, { passive: true });
  }
  // the rest of a dismissal that a finger started: from where it let go, down and out
  function dropSheet(sheet, from, backdrop) {
    if (reduced() || !sheet) return Promise.resolve();
    const h = sheet.getBoundingClientRect().height;
    const a = run(sheet, [{ transform: from || 'translateY(0)' }, { transform: `translateY(${h + 40}px)` }], { duration: DUR.fast + 40, easing: EASE.in, fill: 'forwards' });
    const b = backdrop ? run(backdrop, [{ opacity: 1 }, { opacity: 0 }], { duration: DUR.fast + 40, easing: 'linear', fill: 'forwards' }) : null;
    return Promise.all([done(a), done(b)]).then(() => { [a, b].forEach((x) => x && x.cancel()); });
  }

  // ---------- undo ----------
  // One at a time, at the bottom above the dock: the words, a "ביטול" button, and a thin
  // line that runs out with the time. A swipe sideways or down sends it away early (the
  // change stands); a new one replaces it (the earlier change stands too).
  let undoEl = null;
  let undoState = null;
  function undoToast(text, { ms = 5000, onUndo, onExpire, label = 'ביטול' } = {}) {
    if (undoState) finishUndo(false);
    if (!undoEl) {
      undoEl = document.createElement('div');
      undoEl.className = 'tm-undo';
      undoEl.setAttribute('role', 'status');
      undoEl.innerHTML = '<span class="tu-txt"></span><button type="button" class="tu-act"></button><i class="tu-bar" aria-hidden="true"></i>';
      document.body.appendChild(undoEl);
      undoEl.querySelector('.tu-act').addEventListener('click', () => finishUndo(true));
      // a sideways or downward flick sends it away
      let x0 = 0, y0 = 0, dx = 0, dy = 0, on = false;
      undoEl.addEventListener('touchstart', (e) => { if (e.target.closest('.tu-act')) return; on = true; x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; dx = dy = 0; }, { passive: true });
      undoEl.addEventListener('touchmove', (e) => {
        if (!on) return;
        dx = e.touches[0].clientX - x0; dy = Math.max(0, e.touches[0].clientY - y0);
        undoEl.style.transform = `translate(calc(-50% + ${dx}px), ${dy}px)`;
        undoEl.style.opacity = String(Math.max(0.2, 1 - (Math.abs(dx) + dy) / 220));
      }, { passive: true });
      undoEl.addEventListener('touchend', () => {
        if (!on) return;
        on = false;
        const from = undoEl.style.transform;
        undoEl.style.transform = ''; undoEl.style.opacity = '';
        if (Math.abs(dx) > 70 || dy > 40) {
          const out = Math.abs(dx) > dy ? `translate(calc(-50% + ${Math.sign(dx) * innerWidth}px), 0)` : 'translate(-50%, 120%)';
          const a = run(undoEl, [{ transform: from, opacity: 0.5 }, { transform: out, opacity: 0 }], { duration: DUR.fast, easing: EASE.in, fill: 'forwards' });
          finishUndo(false, true);
          done(a).then(() => a && a.cancel());
        } else {
          run(undoEl, [{ transform: from }, { transform: 'translate(-50%, 0)' }], { duration: DUR.release, easing: EASE.spring });
        }
      }, { passive: true });
    }
    undoEl.querySelector('.tu-txt').textContent = text;
    undoEl.querySelector('.tu-act').textContent = label;
    undoEl.classList.add('in');
    const bar = undoEl.querySelector('.tu-bar');
    const barAnim = bar.animate
      ? bar.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], { duration: ms, easing: 'linear', fill: 'forwards' })
      : null;
    if (!reduced()) run(undoEl, [{ transform: 'translate(-50%, 140%)', opacity: 0 }, { transform: 'translate(-50%, 0)', opacity: 1 }], { duration: DUR.slow, easing: EASE.spring, interruptible: false });
    const state = { onUndo, onExpire, barAnim, timer: 0 };
    state.timer = setTimeout(() => { if (undoState === state) finishUndo(false); }, ms);
    undoState = state;
  }
  function finishUndo(undone, swiped) {
    const s = undoState;
    if (!s) return;
    undoState = null;
    clearTimeout(s.timer);
    if (s.barAnim) s.barAnim.cancel();
    if (!swiped && undoEl) {
      const a = run(undoEl, [{ transform: 'translate(-50%, 0)', opacity: 1 }, { transform: 'translate(-50%, 140%)', opacity: 0 }], { duration: DUR.base, easing: EASE.in, fill: 'forwards', interruptible: false });
      const el = undoEl;
      if (a) done(a).then(() => { if (!undoState) el.classList.remove('in'); a.cancel(); });
      else el.classList.remove('in');
    } else if (undoEl) undoEl.classList.remove('in');
    try { (undone ? s.onUndo : s.onExpire)?.(); } catch (e) { console.warn('undo', e); }
  }
  // the page is going away: whatever is still waiting on its undo happens now
  if (typeof window !== 'undefined') {
    const flush = () => { if (undoState) finishUndo(false); };
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
  }

  // ---------- a number that counts to its new value ----------
  function countTo(el, to, { from, format = (n) => String(Math.round(n)), ms = 520 } = {}) {
    if (!el) return;
    const start = from != null ? from : parseFloat(el.dataset.n);
    el.dataset.n = String(to);
    if (reduced() || !Number.isFinite(start) || start === to) { el.textContent = format(to); return; }
    const t0 = performance.now();
    const ease = (x) => 1 - Math.pow(1 - x, 3);
    const step = (t) => {
      if (el.dataset.n !== String(to)) return; // a newer count took over
      const k = Math.min(1, (t - t0) / ms);
      el.textContent = format(start + (to - start) * ease(k));
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  // ---------- from page to page ----------
  // The service worker keeps the four pages of the app (sw.js, "the pages"): one asked for
  // on touch-down, or while this page is idle, is there when the finger lifts.
  const tellWorker = (msg) => { try { navigator.serviceWorker?.controller?.postMessage(msg); } catch { /* no worker: the network, as before */ } };
  const lightNet = () => { const n = navigator.connection; return !!n && (n.saveData || /(^|-)2g$/.test(n.effectiveType || '')); };
  const isHebrew = () => document.documentElement.lang !== 'en';
  // the pages are kept in Hebrew only: the English version asks for each one
  const pageKey = (path) => (path === '/' || path === '/my' || path === '/plan' ? path : /^\/trip\/[\w-]{3,40}$/.test(path) ? '/shell/trip' : '');
  function warmPage(path) {
    const key = isHebrew() && pageKey(path);
    if (key) tellWorker({ tm: 'warm', pages: [key] });
  }
  async function forgetPages() {
    if (!window.caches) return;
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith('tripmaker-pages-')).map((k) => caches.delete(k)));
  }
  // the trips kept on this device (trip.js keepTrip) go with the sign-in they belong to
  const forgetTrips = () => (window.caches ? caches.delete('tripmaker-trips') : Promise.resolve());

  // The page right before this one in the tab's history, when it is ours. Browsers with the
  // Navigation API say so themselves; elsewhere the page this one was opened from is it,
  // as long as this one was opened by a link (a reload keeps both).
  function pageBefore() {
    try {
      if (window.navigation && navigation.entries && navigation.currentEntry) {
        const i = navigation.currentEntry.index;
        const e = i > 0 ? navigation.entries()[i - 1] : null;
        return e && e.url ? new URL(e.url) : null;
      }
      const r = document.referrer ? new URL(document.referrer) : null;
      return r && r.origin === location.origin && history.length > 1 && !(history.state && (history.state.tripmakerPage || history.state.tripmakerSheet)) ? r : null;
    } catch { return null; }
  }

  if (typeof document !== 'undefined' && typeof window !== 'undefined' && window.addEventListener) {
    const linkOf = (e) => {
      const a = e.target && e.target.closest && e.target.closest('a[href]');
      return a && a.origin === location.origin && !a.target && !a.hasAttribute('download') ? a : null;
    };
    document.addEventListener('pointerdown', (e) => { const a = linkOf(e); if (a && a.pathname !== location.pathname) warmPage(a.pathname); }, { capture: true, passive: true });

    let held = null;
    const letGo = () => { if (held) { clearTimeout(held.t); held.el.classList.remove('tm-going'); held = null; } };
    // bubble phase, last: a page's own handler that takes the tap for itself has done so
    window.addEventListener('click', (e) => {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = linkOf(e);
      if (!a || a.pathname === location.pathname) return;
      const shell = window.TMShell;
      shell?.went(a.pathname);
      // what the trip page can draw before the trip is here (page-shell.js trip)
      const m = /^\/trip\/([\w-]+)$/.exec(a.pathname);
      if (m) {
        // the trip itself, asked for by the tap and not by the page the tap opens
        let token = ''; try { token = localStorage.getItem('tripmaker_token') || ''; } catch { /* no storage */ }
        if (token && !a.search) tellWorker({ tm: 'trip', code: m[1], auth: 'Bearer ' + token });
        const img = a.querySelector('img');
        const name = (a.querySelector('.sr-title, .mn-title, .mt-title, .pop-name, .tc-title, h3, b') || {}).textContent;
        try { if (name) sessionStorage.setItem('tm_open', JSON.stringify({ share_code: m[1], title: name.trim(), cover_image: img ? img.currentSrc || img.src : '' })); } catch { /* no storage */ }
      }
      // stays pressed, if the next page takes long enough to notice
      letGo();
      const el = a.closest('.mt-row, .my-next, .next-trip, .ht-tile, .btn, .pop-tile, .search-result') || a;
      held = { el, t: setTimeout(() => el.classList.add('tm-going'), 90) };
      setTimeout(letGo, 8000);
      // up to a page we came from is a step back: it returns as it was left, where it was
      // scrolled to, and the way there stays one step long
      const up = shell && shell.depth(a.pathname) < shell.depth(location.pathname) && !a.search && !a.hash;
      const prev = up ? pageBefore() : null;
      if (prev && prev.pathname === a.pathname && !prev.search) { e.preventDefault(); history.back(); }
    });
    window.addEventListener('pageshow', letGo);
    window.addEventListener('pagehide', () => { if (held) clearTimeout(held.t); });

    // while nobody is waiting for anything: the pages one tap from here, if the worker's
    // copies have aged. Three small files that never touch the database.
    window.addEventListener('load', () => {
      if (!isHebrew()) { forgetPages().catch(() => {}); return; }
      if (lightNet()) return;
      const go = () => {
        const mine = !!(window.TRIPMAKER || (typeof TRIPMAKER !== 'undefined' ? TRIPMAKER : null))?.hasTrips?.();
        tellWorker({ tm: 'warm', files: true, pages: ['/', '/plan', ...(mine ? ['/my', '/shell/trip'] : [])].filter((p) => p !== location.pathname) });
      };
      const soon = () => (window.requestIdleCallback ? requestIdleCallback(go, { timeout: 4000 }) : setTimeout(go, 1800));
      if (navigator.serviceWorker?.controller) soon();
      else navigator.serviceWorker?.addEventListener('controllerchange', soon, { once: true });
    }, { once: true });
  }

  return {
    EASE, DUR, reduced, run, settle, done, origin, warmPage, forgetPages, forgetTrips, pageBefore,
    glidePill, slideIn, slideOut, snapshot, play,
    expandFrom, collapse, sheetDrag, dropSheet, undoToast, countTo,
  };
})();
if (typeof window !== 'undefined') window.TMMotion = TMMotion;
