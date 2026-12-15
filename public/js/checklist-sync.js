// The checklist's one rule for answers that arrive out of order (Dec 15 2026, the owner:
// "כשאני מוחק נגיד את השניים שהוא מציע הוא מחזיר אחד מהם רנדומלית כאילו לא סימנתי אותו").
//
// Every call to the server answers with the whole list, and the page used to paint
// whatever answer came last. Two ticks a second apart are two requests in flight: the
// first one's answer is the list as it stood before the second tick, and when the network
// hands it over second, the second item comes back on screen as if it was never ticked.
// A poll or the model's pick answering late did the same to any tick made meanwhile.
//
// So the list is kept here, by three rules:
// - Writes (tick, delete, edit, add) go out one at a time, in the order they were made.
//   The server then never answers one with a list that misses an earlier one.
// - What a write will change shows at once, as an overlay on the last list the server
//   sent; the overlay stays on every list painted until that write's own answer comes
//   back (success: the answer carries it; failure: it falls off, and the screen is the
//   server's list again — no hand-written rollback).
// - Reads (opening, polling, the model's pick, a rebuild) are not queued — a rebuild takes
//   a minute and a tick must not wait for it. A read's answer is painted only if no newer
//   answer was painted since it left; one that is older is dropped and the list is read
//   again, so the model's pick that answered late still lands.
// Pure state, no DOM: trip-checklist.js paints, tools/checklist-sync-check.js tests.
const ChecklistSync = (() => {
  function create({ apply, refetch }) {
    let clock = 0; // moves on every read that leaves and every write that answers
    let shown = 0; // the clock of the newest answer painted
    let last = null; // the server's list as it last answered
    let queue = Promise.resolve();
    let nextOp = 0;
    const overlays = new Map(); // op -> (items) => items, until that write answers
    let refetching = null;

    const view = () => {
      if (!last || !Array.isArray(last.items)) return last;
      let items = last.items;
      for (const f of overlays.values()) items = f(items);
      return { ...last, items };
    };
    const paint = () => { if (last) apply(view()); };

    function again() {
      if (!refetch || refetching) return refetching;
      refetching = read(refetch).finally(() => { refetching = null; });
      return refetching;
    }

    // a read: painted only if nothing newer was painted while it was out
    async function read(request) {
      const started = ++clock;
      const snap = await request();
      if (!snap || !Array.isArray(snap.items)) return snap;
      // an older list than the one on screen: not painted (the caller still gets its
      // answer, for an error or a status), and the list is read once more
      if (started < shown) { again(); return snap; }
      shown = started;
      last = snap;
      paint();
      return snap;
    }

    // a write: queued behind the ones before it; `overlay` shows its effect meanwhile
    function write(request, overlay) {
      const op = ++nextOp;
      if (overlay) { overlays.set(op, overlay); paint(); }
      const run = queue.then(async () => {
        try {
          const snap = await request();
          if (snap && Array.isArray(snap.items)) { shown = ++clock; last = snap; }
          return snap;
        } finally {
          overlays.delete(op);
          paint();
        }
      });
      queue = run.catch(() => {});
      return run;
    }

    // the list as the page should see it right now
    const current = () => view();
    // a list that arrived some other way (prefetched with the page)
    function seed(snap) { if (snap && Array.isArray(snap.items)) { last = snap; shown = ++clock; paint(); } }

    return { read, write, current, seed };
  }

  // the overlays the checklist writes with
  const setDone = (ids, done, by) => (items) => items.map((it) => (ids.includes(it.id)
    ? { ...it, done, ...(it.scope === 'shared' ? { done_by: done ? by.id : null, done_by_name: done ? by.name : null } : {}) }
    : it));
  const without = (id) => (items) => items.filter((it) => it.id !== id);

  return { create, setDone, without };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = ChecklistSync;
