// "מה כדאי לסדר מראש" — the short box of bookings on each destination page.
//
// Three or four things a traveller to this place sorts out before the flight anyway:
// an eSIM, tickets for the attractions that sell out, a ride from the airport, and,
// where a local rental company network covers the country, a car. Each one opens the
// brand's own page for this destination, through our affiliate links
// (public/js/affiliate.js); the box says so in one line and links to /about, where the
// disclosure is written out. Israel's own destinations get no box: none of it applies.
//
// What the box never does: name a price, a discount or a "best" — those move, and a
// page that ages badly is worse than a plain link.
const { wrap, AIRALO_SLUGS } = require('../public/js/affiliate.js');
const EN_DATA = require('./seo-en-data.js');

// Localrent works with local rental companies in a short list of countries; elsewhere
// its search comes back empty, so it is shown only where it is known to cover.
const LOCALRENT_CC = new Set(['ge', 'am', 'me', 'cy', 'gr', 'tr', 'th', 'ae', 'al', 'id', 'lk']);

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[c]));

function items(d, lang) {
  const he = lang !== 'en';
  const en = EN_DATA[d.slug] || {};
  const place = he ? d.dest : (en.name || d.dest);
  const out = [];
  const slug = AIRALO_SLUGS[d.cc];
  out.push({
    key: 'esim',
    title: he ? 'eSIM לחו״ל' : 'An eSIM',
    note: he ? 'מתקינים בבית ויש אינטרנט מהנחיתה, בלי לחפש סים בשדה' : 'Install it at home and you are online the moment you land',
    url: slug ? `https://www.airalo.com/${slug}-esim` : 'https://www.airalo.com/',
    brand: 'Airalo',
  });
  if (en.name) {
    out.push({
      key: 'tickets',
      title: he ? 'כרטיסים לאטרקציות וסיורים' : `Tickets and tours in ${place}`,
      note: he ? 'מזמינים מראש את מה שנגמר בעונה, ולא עומדים בתור לקופה' : 'Book ahead what sells out in season, and skip the ticket queue',
      url: `https://www.klook.com/search/result/?query=${encodeURIComponent(en.name)}`,
      brand: 'Klook',
    });
  }
  out.push({
    key: 'transfer',
    title: he ? 'הסעה מהשדה' : 'An airport transfer',
    note: he ? 'נהג מחכה עם שלט, מחיר קבוע שנסגר מראש' : 'A driver waiting with a sign, at a price fixed in advance',
    url: 'https://kiwitaxi.com/',
    brand: 'Kiwitaxi',
  });
  if (LOCALRENT_CC.has(d.cc)) {
    out.push({
      key: 'car',
      title: he ? 'השכרת רכב מחברות מקומיות' : 'A car from local rental firms',
      note: he ? 'משווים מחירים ותנאים בין חברות השכרה מקומיות' : 'Compare prices and terms across local rental firms',
      url: 'https://localrent.com/',
      brand: 'Localrent',
    });
  }
  return out;
}

function bookAheadHtml(d, lang = 'he') {
  if (!d || !d.cc || d.cc === 'il') return '';
  const he = lang !== 'en';
  const list = items(d, lang);
  return `
    <section class="book-ahead glass" aria-labelledby="book-ahead-h">
      <h2 id="book-ahead-h">${he ? 'מה כדאי לסדר מראש' : 'Worth sorting before you fly'}</h2>
      <ul class="ba-list">
        ${list.map((it) => `<li class="ba-item ba-${it.key}">
          <a href="${esc(wrap(it.url))}" target="_blank" rel="sponsored noopener" data-ba="${it.key}">
            <strong>${esc(it.title)}</strong>
            <span>${esc(it.note)}</span>
            <em>${esc(it.brand)} ↗</em>
          </a>
        </li>`).join('\n        ')}
      </ul>
      <p class="ba-note">${he
        ? 'קישורי שותפים: אם מזמינים דרכם ייתכן שנקבל עמלה, והמחיר בשבילכם לא משתנה. <a href="/about">עוד על זה</a>'
        : 'Affiliate links: if you book through them we may earn a commission, at no extra cost to you. <a href="/en/about">More about this</a>'}</p>
    </section>`;
}

module.exports = { bookAheadHtml, LOCALRENT_CC };
