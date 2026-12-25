// The phone-only "build this trip" bar on the server-rendered guides (lib/seo.js).
// Hidden at the top of the page, where the reader has not decided anything yet, and
// whenever one of the page's own buttons or the footer is on screen — two
// buttons saying the same thing in one view is noise, not emphasis.
(() => {
  // links into the planner that name their own event (data-ev): the month pages' "straight
  // to a route" chips. The click leaves the page, so it is sent at once.
  document.addEventListener('click', (e) => {
    const a = e.target.closest?.('a[data-ev]');
    if (!a) return;
    (typeof TRIPMAKER !== 'undefined' ? TRIPMAKER : null)?.trackNow?.(a.dataset.ev, { path: location.pathname, dest: a.dataset.dest || null });
  });
  // "לפתוח את המסלול כטיול שלי": the guide's ready route becomes a trip of theirs, and the
  // page they land on is the trip itself (routes/guide-trips.js). A second press brings the
  // same trip back. Without the script, or when no trip came, the link goes on to the planner.
  let opening = false;
  const mark = (a, on) => {
    opening = on;
    a.classList.toggle('is-busy', on);
    if (on) a.setAttribute('aria-busy', 'true'); else a.removeAttribute('aria-busy');
  };
  document.addEventListener('click', (e) => {
    const a = e.target.closest?.('a[data-guide-trip]');
    if (!a || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || typeof TRIPMAKER === 'undefined') return;
    e.preventDefault();
    if (opening) return;
    mark(a, true);
    const guide = a.dataset.guideTrip;
    TRIPMAKER.ensureIdentity()
      .then(() => TRIPMAKER.api(`/api/guides/${guide}/trip`, { method: 'POST' }))
      .then((t) => {
        TRIPMAKER.trackNow('guide_trip_opened', { guide, code: t.share_code, days: t.days, stops: t.stops || null, existing: t.existing, path: location.pathname });
        if (!t.existing) TRIPMAKER.trackNow('trip_created', { path: 'guide', guide, days: t.days, share_code: t.share_code });
        try { sessionStorage.setItem('tm_land_route', t.share_code); } catch { /* lands at the top */ }
        location.href = `/trip/${t.share_code}`;
      })
      .catch(() => { location.href = a.href; });
    // back from the trip: the page may be the one that was left, button and all
    window.addEventListener('pageshow', (ev) => { if (ev.persisted) mark(a, false); }, { once: true });
  });
  const bar = document.getElementById('seo-sticky');
  if (!bar || !('IntersectionObserver' in window)) return;
  const link = bar.querySelector('a');
  const inView = new Set();
  let scrolled = false;

  function paint() {
    const on = scrolled && !inView.size;
    bar.classList.toggle('show', on);
    bar.setAttribute('aria-hidden', on ? 'false' : 'true');
    link.tabIndex = on ? 0 : -1;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) inView.add(e.target); else inView.delete(e.target); });
    paint();
  });
  document.querySelectorAll('.seo-cta, .guide-quick, .site-footer').forEach((el) => io.observe(el));
  const onScroll = () => {
    const now = window.scrollY > 320;
    if (now !== scrolled) { scrolled = now; paint(); }
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // the click leaves the page, so it can't wait for a batch
  link.addEventListener('click', () => {
    (typeof TRIPMAKER !== 'undefined' ? TRIPMAKER : null)?.trackNow?.('seo_sticky_cta', {
      path: location.pathname,
      depth: Math.round((window.scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)) * 100),
    });
  });
})();
