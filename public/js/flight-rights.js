// What a delayed or cancelled flight is worth, shown on the flight itself.
//
// A decoration pass over itinerary cards, like trip-travel.js: once the list is drawn,
// each flight the flights card wrote (trips.plan_state.flights) gets a closed "⚖️" line
// under it. It opens to what the law gives on THAT flight — Israel's Aviation Services Law
// on a flight to or from Israel, EU261 on a departure from Europe, UK261 from Britain —
// with the amount for its distance, and the free way to claim (straight from the airline).
//
// It stays out of the way on purpose:
//   - only flights the card wrote, where both airports are known — a stop somebody typed
//     by hand has no airports to judge by;
//   - only once the flight's day has come (a dated trip, today or later than that day) —
//     before that a delay hasn't happened and the line would be noise;
//   - only where a law applies — a flight Bangkok → Hanoi gets nothing.
// AirHelp is named only where it can actually claim (EU and UK law), and after the free
// route, as one option among two. Amounts are from kolzchut / the EU regulation, Jan 2026
// values for the Israeli ones (they move with the index once a year).
(function (root) {
  const EU = new Set(['at', 'be', 'bg', 'hr', 'cy', 'cz', 'dk', 'ee', 'fi', 'fr', 'de', 'gr', 'hu',
    'ie', 'it', 'lv', 'lt', 'lu', 'mt', 'nl', 'pl', 'pt', 'ro', 'sk', 'si', 'es', 'se',
    // EEA and Switzerland apply EU261 too
    'is', 'no', 'li', 'ch']);
  const AIRHELP = 'https://www.airhelp.com/en-int/';

  const AP = () => root.AIRPORTS || (typeof require === 'function' ? require('./airports.js') : null);
  const AFF = () => root.Affiliate || (typeof require === 'function' ? require('./affiliate.js') : null);

  const ilAmount = (km) => (km <= 2000 ? 1530 : km <= 4500 ? 2450 : 3670);
  const euAmount = (km, inside) => (km <= 1500 ? 250 : (inside || km <= 3500) ? 400 : 600);
  const ukAmount = (km, inside) => (km <= 1500 ? 220 : (inside || km <= 3500) ? 350 : 520);
  const money = (n, sign) => `${sign}${n.toLocaleString('en-US')}`;

  // the laws on one flight, from its two airports; null when none applies or an airport
  // isn't known
  function rightsFor(fromCode, toCode) {
    const A = AP();
    const a = A && A.byCode(fromCode);
    const b = A && A.byCode(toCode);
    if (!a || !b || a.code === b.code) return null;
    const km = Math.round(A.distanceKm(a.lat, a.lon, b.lat, b.lon));
    const il = a.cc === 'il' || b.cc === 'il';
    const eu = EU.has(a.cc) ? 'always' : EU.has(b.cc) ? 'eu-airline' : null;
    const uk = a.cc === 'gb' ? 'always' : b.cc === 'gb' ? 'uk-airline' : null;
    if (!il && !eu && !uk) return null;
    return {
      km,
      il: il ? ilAmount(km) : null,
      eu: eu ? { amount: euAmount(km, EU.has(a.cc) && EU.has(b.cc)), when: eu } : null,
      uk: uk ? { amount: ukAmount(km, a.cc === 'gb' && b.cc === 'gb'), when: uk } : null,
    };
  }

  // the flight's segments in the order the card wrote its stops (lib/flights.js
  // flightItems walks legs → segmentsOf), so plan_state.flights.items[i] is segment i
  function segments(flights) {
    const out = [];
    for (const leg of (flights && flights.legs) || []) {
      const pts = [leg.from, ...(leg.stops || []), leg.to];
      for (let i = 0; i < pts.length - 1; i++) out.push({ from: pts[i] || {}, to: pts[i + 1] || {} });
    }
    return out;
  }

  // has the flight's day come? "today" in the traveller's own clock, the trip's start date
  // as written (YYYY-MM-DD) plus the day's number
  function dayHasCome(startDate, dayNumber, now = new Date()) {
    const m = String(startDate || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m || !dayNumber) return false;
    const flightDay = new Date(+m[1], +m[2] - 1, +m[3] + (dayNumber - 1));
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return today >= flightDay;
  }

  function htmlEn(r, url) {
    const lines = [];
    if (r.il) lines.push(`<p><b>Israeli law:</b> a delay of 2+ hours entitles you to food and drink, 5+ hours also to a refund if you give up the flight. A delay of 8+ hours, or a cancellation with less than 14 days' notice, is worth about ${money(r.il, '₪')} per passenger on this flight.</p>`);
    if (r.eu) lines.push(`<p><b>EU law${r.eu.when === 'always' ? '' : ' (if the airline is European)'}:</b> landing 3+ hours late, or a cancellation with less than 14 days' notice, is worth ${money(r.eu.amount, '€')} per passenger.</p>`);
    if (r.uk) lines.push(`<p><b>UK law${r.uk.when === 'always' ? '' : ' (if the airline is British or European)'}:</b> landing 3+ hours late, or a cancellation with less than 14 days' notice, is worth ${money(r.uk.amount, '£')} per passenger.</p>`);
    if ([r.il, r.eu, r.uk].filter(Boolean).length > 1) lines.push('<p>You claim under one of these laws, not more.</p>');
    lines.push('<p>Nothing is due when the cause is out of the ordinary, such as extreme weather, a security situation or an airport strike.</p>');
    lines.push(`<p>Claim for free directly from the airline, on the form on its site.${url ? ` If you'd rather not deal with it, <a href="${url}" target="_blank" rel="sponsored noopener">AirHelp</a> can claim for you and only takes a fee if you get paid.` : ''}</p>`);
    lines.push('<p>Keep your boarding pass and your receipts for food and hotel.</p>');
    return `<details class="flight-rights" data-no-i18n><summary>⚖️ Flight delayed or cancelled? What you're owed</summary>${lines.join('')}</details>`;
  }

  function html(r, lang) {
    if (lang === 'en') {
      const A = AFF();
      const url = (r.eu || r.uk) ? (A ? A.wrap(AIRHELP) : AIRHELP).replace(/&/g, '&amp;') : '';
      return htmlEn(r, url);
    }
    const lines = [];
    if (r.il) {
      lines.push(`<p><b>לפי החוק בישראל:</b> עיכוב של 2 שעות ומעלה מזכה באוכל ושתייה, ושל 5 שעות ומעלה גם בהחזר הכרטיס אם מוותרים על הטיסה. עיכוב של 8 שעות ומעלה, או ביטול בהתראה של פחות מ-14 יום, מזכה בפיצוי של כ-${money(r.il, '₪')} לנוסע בטיסה הזו.</p>`);
    }
    if (r.eu) {
      const who = r.eu.when === 'always' ? '' : ' (אם הטיסה בחברה אירופית)';
      lines.push(`<p><b>לפי החוק האירופי${who}:</b> נחיתה באיחור של 3 שעות ומעלה, או ביטול בהתראה של פחות מ-14 יום, מזכים ב-${money(r.eu.amount, '€')} לנוסע.</p>`);
    }
    if (r.uk) {
      const who = r.uk.when === 'always' ? '' : ' (אם הטיסה בחברה בריטית או אירופית)';
      lines.push(`<p><b>לפי החוק הבריטי${who}:</b> נחיתה באיחור של 3 שעות ומעלה, או ביטול בהתראה של פחות מ-14 יום, מזכים ב-${money(r.uk.amount, '£')} לנוסע.</p>`);
    }
    const laws = [r.il, r.eu, r.uk].filter(Boolean).length;
    if (laws > 1) lines.push(`<p>תובעים לפי אחד החוקים, ${laws === 2 ? 'לא לפי שניהם' : 'לא לפי כולם'}.</p>`);
    lines.push('<p>לא מגיע פיצוי כשהסיבה חריגה, כמו מזג אוויר קיצוני, מצב ביטחוני או שביתה בשדה.</p>');
    let claim = 'תובעים בחינם ישירות מחברת התעופה, בטופס באתר שלה.';
    if (r.eu || r.uk) {
      const A = AFF();
      const url = (A ? A.wrap(AIRHELP) : AIRHELP).replace(/&/g, '&amp;');
      claim += ` מי שלא רוצה להתעסק עם זה יכול להעביר את התביעה ל-<a href="${url}" target="_blank" rel="sponsored noopener">AirHelp</a>, שלוקחים עמלה רק אם יש פיצוי.`;
    }
    lines.push(`<p>${claim}</p>`);
    lines.push('<p>כדאי לשמור את כרטיס העלייה למטוס ואת הקבלות על אוכל ומלון.</p>');
    return `<details class="flight-rights" data-no-i18n><summary>⚖️ טיסה שהתעכבה או בוטלה? מה מגיע לכם</summary>${lines.join('')}</details>`;
  }

  // ctx: { trip, items } — trip carries plan_state (editors only) and start_date
  function apply(container, ctx) {
    try {
      const trip = ctx && ctx.trip;
      const flights = trip && trip.plan_state && trip.plan_state.flights;
      if (!flights || !Array.isArray(flights.items) || !flights.items.length || !trip.start_date) return;
      const segs = segments(flights);
      const byId = new Map((ctx.items || []).map((it) => [it.id, it]));
      flights.items.forEach((id, i) => {
        const it = byId.get(id);
        const seg = segs[i];
        if (!it || !seg || it.category !== 'נסיעה') return;
        if (!dayHasCome(trip.start_date, it.day_number)) return;
        const r = rightsFor(seg.from.code, seg.to.code);
        if (!r) return;
        container.querySelectorAll(`.stop-card[data-item-id="${id}"] .sc-body`).forEach((body) => {
          if (body.querySelector('.flight-rights')) return;
          body.insertAdjacentHTML('beforeend', html(r, root.TM_LANG || (root.document && root.document.documentElement.lang === 'en' ? 'en' : 'he')));
        });
      });
    } catch (e) { /* a decoration: a failure leaves the card as it was */ }
  }

  const api = { rightsFor, segments, dayHasCome, html, apply };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.FlightRights = api;
})(typeof self !== 'undefined' ? self : this);
