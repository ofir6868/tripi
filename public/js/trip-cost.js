// What a trip costs a person on the ground, roughly, before anything is booked: a
// night's bed (shared by two), three meals, local transport and an entry or two —
// flights from Israel not included. Three styles, the same ones the trip already asks
// about (חסכוני / באמצע / מפנק), each shown with its shekels so the question answers
// itself: "is 'באמצע' ₪9,000 or ₪20,000?" is what people mean when they pick a budget.
//
// One mid-range figure per country, in US dollars per person per day, from the usual
// public travel-cost tables rounded to the nearest 5. The other two styles scale it.
// A country with no figure gets no estimate at all, never a guess from a neighbour.
(function (root) {
  const MID_USD = {
    jp: 150, kr: 120, cn: 90, tw: 95, hk: 160, th: 60, vn: 45, la: 40, kh: 45, id: 60, my: 60,
    ph: 55, sg: 170, in: 40, np: 35, lk: 50, mv: 250, ae: 200, tr: 80, ge: 55, am: 55, az: 60,
    uz: 50, eg: 60, jo: 110, ma: 70, ke: 120, tz: 130, za: 90, mu: 140, sc: 220,
    it: 150, fr: 170, es: 130, pt: 110, gr: 120, cy: 120, gb: 190, ie: 170, nl: 170, be: 150,
    de: 150, at: 150, ch: 250, cz: 100, hu: 100, pl: 90, hr: 120, si: 110, sk: 90, ro: 80,
    bg: 70, rs: 70, me: 90, al: 65, mk: 60, ba: 65, mt: 120, is: 250, no: 220, se: 180,
    dk: 200, fi: 170, ee: 100, lv: 90, lt: 90, lu: 180,
    us: 220, ca: 180, mx: 80, cu: 80, cr: 110, pa: 90, gt: 60, co: 60, pe: 55, bo: 40,
    ec: 55, ar: 70, cl: 90, br: 75, uy: 100, au: 180, nz: 170,
  };
  const STYLE = { 'חסכוני': 0.55, 'באמצע': 1, 'מפנק': 2.1 };
  const ILS_PER_USD = 3.6;

  // a round number reads as the estimate it is: hundreds below ₪10k, then five hundreds
  const round = (n) => (n < 10000 ? Math.round(n / 100) * 100 : Math.round(n / 500) * 500);

  // ccs: the trip's countries (any order, repeats fine); days: the trip's length.
  // Returns { 'חסכוני': ₪, 'באמצע': ₪, 'מפנק': ₪ } per person, or null when a country
  // on the trip has no figure (half a number is worse than none).
  function estimate(ccs, days) {
    const list = [...new Set((ccs || []).map((c) => String(c || '').toLowerCase()).filter(Boolean))];
    const n = Math.round(+days || 0);
    if (!list.length || n < 1 || list.some((c) => !MID_USD[c])) return null;
    const perDay = list.reduce((s, c) => s + MID_USD[c], 0) / list.length;
    const out = {};
    Object.keys(STYLE).forEach((k) => { out[k] = round(perDay * STYLE[k] * n * ILS_PER_USD); });
    return out;
  }
  const shekels = (n) => '₪' + Number(n).toLocaleString('en-US');

  const api = { estimate, shekels, STYLES: Object.keys(STYLE) };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.TRIPCOST = api;
})(typeof window !== 'undefined' ? window : globalThis);
