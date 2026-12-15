// The build screen: what stands on the page while צפי builds a trip (trip-plan.js build()),
// and the deck of the destination's places that may rise into it while the wait is long.
//
// Until Dec 15 this was two scripts writing into one overlay: trip-plan.js set the title,
// the step line, the bar and the quips by hand on four timers, and build-swipe.js reached
// into the same overlay to add its pile and toggle the overlay's classes. A line set by
// say() could be overwritten by a quip that was already on its way, and the screen's
// look was whatever the last of them wrote. Now one state draws the whole screen — the
// line under the title, the bar, the quip, where the deck is in its coming and going,
// the pile, the "ready" button — so no two writers can leave it half way.
//
// The drag of the top print is the one thing still written straight to the element: one
// transform and two opacities a frame, never a render (Ofir, Dec 15: "באייפון זה טיפה
// תקוע כאילו fps נמוך"). Everything the drag decides goes back through the state.
import { render, Component, h } from 'preact';
import { useState, useEffect, useLayoutEffect, useRef } from 'preact/hooks';

const QUIPS = [
  'מדפדף במדריכי טיולים…', 'בוחר את המסעדות הכי שוות…', 'מסדר את הימים בסדר הגיוני…',
  'מוסיף נקודות תצפית…', 'מצייר את המסלול על המפה…', 'שוקל בין שוק למוזיאון…', 'עוד רגע קטן — מלטש פרטים…',
];
// A build says nothing while it runs: the bar and the pile of places are the screen.
// An estimate, the step the bar had reached and the quips under it were text nobody
// read beside the pile (Ofir, 2026-12-15: "אין מה לכתוב יותר בזמן הטעינה … זה פשוט
// טקסט לא קשור"). One line comes, and only once the pile ran out with the build still
// going, so a traveller who got to the end knows it is a moment more, not stuck.
const RAN_OUT = 'עברת על כל המקומות — עוד רגע המסלול מוכן';

const AUTO_MS = 4200; // the deck moves on by itself every few seconds
const PAUSE_MS = 9000; // ...but not for a while after the traveller touched it
const ENGAGED_MS = 12000; // touched this recently = in the middle of it: gets a button
const SWAP_MS = 260; // the crossfade between the loader and the deck

const en = () => document.documentElement.lang === 'en';
const L = (he, english) => (en() ? english : he);
const reduced = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
const track = (name, props) => window.TRIPMAKER && TRIPMAKER.track && TRIPMAKER.track(name, props);

// the places marked ♥, kept for the trip page to weave in once the route lands
// (build-swipe.js merge() reads the same key)
const likesKey = (code) => 'tm_swipe_likes_' + code;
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

// every photo lies on the pile at its own small angle, the same each time it comes round
// (a hash of its name), so the pile looks dropped by hand, not stacked by a machine
function pose(q) {
  let hh = 2166136261;
  for (const ch of String(q)) hh = Math.imul(hh ^ ch.charCodeAt(0), 16777619);
  const u = (k) => (((hh >>> (k * 5)) & 31) / 31) * 2 - 1;
  const sgn = (k) => (u(k) < 0 ? -1 : 1);
  const r = sgn(0) * (3.5 + Math.abs(u(5)) * 5);
  return {
    '--r': `${r.toFixed(1)}deg`,
    '--x': `${(sgn(1) * (6 + Math.abs(u(1)) * 12)).toFixed(0)}px`,
    '--y': `${(u(2) * 6).toFixed(0)}px`,
    '--tr': `${(u(3) * 6).toFixed(1)}deg`,
    '--kx': `${(50 + u(4) * 30).toFixed(0)}%`,
  };
}

// a state that can be read right after it is written (timers and pointer handlers act on
// what is true now, not on what the last render saw); every write still renders
function useStore(init) {
  const [s, set] = useState(init);
  const ref = useRef(s);
  const update = useRef((fn) => {
    const next = { ...ref.current, ...fn(ref.current) };
    ref.current = next;
    set(next);
    return next;
  }).current;
  return [s, ref, update];
}

// re-render only when a prop changed: the bar ticks twice a second, the pile need not
class Pure extends Component {
  shouldComponentUpdate(next) {
    for (const k in next) if (next[k] !== this.props[k]) return true;
    for (const k in this.props) if (!(k in next)) return true;
    return false;
  }
  render(p) { return h(p.of, p); }
}

// ---------------------------------------------------------------------------------------
//  the pile
// ---------------------------------------------------------------------------------------

function Card({ c, i, cls }) {
  const name = en() ? String(c.q || '').split(',')[0] : c.t;
  return (
    <div class={`bs-card${cls}`} data-q={c.q} style={{ ...pose(c.q), '--i': i }}>
      <div class="bs-print">
        <div class="bs-photo">
          <img alt="" decoding="async" draggable={false} src={c.img} />
          <i class="bs-grain" aria-hidden="true" />
          <span class="bs-stamp yes" aria-hidden="true" data-no-i18n="">{L('בא לי', 'Yes')}</span>
          <span class="bs-stamp no" aria-hidden="true" data-no-i18n="">{L('פחות', 'Skip')}</span>
        </div>
        <div class="bs-cap" data-no-i18n="">
          <b dir="auto">{name}</b>
          {!en() && c.line ? <span class="bs-hand">{c.line}</span> : null}
          {c.credit ? <small class="bs-credit" dir="ltr">{c.credit}</small> : null}
        </div>
      </div>
      <i class="bs-tape" aria-hidden="true" />
    </div>
  );
}

const HEART = <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.3s-7.6-4.6-9.2-9.4C1.6 7.3 3.9 4 7.3 4c2 0 3.6 1.1 4.7 2.7C13.1 5.1 14.7 4 16.7 4c3.4 0 5.7 3.3 4.5 6.9-1.6 4.8-9.2 9.4-9.2 9.4z" /></svg>;
const CROSS = <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>;

// The deck as it stands: the four prints on top of the queue, the ones on their way out
// (flying off, or tucked back under the pile) until their animation is over, and the line
// that counts what was kept. It draws; Deck's owner decides.
function DeckView({ deck, risen, open, leaving, act }) {
  const stack = useRef(null);
  // the drag, straight on the element (see the top of the file); what it decides is act.leave
  useEffect(() => {
    const el = stack.current;
    let drag = null;
    const at = (e) => ({ x: e.clientX, t: e.timeStamp || performance.now() });
    const paint = (d) => {
      d.raf = 0;
      const reach = d.w / 4;
      d.el.style.transform = `translate3d(${d.dx}px, 0, 0) rotate(${(d.r0 * 0.15 + d.dx / 16).toFixed(2)}deg)`;
      if (d.yes) d.yes.style.opacity = Math.max(0, Math.min(1, d.dx / reach)).toFixed(3);
      if (d.no) d.no.style.opacity = Math.max(0, Math.min(1, -d.dx / reach)).toFixed(3);
    };
    // A drag of the top card follows the finger 1:1. It is decided past a quarter of the
    // card's width, or by a quick flick (0.4 px/ms) of any length past 30 px; short of both
    // it springs back. Right is ♥, as everywhere else people swipe.
    const down = (e) => {
      const card = e.target.closest('.bs-card.top');
      if (!card || drag) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      // the card's own small angle, read once: every move after this writes one
      // transform and two opacities and nothing else
      const r0 = parseFloat(getComputedStyle(card).getPropertyValue('--r')) || 0;
      drag = {
        el: card, x: e.clientX, w: card.offsetWidth, id: e.pointerId, dx: 0, last: at(e), prev: at(e), r0, raf: 0,
        yes: card.classList.contains('is-liked') ? null : card.querySelector('.bs-stamp.yes'),
        no: card.querySelector('.bs-stamp.no'),
      };
      try { card.setPointerCapture(e.pointerId); } catch { /* an old browser: the stack still gets the moves */ }
      // the class goes on by hand too: a render now would be a render in the first frame of the drag
      card.classList.add('drag');
      act.grab(true);
    };
    const move = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      e.preventDefault();
      drag.dx = e.clientX - drag.x;
      drag.prev = drag.last;
      drag.last = at(e);
      // one write a frame, however many moves the finger sends in it
      if (!drag.raf) { const d = drag; d.raf = requestAnimationFrame(() => paint(d)); }
    };
    const end = (e) => {
      if (!drag || (e && e.pointerId !== drag.id)) return;
      const { el: card, dx, w, last, prev, raf, yes, no } = drag;
      if (raf) cancelAnimationFrame(raf);
      drag = null;
      const dt = Math.max(1, last.t - prev.t);
      const v = (last.x - prev.x) / dt; // px per ms, over the last move
      card.classList.remove('drag');
      if (yes) yes.style.opacity = '';
      if (no) no.style.opacity = '';
      // the card flies off or springs back from where the finger left it: the stylesheet's
      // transition takes it from this last inline transform
      card.style.transform = '';
      const flick = Math.abs(v) >= 0.4 && Math.abs(dx) > 30 && Math.sign(v) === Math.sign(dx);
      act.grab(false);
      if (Math.abs(dx) > w / 4 || flick) act.leave(dx > 0 ? 'yes' : 'no');
    };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('lostpointercapture', end);
    return () => {
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', end);
      el.removeEventListener('pointercancel', end);
      el.removeEventListener('lostpointercapture', end);
    };
  }, []);

  const liked = new Set(deck.liked);
  const pile = deck.queue.slice(0, 4);
  // one list, so a print keeps its element as it goes from the top of the pile to on its way out
  const cards = [
    ...deck.gone.map((g) => <Card key={g.id} c={g.c} i={0} cls={`${g.wasLiked ? ' is-liked' : ''} out out-${g.kind}`} />),
    ...pile.map((e, i) => <Card key={e.id} c={e.c} i={i} cls={`${i === 0 ? ' top' : ''}${liked.has(e.c.q) ? ' is-liked' : ''}`} />),
  ];
  const n = deck.liked.length;
  const onKey = (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    act.hold();
    act.leave(e.key === 'ArrowRight' ? 'yes' : 'no');
  };
  const press = (kind) => () => { act.hold(); act.leave(kind); };
  return (
    <div class={`bs${risen ? ' bs-in' : ''}${open ? ' bs-open' : ''}${leaving ? ' leaving' : ''}`} tabIndex={0} data-no-i18n=""
      aria-label={L('מקומות ביעד: ♥ כדי לשלב במסלול, ✕ כדי לדלג', 'Places at your destination: ♥ to add to your route, ✕ to skip')}
      onKeyDown={onKey}>
      <div class="bs-inner">
        <div class="bs-stack" ref={stack}>{cards}</div>
        <div class="bs-act">
          <button type="button" class="bs-yes" aria-label={L('בא לי, לשלב במסלול', 'Add to my route')} onClick={press('yes')}>{HEART}</button>
          <span class="bs-hint" aria-live="polite">
            {n ? L(`${n === 1 ? 'מקום אחד נשמר' : `${n} מקומות נשמרו`} — נשלב במסלול`, `${n} saved for your route`)
              : L('מה מעניין אתכם שם?', 'What catches your eye?')}
          </span>
          <button type="button" class="bs-no" aria-label={L('פחות בשבילי', 'Skip')} onClick={press('no')}>{CROSS}</button>
        </div>
      </div>
    </div>
  );
}

// "המסלול מוכן": one clear way in, on <body> above the overlay, in a layer of its own:
// inside the overlay, under its backdrop blur, every card that moved repainted it
function ReadyButton({ shown, busy, go }) {
  const arrow = en()
    ? <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
    : <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>;
  // one way in: the press itself (pointerup) as well as click, so a tap that the deck's
  // drag or a fast finger turns into no click still goes through
  const tap = (e) => { e.preventDefault(); e.stopPropagation(); go(); };
  return (
    <button type="button" class={`bs-ready${shown ? ' in' : ''}${busy ? ' busy' : ''}`} data-no-i18n="" aria-busy={busy ? 'true' : null}
      onPointerUp={tap} onClick={tap} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') tap(e); }}>
      <b>{busy ? L('פותחים את המסלול…', 'Opening your route…') : L('המסלול מוכן', 'Your route is ready')}</b>{arrow}
    </button>
  );
}

// ---------------------------------------------------------------------------------------
//  the screen
// ---------------------------------------------------------------------------------------

// deck.phase: where the deck is in its coming and going
//   off   — not on the screen (not yet, never, or gone again)
//   in    — the loader is fading out; the screen will be rearranged while nothing shows
//   mount — rearranged (Tzafi and the estimate out, the pile in), still invisible
//   on    — risen: the pile, the title and the bar are back over it
//   out   — the pile ran out: everything fades again, and the loader comes back
function BuildScreen({ o, api }) {
  const est = o.est || 0;
  const started = useRef(Date.now()).current;
  const [s, ref, update] = useStore({
    said: null, // a line that stays: the steps and the quips stop cycling over it
    p: 0, // the bar, 0..1
    finished: false,
    quip: 0,
    swap: false, // the quip line between two quips
    ranOut: false, // the pile ran out while the build is still going
    deck: { phase: 'off', queue: [], gone: [], liked: readLikes(o.code).map((c) => c.q) },
    risen: false,
    open: false,
    ready: 'off', // off | up (the button is coming in) | in | busy
  });
  const alive = useRef(true);
  const timers = useRef(new Set()).current;
  const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); if (alive.current) fn(); }, ms); timers.add(t); return t; };
  const touch = useRef({ at: 0, until: 0, grabbed: false }).current;
  const likes = useRef(readLikes(o.code)).current;
  const seen = useRef(new Set()).current;
  const ids = useRef(0);
  const entry = (c) => ({ id: ++ids.current, c });
  const setDeck = (fn) => update((st) => ({ deck: { ...st.deck, ...fn(st.deck) } }));

  // ---- the bar, and the quips of a loader without one ----
  useEffect(() => {
    if (!est || s.finished) return undefined;
    const tick = setInterval(() => {
      const t = (Date.now() - started) / 1000 / est;
      // straight to 90% at the estimate, then ever slower: it never claims to be done,
      // and it never stands still either
      const p = t <= 1 ? t * 0.9 : 0.9 + 0.08 * (1 - Math.exp(-(t - 1) * 1.5));
      update(() => ({ p }));
    }, 500);
    return () => clearInterval(tick);
  }, [s.finished]);
  // the quips are the loader without a bar (a build with one says nothing while it runs),
  // and a said line stops them — with the next quip's swap cancelled, not left to land on it
  const quipsOn = !est && !s.said;
  useEffect(() => {
    if (!quipsOn) return undefined;
    let t = 0;
    const iv = setInterval(() => {
      update(() => ({ swap: true }));
      t = setTimeout(() => update((st) => ({ quip: (st.quip + 1) % QUIPS.length, swap: false })), 400);
    }, 2400);
    // (a said line clears the swap itself: say())
    return () => { clearInterval(iv); clearTimeout(t); };
  }, [quipsOn]);

  // ---- the deck ----
  const take = (cards) => {
    const out = [];
    for (const c of cards || []) {
      if (!c || !c.img || seen.has(c.q)) continue;
      seen.add(c.q);
      out.push(entry(c));
    }
    return out;
  };
  const hold = () => { touch.until = Date.now() + PAUSE_MS; touch.at = Date.now(); };
  // the pile ran out: the same crossfade back to the plain loader
  const finish = () => {
    setDeck(() => ({ phase: 'out' }));
    update(() => ({ ranOut: true }));
    later(() => {
      setDeck(() => ({ phase: 'back', gone: [] }));
      // a frame, or a short timer where frames are held back
      let back = false;
      const off = () => { if (back) return; back = true; setDeck(() => ({ phase: 'off' })); update(() => ({ risen: false, open: false })); };
      requestAnimationFrame(off);
      later(off, 80);
    }, reduced() ? 0 : SWAP_MS);
  };
  // a card leaves: ♥ to the right, ✕ to the left, or, when the deck moves on by itself,
  // it fades back under the pile and the next one comes forward — counted as neither
  const leave = (kind) => {
    const d = ref.current.deck;
    if (!alive.current || !d.queue.length || (d.phase !== 'on' && d.phase !== 'mount')) return;
    const [top, ...rest] = d.queue;
    const c = top.c;
    const wasLiked = d.liked.includes(c.q);
    let liked = d.liked;
    if (kind === 'yes' && !wasLiked) {
      liked = [...liked, c.q];
      likes.push({ t: c.t, q: c.q, lat: c.lat, lon: c.lon, cat: c.cat, line: c.line });
      writeLikes(o.code, likes);
      track('plan_swipe', { code: o.code, like: true });
    } else if (kind === 'no') {
      track('plan_swipe', { code: o.code, like: false });
    }
    // a card nobody decided on comes back at the end; a decided one is done
    const queue = kind === 'pass' ? [...rest, entry(c)] : rest;
    setDeck((dd) => ({ queue, liked, gone: [...dd.gone, { id: top.id, c, kind, wasLiked }] }));
    // the next one waits decoded too
    if (queue[4]) decoded(queue[4].c.img);
    later(() => setDeck((dd) => ({ gone: dd.gone.filter((g) => g.id !== top.id) })), reduced() ? 0 : kind === 'pass' ? 900 : 620);
    if (!queue.length) finish();
  };
  // one action object for the pile, made once, so the pile is not redrawn for the bar
  const act = useRef(null);
  if (!act.current) act.current = { hold, leave: (k) => act.current.leaveNow(k), grab: (on) => { touch.grabbed = on; hold(); } };
  act.current.leaveNow = leave;

  // opts.worth(): asked once, when the first cards are ready — false keeps the deck off the
  // screen. A stack that shows for two seconds and vanishes reads as a glitch (Ofir,
  // 2026-12-14: "מפחיד אותי שזה יופיע לשניה או שתיים או שלוש ואז ... יתבאסו"), so it shows
  // only while the build still has a while to go, and once up it stays until the tap.
  const asked = useRef(false);
  const mountDeck = (first) => {
    if (asked.current) return;
    asked.current = true;
    if (o.worth && !o.worth(ref.current.finished)) return;
    setDeck(() => ({ phase: 'in', queue: first }));
    later(() => setDeck(() => ({ phase: 'mount' })), reduced() ? 0 : SWAP_MS);
  };
  useEffect(() => {
    if (!o.deck) return undefined;
    const load = async (again) => {
      let r = null;
      try { r = await TRIPMAKER.api(`/api/trips/code/${encodeURIComponent(o.code)}/swipe`); } catch { r = null; }
      if (!alive.current || !r) return;
      const fresh = (r.cards || []).filter((c) => c && c.img && !seen.has(c.q));
      const d = ref.current.deck;
      // the deck opens only once the three prints on top are decoded and their handwriting
      // face is in: a pile that fills in, or a caption that changes its letters, is the
      // "חד וגליצ'י" entrance Ofir saw (2026-12-14)
      if (!asked.current && fresh.length) {
        const first = [];
        const face = document.fonts && document.fonts.load
          ? document.fonts.load("700 24px 'Amatic SC'", 'אב').catch(() => {}) : Promise.resolve();
        for (const c of fresh.slice(0, 8)) { if (await decoded(c.img)) { first.push(c); if (first.length === 3) break; } }
        await face;
        if (!alive.current) return;
        const queue = [...take(first), ...take(fresh.filter((c) => !first.includes(c)))];
        if (queue.length) mountDeck(queue);
      } else if (d.phase !== 'off' || asked.current) {
        const more = take(fresh);
        if (more.length) setDeck((dd) => ({ queue: [...dd.queue, ...more] }));
      }
      if (r.pending && !again) later(() => load(true), 7000);
    };
    load(false);
    return undefined;
  }, []);
  // the deck moves on by itself, unless the page is hidden, a finger is on it, or it was
  // touched a moment ago
  const deckOn = s.deck.phase === 'in' || s.deck.phase === 'mount' || s.deck.phase === 'on';
  useEffect(() => {
    if (!deckOn) return undefined;
    const iv = setInterval(() => {
      if (document.hidden || touch.grabbed || Date.now() < touch.until) return;
      leave('pass');
    }, AUTO_MS);
    return () => clearInterval(iv);
  }, [deckOn]);
  // laid out unseen, then risen: the start pose lands before the rise, and a frame or a
  // short timer (a tab in the background, a slow phone) — the deck never stays unseen
  const content = useRef(null);
  useLayoutEffect(() => {
    if (s.deck.phase !== 'mount') return;
    content.current?.querySelector('.bs')?.getBoundingClientRect();
    let done = false;
    const rise = () => {
      if (done) return;
      done = true;
      setDeck(() => ({ phase: 'on' }));
      update(() => ({ risen: true }));
      // once in, a card may fly past the edges of the room it rose in
      later(() => update(() => ({ open: true })), 450);
    };
    requestAnimationFrame(() => { if (alive.current) rise(); });
    later(rise, 80);
  }, [s.deck.phase]);

  // ---- the ready button (see ReadyButton) ----
  const holder = useRef(null);
  const waiting = useRef(null);
  useEffect(() => {
    if (s.ready === 'off') return;
    if (!holder.current) {
      holder.current = document.createElement('div');
      holder.current.style.display = 'contents';
      document.body.appendChild(holder.current);
    }
    render(<ReadyButton shown={s.ready === 'in' || s.ready === 'busy'} busy={s.ready === 'busy'} go={() => waiting.current && waiting.current.go()} />, holder.current);
    if (s.ready === 'up') requestAnimationFrame(() => requestAnimationFrame(() => { if (alive.current) update(() => ({ ready: 'in' })); }));
  }, [s.ready]);

  // ---- what trip-plan.js holds: the controller ----
  api.say = (text) => update(() => ({ said: text, swap: false }));
  api.done = () => update(() => ({ finished: true, p: est ? 1 : 0 }));
  api.deckShown = () => ref.current.deck.phase === 'on' || ref.current.deck.phase === 'mount';
  api.seconds = () => Math.round((Date.now() - started) / 1000);
  // the trip is ready. A traveller in the middle of the deck (touched it in the last few
  // seconds) gets a button and leaves when they choose; one who was only watching it go
  // by is taken to the route — a button they never asked for was in the way (Ofir,
  // 2026-12-14: "הכפתור מוצג כשלא צריך").
  api.ready = () => {
    if (!api.deckShown()) return Promise.resolve();
    if (!(touch.at && Date.now() - touch.at < ENGAGED_MS) && !touch.grabbed) return Promise.resolve();
    if (waiting.current) return waiting.current.wait;
    let go;
    const wait = new Promise((done) => {
      let gone = false;
      go = () => {
        if (gone) return;
        gone = true;
        update(() => ({ ready: 'busy' }));
        track('plan_swipe_go', { code: o.code, liked: likes.length });
        done();
      };
    });
    waiting.current = { wait, go };
    update(() => ({ ready: 'up' }));
    track('plan_swipe_ready', { code: o.code, liked: likes.length });
    return wait;
  };
  api.stop = () => {
    alive.current = false;
    timers.forEach(clearTimeout);
    timers.clear();
    if (holder.current) { render(null, holder.current); holder.current.remove(); holder.current = null; }
  };

  // ---- the picture ----
  const { phase } = s.deck;
  const hasDeck = phase === 'mount' || phase === 'on' || phase === 'out';
  const swapping = phase === 'in' || phase === 'mount' || phase === 'out' || phase === 'back';
  // with a bar: nothing under the title but what was said, or the pile running out
  // before the build did; without one (no deck either) the quips are the whole loader
  const sub = s.said != null ? s.said : est ? (s.ranOut && !s.finished ? RAN_OUT : '') : QUIPS[s.quip];
  return (
    <div class={`ai-overlay open${o.booted ? ' solid boot-in' : ''}${hasDeck ? ' has-deck' : ''}${swapping ? ' deck-swap' : ''}`} aria-live="polite">
      <div class="ai-glow g1" /><div class="ai-glow g2" />
      <div class="ai-overlay-content" ref={content}>
        <img class="tzafi ai-tzafi" src={`/img/tzafi/${est ? 'map-7d7a6145' : 'think-2f4f147c'}.webp`} alt="" width="150" height="150" decoding="async" />
        <h2 class="ai-overlay-title">צפי בונה {o.label}</h2>
        {/* the pile is a child of the content itself: the crossfade (.deck-swap) fades each child */}
        {hasDeck ? <Pure of={DeckView} deck={s.deck} risen={s.risen} open={s.open} leaving={s.ready === 'busy'} act={act.current} /> : null}
        <div class={`ai-overlay-sub${(!est && s.swap && s.said == null) || !sub ? ' swap' : ''}`}>{sub}</div>
        {est ? (
          <>
            <div class="ai-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow={String(Math.round(s.p * 100))} aria-label="התקדמות הבנייה">
              <span style={{ width: `${(s.p * 100).toFixed(1)}%` }} />
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}

// o: { label, est (seconds, 0 = no bar and no deck), long (days, a trip built in parts),
// code, deck (show the places while it builds), worth(finished) (is there time for the
// deck?), booted (under the screen the page opened with) }. Returns the controller
// trip-plan.js drives: say, done, ready, deckShown, seconds, remove.
export function buildScreen(o) {
  const host = document.createElement('div');
  host.style.display = 'contents';
  document.body.appendChild(host);
  const api = {};
  render(<BuildScreen o={o} api={api} />, host);
  return {
    say: (t) => api.say(t),
    done: () => api.done(),
    ready: () => api.ready(),
    deckShown: () => api.deckShown(),
    seconds: () => api.seconds(),
    remove: () => { api.stop(); render(null, host); host.remove(); },
  };
}
