// /days-off — "מחשבון ימי חופש": how many days in a row each holiday gives for N days of leave.
//
// One file for both sides: the server draws the default answer with it (lib/seo-days-off.js),
// so the page is whole before any script, and the browser redraws it when a control changes.
// Everything is computed here from HOLIDAYS; nothing is sent anywhere, and the settings live
// in the page's own address, so a shared link opens the same answer.
//
// tools/days-off-check.js re-derives every holiday date from Intl's Hebrew calendar and
// recounts the answers by hand-written cases. A new year = new rows here, nothing else.
const DaysOff = (() => {
  const YEAR = 2027;
  // off: the days nobody works. eve / mid: worked in some places and not in others (the two
  // switches). `hebrew` is what the check compares with. Independence Day has no eve off:
  // Memorial Day is an ordinary working day.
  const HOLIDAYS = [
    { key: 'pesach', name: 'פסח', off: ['2027-04-22', '2027-04-28'], eve: ['2027-04-21', '2027-04-27'], mid: ['2027-04-23', '2027-04-24', '2027-04-25', '2027-04-26', '2027-04-27'], hebrew: { '2027-04-22': '15 Nisan', '2027-04-28': '21 Nisan' }, page: '/holidays/pesach' },
    { key: 'atzmaut', name: 'יום העצמאות', off: ['2027-05-12'], eve: [], mid: [], hebrew: { '2027-05-12': '5 Iyar' }, page: '/holidays/long-weekends' },
    { key: 'shavuot', name: 'שבועות', off: ['2027-06-11'], eve: ['2027-06-10'], mid: [], hebrew: { '2027-06-11': '6 Sivan' }, page: '/holidays/long-weekends' },
    { key: 'rosh', name: 'ראש השנה', off: ['2027-10-02', '2027-10-03'], eve: ['2027-10-01'], mid: [], hebrew: { '2027-10-02': '1 Tishri', '2027-10-03': '2 Tishri' }, page: '/holidays/tishrei' },
    { key: 'kippur', name: 'יום כיפור', off: ['2027-10-11'], eve: ['2027-10-10'], mid: [], hebrew: { '2027-10-11': '10 Tishri' }, page: '/holidays/tishrei' },
    { key: 'sukkot', name: 'סוכות', off: ['2027-10-16', '2027-10-23'], eve: ['2027-10-15', '2027-10-22'], mid: ['2027-10-17', '2027-10-18', '2027-10-19', '2027-10-20', '2027-10-21', '2027-10-22'], hebrew: { '2027-10-16': '15 Tishri', '2027-10-23': '22 Tishri' }, page: '/holidays/tishrei' },
  ];
  const DEFAULTS = { n: 4, mid: false, eve: false, fri: false };
  const MAX_N = 10;
  const DOW = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];

  const at = (iso) => new Date(`${iso}T12:00:00Z`);
  const add = (iso, k) => { const d = at(iso); d.setUTCDate(d.getUTCDate() + k); return d.toISOString().slice(0, 10); };
  const dow = (iso) => at(iso).getUTCDay();
  const short = (iso) => `${+iso.slice(8)}.${+iso.slice(5, 7)}`;

  // a day of leave is a day that would have been worked
  function freeDays(o) {
    const free = new Set();
    for (const h of HOLIDAYS) {
      h.off.forEach((d) => free.add(d));
      if (o.mid) h.mid.forEach((d) => free.add(d));
      if (o.eve) h.eve.forEach((d) => free.add(d));
    }
    return (iso) => free.has(iso) || dow(iso) === 6 || (dow(iso) === 5 && !o.fri);
  }

  // the longest run that touches the holiday and costs at most n days; for the same length
  // the cheaper one, then the earlier one. It may run on into the next holiday but not back
  // over the one before: that break is the earlier holiday's own card, and Sukkot's answer
  // has to be the week of Sukkot, not the week of Yom Kippur that happens to be a day longer.
  function best(h, o) {
    const isFree = freeDays(o);
    const before = HOLIDAYS[HOLIDAYS.indexOf(h) - 1];
    const floor = before ? before.off[before.off.length - 1] : '';
    let win = null;
    for (const day of h.off) {
      for (let back = 0; back <= 30; back++) {
        const from = add(day, -back);
        if (from <= floor) break;
        let cost = 0;
        for (let k = 0; k <= 60; k++) {
          const to = add(from, k);
          if (!isFree(to)) cost++;
          if (cost > o.n) break;
          if (to < day) continue;
          const days = k + 1;
          if (!win || days > win.days || (days === win.days && (cost < win.cost || (cost === win.cost && from < win.from)))) win = { from, to, days, cost };
        }
      }
    }
    return win;
  }

  function results(opts) {
    const o = { ...DEFAULTS, ...opts };
    const isFree = freeDays(o);
    const out = [];
    for (const h of HOLIDAYS) {
      const w = best(h, o);
      // a run that takes in the whole of a later holiday is named after both
      // (Rosh Hashana and Yom Kippur, at five days)
      const names = HOLIDAYS.filter((x) => x === h || (x.off[0] > h.off[0] && x.off.every((d) => d >= w.from && d <= w.to))).map((x) => x.name);
      const cells = [];
      for (let d = w.from; d <= w.to; d = add(d, 1)) cells.push({ iso: d, take: !isFree(d) });
      out.push({ key: h.key, names, page: h.page, ...w, cells });
    }
    // the best deal: most days off for each day taken, when one holiday stands out
    const rate = (r) => r.days / r.cost;
    const paid = out.filter((r) => r.cost > 0).sort((a, b) => rate(b) - rate(a));
    if (paid.length > 1 && rate(paid[0]) > rate(paid[1])) paid[0].top = true;
    return out;
  }

  const costText = (c) => (c === 0 ? 'בלי אף יום חופש' : c === 1 ? 'יום חופש אחד' : c === 2 ? 'יומיים חופש' : `${c} ימי חופש`);
  const joinNames = (a) => (a.length < 2 ? a[0] : `${a.slice(0, -1).join(', ')} ו${a[a.length - 1]}`);

  function cardHtml(r, target) {
    const t = target ? ` target="${target}" rel="noopener"` : '';
    const range = `${DOW[dow(r.from)]} ${short(r.from)} עד ${DOW[dow(r.to)]} ${short(r.to)}`;
    return `<li class="do-card${r.top ? ' is-top' : ''}">
        <div class="do-card-top">
          <div><h3>${joinNames(r.names)}</h3><span class="do-range">${range}</span></div>
          <div class="do-sum"><b>${r.days} ימים</b><span>${costText(r.cost)}</span></div>
        </div>
        <ol class="do-strip" aria-hidden="true">${r.cells.map((c) => `<li${c.take ? ' class="is-take"' : ''}>${+c.iso.slice(8)}</li>`).join('')}</ol>
        <div class="do-card-end">${r.top ? '<em>הכי משתלם</em>' : '<i></i>'}<a href="/plan?start=${r.from}&amp;days=${r.days}"${t}>לתכנן טיול בתאריכים האלה</a></div>
      </li>`;
  }
  const listHtml = (o, target, after) => results(o).filter((r) => !after || r.to >= after).map((r) => cardHtml(r, target)).join('\n      ');

  const parse = (search) => {
    const p = new URLSearchParams(search);
    const n = parseInt(p.get('n'), 10);
    return { n: n >= 0 && n <= MAX_N ? n : DEFAULTS.n, mid: p.get('mid') === '1', eve: p.get('eve') === '1', fri: p.get('fri') === '1' };
  };
  const query = (o) => {
    const p = new URLSearchParams();
    if (o.n !== DEFAULTS.n) p.set('n', o.n);
    for (const k of ['mid', 'eve', 'fri']) if (o[k]) p.set(k, '1');
    const s = p.toString();
    return s ? `?${s}` : '';
  };

  function boot() {
    const app = document.getElementById('days-off');
    if (!app) return;
    const embed = app.hasAttribute('data-embed');
    const list = app.querySelector('.do-list');
    const num = app.querySelector('.do-n');
    const [less, more] = app.querySelectorAll('.do-step button');
    const o = parse(location.search);
    const today = new Date(Date.now() + 2 * 3600e3).toISOString().slice(0, 10);
    function paint() {
      num.textContent = o.n;
      less.disabled = o.n <= 0;
      more.disabled = o.n >= MAX_N;
      app.querySelectorAll('[data-k]').forEach((b) => b.setAttribute('aria-pressed', o[b.dataset.k] ? 'true' : 'false'));
      list.innerHTML = listHtml(o, embed ? '_blank' : '', today);
    }
    const set = (change) => { Object.assign(o, change); paint(); if (!embed) history.replaceState(null, '', location.pathname + query(o)); };
    less.addEventListener('click', () => set({ n: Math.max(0, o.n - 1) }));
    more.addEventListener('click', () => set({ n: Math.min(MAX_N, o.n + 1) }));
    app.querySelectorAll('[data-k]').forEach((b) => b.addEventListener('click', () => set({ [b.dataset.k]: !o[b.dataset.k] })));
    paint();

    const copy = document.getElementById('do-embed-copy');
    if (copy) {
      copy.addEventListener('click', async () => {
        const code = document.getElementById('do-embed-code');
        try { await navigator.clipboard.writeText(code.textContent); copy.textContent = 'הועתק'; } catch { getSelection().selectAllChildren(code); }
      });
    }
  }

  return { YEAR, HOLIDAYS, DEFAULTS, MAX_N, results, best, listHtml, costText, short, dow, DOW, parse, query, boot };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = DaysOff;
else DaysOff.boot();
