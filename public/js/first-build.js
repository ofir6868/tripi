// A trip's first build, watched from this page until its days are here or it is known that
// they are not coming. One place, for the build screen (trip-plan.js), for the trip page the
// days land on (trip.js) and for whoever opened the trip while it was being built.
//
// The build runs on the server and does not care who is holding the line. What people met on
// Dec 24-31 2026 was the page's side of it: a request that never arrived left the page asking
// "is it ready?" for five minutes about a build nobody had started, an answer that got stuck
// on the way held a finished route back, a failure said so in the chat with no way to go on.
// So two things run side by side here: the request, and a look at the trip every couple of
// seconds. The trip itself is the truth: its stops are here, or the server says that a build
// is running and how far it got (lib/build-progress.js), or nobody is building it, and then
// it is asked for again.
const FirstBuild = (() => {
  const LIMIT_MS = 6 * 60e3; // the route gives up at five minutes
  const ASKS = 3;            // requests that may be sent before the traveller is asked to
  const FAILS = 2;           // builds that may fail before that
  const runs = {};

  // trip: { share_code, days }; ask: this page may start the build (its maker's page);
  // building: what the server already said about a build under way
  function start(trip, { ask = false, building = null } = {}) {
    const code = trip.share_code;
    if (runs[code] && !runs[code].over) return runs[code];
    const at = `/api/trips/code/${encodeURIComponent(code)}`;
    const ears = new Set();
    let t0 = Date.now() - (building ? building.seconds * 1000 : 0);
    let asks = 0; let fails = 0;
    let sentAt = 0;     // a request is out since then
    let nobody = 0;     // looks in a row that found nobody building
    let timer = 0; let looking = false;
    let settle;
    const run = {
      code, over: false, progress: building, result: null, error: null,
      seconds: () => Math.max(0, Math.round((Date.now() - t0) / 1000)),
      on: (fn) => { ears.add(fn); return () => ears.delete(fn); },
      done: new Promise((ok, no) => { settle = { ok, no }; }),
    };
    run.done.catch(() => { /* whoever waits for it hears it; nobody has to */ });
    runs[code] = run;

    const tell = () => ears.forEach((fn) => { try { fn(run); } catch (e) { console.warn('first build', e); } });
    function end(result, error) {
      if (run.over) return;
      run.over = true; run.result = result || null; run.error = error || null;
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', back);
      window.removeEventListener('online', back);
      window.removeEventListener('pageshow', back);
      if (error) settle.no(error); else settle.ok(result);
      tell();
    }
    const later = (ms) => { clearTimeout(timer); if (!run.over) timer = setTimeout(look, ms); };

    async function send() {
      if (run.over) return;
      asks++; nobody = 0;
      const mine = sentAt = Date.now();
      try {
        const r = await TRIPMAKER.api(`${at}/plan/build`, { method: 'POST', body: JSON.stringify({ fill: false, auto: true }), keepalive: true });
        if ((r.items || []).length) end(r);
      } catch (err) {
        if (run.over) return;
        if (sentAt === mine) sentAt = 0;
        if (err.building || err.status === 409) { later(0); return; }  // being built, or built: the look says which
        if (err.offline || err.relayed || !err.status) return;         // lost on the way: so does it
        if (err.quota || err.aiOff || err.status < 500) { end(null, err); return; }
        if (++fails >= FAILS) end(null, err);
        else setTimeout(send, 1200);
      }
    }

    // an answer that is not here in ten seconds is not coming. `live`: from the server or not
    // at all, never this phone's own copy from before the build (sw.js)
    async function look() {
      if (run.over || looking) return;
      if (navigator.onLine === false) { later(3000); return; } // no signal: 'online' looks at once
      looking = true;
      const stop = new AbortController();
      const cut = setTimeout(() => stop.abort(), 10000);
      let t = null; let gone = null;
      try { t = await TRIPMAKER.api(`${at}?live=1`, { signal: stop.signal }); } catch (err) { if (err && err.status === 404) gone = err; }
      clearTimeout(cut);
      looking = false;
      if (run.over) return;
      if (gone) { end(null, gone); return; }
      if (t && (t.items || []).length) {
        // written. The request's own answer says more (the areas, the timing), and is
        // usually a moment behind: it gets that moment, not more
        if (sentAt && !look.grace) { look.grace = true; later(1200); return; }
        end({ items: t.items, trip: t.trip, state: t.trip.plan_state || null, plan: null });
        return;
      }
      if (t && t.building) {
        nobody = 0;
        t0 = Date.now() - t.building.seconds * 1000;
        run.progress = t.building;
        tell();
      } else if (t) {
        // nobody is building it. A request sent a moment ago may still be on its way there
        if (!(sentAt && Date.now() - sentAt < 6000) && ++nobody >= 2) {
          if (ask && asks < ASKS) { send(); } else { end(null, Object.assign(new Error('הבנייה לא הסתיימה'), { lost: true })); return; }
        }
      }
      if (Date.now() - t0 > LIMIT_MS && t) { end(null, Object.assign(new Error('הבנייה לא הסתיימה'), { lost: true })); return; }
      later(document.hidden ? 8000 : 2200);
    }
    // back from a locked screen, another app, a tunnel: look now, not when a slowed-down
    // timer gets round to it
    function back() { if (!document.hidden && !looking) later(0); }
    document.addEventListener('visibilitychange', back);
    window.addEventListener('online', back);
    window.addEventListener('pageshow', back);

    if (!building && ask) send();
    later(building ? 0 : 2000);
    return run;
  }

  return { start, of: (code) => (runs[code] && !runs[code].over ? runs[code] : null) };
})();
window.FirstBuild = FirstBuild;
