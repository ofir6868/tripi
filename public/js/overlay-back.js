// The phone's "back" closes what is open. The tabs and the sheets of trip-pages.js hold a
// history entry of their own; the older windows (.modal-backdrop: a stop, a flight, the
// dates, who is in the trip) held none, so back — the button, or a swipe from the edge of an
// iPhone — with one of them open left the trip altogether (found Dec 22 2026 by
// tools/qa/promises, "phone-back").
//
// Seen from outside, so no window has to know: one opens → an entry is pushed; back → its own
// ✕ is pressed. When it is closed any other way the entry stays, marked spent, because
// history.back() answers later and would take with it whatever the window opened next. A
// spent entry is used again by the next window, and stepped over when back lands past it.
(() => {
  const OPEN = '.modal-backdrop.open';
  let cur = history.state;
  // every entry is the page's own state with our mark on it, so the tabs under it read as they were
  for (const how of ['pushState', 'replaceState']) {
    const real = history[how];
    history[how] = function (state, ...rest) { const r = real.call(this, state, ...rest); cur = history.state; return r; };
  }
  const mark = (v) => ({ ...(history.state || {}), tmOverlay: v });
  let shown = null;

  function sync() {
    const el = document.querySelector(OPEN);
    if (!!el === !!shown) { shown = el; return; }
    shown = el;
    if (el) history[cur && cur.tmOverlay ? 'replaceState' : 'pushState'](mark('open'), '', location.href);
    else if (cur && cur.tmOverlay === 'open') history.replaceState(mark('spent'), '', location.href);
  }

  window.addEventListener('popstate', () => {
    const left = cur;
    cur = history.state;
    if (!left || !left.tmOverlay || (cur && cur.tmOverlay)) return;
    if (left.tmOverlay === 'spent') { history.back(); return; }
    const el = shown;
    if (!el || !el.classList.contains('open')) return;
    // its ✕ was pressed and it is still on its way out: this back is for what is under it
    if (el.tmClosing) { shown = null; history.back(); return; }
    shown = null;
    el.querySelector('.modal-close')?.click();
    // it asked about unsaved changes and was told to stay: it holds an entry again
    setTimeout(() => { if (el.classList.contains('open') && !el.tmClosing) sync(); }, 60);
  });

  new MutationObserver(sync).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
})();
