// English destination pages: /en/destinations and /en/destinations/<slug>.
//
// The Hebrew pages (lib/seo.js) are written for Israelis and stay the product's main
// voice. These are their English siblings for everyone else, with text written for an
// international reader (lib/seo-en-data.js), not passed through the app's dictionary. The
// markup is the Hebrew page's own (same classes, same photos, same anchors), and
// lib/i18n.js localizePage() turns the head into an English one: lang/dir, the mirrored
// stylesheets, Latin fonts, canonical and the he/en/x-default alternates.
const seo = require('./seo');
const { GUIDES } = require('./seo-guides');
const EN = require('./seo-en-data.js');
const { bookAheadHtml } = require('./book-ahead');
const i18n = require('./i18n');

const { SITE, DESTINATIONS, AUDIENCES, escapeHtml, head } = seo;
const esc = escapeHtml;

// every place has an English page. Content problems never stop the site: a Hebrew guide
// that gained or lost sections since its English text was written (the guides thread
// keeps growing them) makes the English page fall back to the short template until the
// English guide is brought up to date; tools/seo-check.js lists those as stale.
const fits = (g, eg) => !!(eg && eg.sections && eg.itinerary
  && eg.sections.length === g.sections.length && eg.itinerary.days.length === g.itinerary.days.length);
const STALE = DESTINATIONS.filter((d) => GUIDES[d.slug] && EN[d.slug] && !fits(GUIDES[d.slug], EN[d.slug].guide)).map((d) => d.slug);
const hasEn = (d) => !!(EN[d.slug] && EN[d.slug].name && EN[d.slug].description);

const AUD_EN = { friends: 'Trips with friends', 'big-trip': 'The big backpacking trip', 'city-break': 'Long weekend city break' };
const audName = (a) => AUD_EN[AUDIENCES[a].slug] || AUDIENCES[a].slug;

const pathEn = (d) => `/en/destinations/${d.slug}`;
const pathHe = (d) => `/destinations/${d.slug}`;
// the planner keeps the Hebrew name as the place's identity (the destination index is
// keyed by it); lang=en opens the planner in English even for a visitor in Israel
const planHref = (d) => `${seo.planHref(d)}&lang=en`;

const breadcrumbs = (items) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${SITE}${path}` })),
});
const faqLd = (faq) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
});
const faqHtml = (faq) => `
    <section class="seo-faq">
      <h2>Frequently asked questions</h2>
      ${faq.map(([q, a]) => `
      <details>
        <summary>${esc(q)}</summary>
        <p>${esc(a)}</p>
      </details>`).join('')}
    </section>`;

const destCard = (d) => {
  const e = EN[d.slug];
  return `
      <a class="dest-card glass" href="${pathEn(d)}">
        ${d.image ? `<img class="dest-card-bg" src="${esc(d.image)}" alt="" aria-hidden="true" loading="lazy" decoding="async">` : ''}
        <span class="dest-card-name">${esc(e.name)}</span>
        <span class="dest-card-meta">${esc(e.country && e.country !== e.name ? `${e.country} · ` : '')}${esc(e.days)}</span>
      </a>`;
};
// the same "more destinations" as the Hebrew page (same country, then the same route)
const related = (d) => seo.relatedOf(d).filter(hasEn);

const stickyCta = (c) => `
  <div class="seo-sticky" id="seo-sticky" aria-hidden="true">
    <a class="btn btn-amber" href="${c.href}" tabindex="-1">${esc(c.label)}</a>
    <span>Free · no sign-up to start</span>
  </div>
  <script defer src="/js/seo-sticky.js"></script>`;
const footer = (sticky) => `${sticky ? stickyCta(sticky) : ''}
  <footer class="site-footer">
    <nav class="seo-footer-links">
      <a href="/en">Home</a> · <a href="/en/destinations">All destinations</a> · <a href="/plan?lang=en">Plan a new trip</a><span class="legal-links"><a href="/en/about">About</a> · <a href="/terms">Terms of use</a> · <a href="/privacy">Privacy policy</a> · <a href="/accessibility">Accessibility</a> · <a href="/credits">Credits</a></span>
    </nav>
    <a class="ig-follow" href="https://www.instagram.com/tripmaker.co.il/" target="_blank" rel="noopener" data-ig="footer"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".6" fill="currentColor"/></svg> Follow us on Instagram</a>
    <span class="logo-stack" dir="ltr" role="img" aria-label="TRIP MAKER"><span class="ls-trip" aria-hidden="true"><b>T</b><b>R</b><b>I</b><b>P</b></span><span class="ls-maker" aria-hidden="true"><b>M</b><b>A</b><b>K</b><b>E</b><b>R</b></span></span> · Built with love for travel · <span dir="ltr">© 2026</span>
  </footer>
  <script defer src="/js/wcag22.js" data-aaa-lang="he" data-aaa-fab="false" data-aaa-statement="/accessibility"></script>
  <script defer src="/js/motion.js"></script>
  <script defer src="/js/common.js"></script>
  <script defer src="/js/analytics.js"></script>
</body>
</html>`;

const steps = (e) => `
    <h2>How TripMaker builds it</h2>
    <ol class="seo-steps">
      <li><strong>Pick dates.</strong> ${esc(e.name)} is already in the planner: any button on this page takes you straight to the dates.</li>
      <li><strong>The AI drafts the days.</strong> Morning, afternoon and evening for each day, grouped by area, with what needs a ticket booked ahead.</li>
      <li><strong>Share it with a code.</strong> Every trip gets a 6-digit code. Send it to your group and everyone sees, edits and votes on the same plan.</li>
      <li><strong>Go.</strong> Every stop opens in Google Maps with one tap, and the plan works on your phone without signal.</li>
    </ol>`;

const title = (t) => (t.length <= 58 ? `${t} | TripMaker` : t);
const readTime = (g) => {
  const words = JSON.stringify(g).split(/\s+/).length;
  return `${Math.max(3, Math.round(words / 230))} min read`;
};

function renderGuide(d, g, e, eg) {
  const path = pathEn(d);
  const url = `${SITE}${path}`;
  // same order as the Hebrew page: a place without its own image takes the guide's first photo
  const hero = g.hero || (d.image || '').replace(/w=\d+/, 'w=1600')
    || (g.sections[0]?.img?.src || '').replace('w=1200&h=800', 'w=1600&h=900') || undefined;
  const sections = g.sections.map((s, i) => ({ ...eg.sections[i], id: s.id, img: s.img }));
  const toc = [...sections.map((s) => [s.id, s.h]), ['itinerary', eg.itinerary.h], ['faq', 'FAQ']];
  const headline = eg.title;
  const jsonLd = [
    breadcrumbs([['Home', '/en'], ['Destinations', '/en/destinations'], [e.name, path]]),
    {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline,
      description: eg.description,
      image: hero ? [hero] : undefined,
      datePublished: g.updated,
      dateModified: g.updated,
      inLanguage: 'en',
      mainEntityOfPage: { '@type': 'WebPage', '@id': url },
      author: { '@type': 'Organization', name: 'TripMaker', url: SITE },
      publisher: { '@type': 'Organization', name: 'TripMaker', url: SITE },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'TouristDestination',
      name: e.name,
      description: eg.description,
      url,
      containedInPlace: { '@type': 'Country', name: e.country },
      touristType: d.audiences.map(audName),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'TouristTrip',
      name: eg.itinerary.h,
      description: eg.itinerary.sub,
      url: `${url}#itinerary`,
      inLanguage: 'en',
      touristType: d.audiences.map(audName),
      itinerary: {
        '@type': 'ItemList',
        numberOfItems: eg.itinerary.days.length,
        itemListElement: eg.itinerary.days.map(([when, where, what], i) => ({
          '@type': 'ListItem', position: i + 1,
          item: { '@type': 'TouristAttraction', name: `${when}: ${where}`, description: what },
        })),
      },
    },
    faqLd(eg.faq),
  ];
  const cta = `Plan your ${e.name} trip`;
  return `${head({ title: title(eg.title), description: eg.description, path, jsonLd, image: hero })}
  ${hero ? `<div class="seo-hero" style="background-image:url('${esc(hero)}')" aria-hidden="true"></div>` : ''}
  <main class="page-shell seo-article seo-guide">
    <nav class="seo-crumbs" aria-label="Breadcrumb"><a href="/en">Home</a> › <a href="/en/destinations">Destinations</a> › <span>${esc(e.name)}</span></nav>
    <h1>${esc(headline)}</h1>
    <p class="page-sub">${esc(e.intro)}</p>
    <p class="guide-byline">A TripMaker guide · updated ${esc(new Date(`${g.updated}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }))} · ${esc(readTime(eg))}</p>

    <div class="seo-facts glass facts-${eg.facts.length}">
      ${eg.facts.map(([k, v]) => `<div><span>${esc(k)}</span><strong>${esc(v)}</strong></div>`).join('\n      ')}
    </div>

    <p class="guide-quick">
      <a class="btn btn-amber" href="${planHref(d)}" data-ev="guide_top_cta" data-dest="${esc(d.slug)}">✨ ${esc(`Build my ${e.name} itinerary`)}</a>
      <span>For your dates · free · no sign-up to start</span>
    </p>

    <aside class="guide-tldr glass" aria-label="In short">
      <h2>Worth knowing before you go</h2>
      <ul>
        ${eg.tldr.map((t) => `<li>${esc(t)}</li>`).join('\n        ')}
      </ul>
    </aside>

    <nav class="guide-toc" aria-label="Contents">
      ${toc.map(([id, label]) => `<a href="#${esc(id)}">${esc(label)}</a>`).join('\n      ')}
    </nav>
${sections.map((s) => `
    <section class="guide-sec" id="${esc(s.id)}">
      <h2>${esc(s.h)}</h2>
      ${s.p.map((p) => `<p>${esc(p)}</p>`).join('\n      ')}${s.img ? `
    <figure class="guide-fig">
      <img src="${esc(s.img.src)}" alt="${esc(s.h)}" loading="lazy" decoding="async" width="1200" height="800">
    </figure>` : ''}${s.table ? `
    <div class="guide-tablewrap" tabindex="0" role="group" aria-label="Table">
      <table class="guide-table${s.table.cols.length === 2 ? ' is-two' : ''}">
        <thead><tr>${s.table.cols.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead>
        <tbody>${s.table.rows.map((r) => `
          <tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}
        </tbody>
      </table>
    </div>` : ''}${s.list ? `
      <ul class="seo-list">
        ${s.list.map((li) => `<li>${li}</li>`).join('\n        ')}
      </ul>` : ''}${s.tip ? `
      <p class="seo-tip"><strong>Tip:</strong> ${esc(s.tip)}</p>` : ''}
    </section>`).join('\n')}

    <section class="guide-sec" id="itinerary">
      <h2>${esc(eg.itinerary.h)}</h2>
      <p>${esc(eg.itinerary.sub)}</p>
      <ol class="guide-days">
        ${eg.itinerary.days.map(([when, where, what]) => `<li>
          <span class="gd-when">${esc(when)}</span>
          <strong class="gd-where">${esc(where)}</strong>
          <span class="gd-what">${esc(what)}</span>
        </li>`).join('\n        ')}
      </ol>
      <div class="seo-cta glass guide-cta">
        <div>
          <strong>This plan, on your dates</strong>
          <span>The AI builds it day by day for your dates and pace. Then it's yours to edit and share.</span>
        </div>
        <a class="btn btn-amber" href="${planHref(d)}">${esc(cta)}</a>
      </div>
    </section>
${eg.mistakes && eg.mistakes.length ? `
    <section class="guide-sec" id="mistakes">
      <h2>Mistakes people make in ${esc(e.name)}</h2>
      <ul class="guide-mistakes">
        ${eg.mistakes.map((m) => `<li>${esc(m)}</li>`).join('\n        ')}
      </ul>
    </section>` : ''}
${bookAheadHtml(d, 'en')}
${steps(e)}

    <div id="faq">${faqHtml(eg.faq)}</div>

    <h2>More destinations</h2>
    <div class="dest-grid">${related(d).map(destCard).join('')}
    </div>

    <div class="seo-cta glass guide-cta-final">
      <div>
        <strong>${esc(e.name)}: shall we start?</strong>
        <span>A day-by-day plan in about a minute, free, and then it's yours to edit and share.</span>
      </div>
      <a class="btn btn-amber" href="${planHref(d)}">${esc(cta)}</a>
    </div>
  </main>${footer({ href: planHref(d), label: cta })}`;
}

function renderShort(d, e) {
  const path = pathEn(d);
  const jsonLd = [
    breadcrumbs([['Home', '/en'], ['Destinations', '/en/destinations'], [e.name, path]]),
    {
      '@context': 'https://schema.org',
      '@type': 'TouristDestination',
      name: e.name,
      description: e.intro,
      url: `${SITE}${path}`,
      containedInPlace: { '@type': 'Country', name: e.country },
      touristType: d.audiences.map(audName),
    },
  ];
  const cta = `Plan your ${e.name} trip`;
  return `${head({ title: title(e.title), description: e.description, path, jsonLd })}
  ${d.image ? `<div class="seo-hero" style="background-image:url('${esc(d.image)}')" aria-hidden="true"></div>` : ''}
  <main class="page-shell seo-article">
    <nav class="seo-crumbs" aria-label="Breadcrumb"><a href="/en">Home</a> › <a href="/en/destinations">Destinations</a> › <span>${esc(e.name)}</span></nav>
    <h1>${esc(e.name)}: <span class="accent">plan it together</span></h1>
    <p class="page-sub">${esc(e.title)}</p>

    <div class="seo-facts glass">
      <div><span>How long</span><strong>${esc(e.days)}</strong></div>
      <div><span>When to go</span><strong>${esc(e.season)}</strong></div>
      <div><span>Good for</span><strong>${d.audiences.map((a) => esc(audName(a))).join(' · ')}</strong></div>
    </div>

    <p class="seo-lead">${esc(e.intro)}</p>

    <div class="seo-cta glass">
      <div>
        <strong>An AI itinerary for ${esc(e.name)}, day by day</strong>
        <span>Pick your dates, the AI drafts the days, and you share the plan with a 6-digit code.</span>
      </div>
      <a class="btn btn-amber" href="${planHref(d)}">${esc(cta)}</a>
    </div>

    <h2>Don't miss in ${esc(e.name)}</h2>
    <ul class="seo-list">
      ${e.highlights.map((h) => `<li>${esc(h)}</li>`).join('\n      ')}
    </ul>
    <p class="seo-tip"><strong>Tip:</strong> ${esc(e.tip)}</p>
${bookAheadHtml(d, 'en')}
${steps(e)}

    <h2>More destinations</h2>
    <div class="dest-grid">${related(d).map(destCard).join('')}
    </div>
  </main>${footer({ href: planHref(d), label: cta })}`;
}

function renderDestination(d) {
  const e = EN[d.slug];
  const g = GUIDES[d.slug];
  const html = g && fits(g, e.guide) ? renderGuide(d, g, e, e.guide) : renderShort(d, e);
  return i18n.localizePage(html, 'en', { pathHe: pathHe(d), pathEn: pathEn(d) });
}

function renderHub() {
  const path = '/en/destinations';
  const by = (ccs, extra) => DESTINATIONS.filter((d) => hasEn(d) && (ccs.includes(d.cc) || (extra && extra(d))));
  const groups = [
    ['European city breaks', by(['it', 'es', 'pt', 'fr', 'gb', 'nl', 'de', 'cz', 'hu', 'at', 'ch', 'pl', 'ro', 'hr'])],
    ['Sea, islands and sun', by(['gr', 'cy', 'me', 'al', 'ae', 'is', 'bg', 'mt'], (d) => ['tenerife', 'batumi'].includes(d.slug))],
    ['Tropical destinations', by(['th', 'vn', 'lk', 'in', 'mx', 'co', 'cr', 'ph', 'kh', 'id', 'tz'])],
    ['The big trip: Asia', by(['th', 'vn', 'la', 'kh', 'ph', 'in', 'np', 'lk', 'jp', 'ge', 'id'])],
    ['The big trip: the Americas', by(['pe', 'bo', 'ar', 'cl', 'co', 'ec', 'mx', 'gt', 'cr', 'us'])],
  ];
  // a place left out of every group would have no link from the hub
  const listed = new Set(groups.flatMap(([, l]) => l));
  const rest = DESTINATIONS.filter((d) => hasEn(d) && !listed.has(d));
  if (rest.length) groups.push(['More places', rest]);
  const jsonLd = [
    breadcrumbs([['Home', '/en'], ['Destinations', path]]),
    {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: 'Destination guides | TripMaker',
      itemListElement: DESTINATIONS.filter(hasEn).map((d, i) => ({ '@type': 'ListItem', position: i + 1, name: EN[d.slug].name, url: `${SITE}${pathEn(d)}` })),
    },
  ];
  const html = `${head({
    title: 'Travel Guides: Europe, the Tropics and the Big Trip | TripMaker',
    description: `${DESTINATIONS.filter(hasEn).length} destination guides: European city breaks, tropical islands and long backpacking routes. How many days, when to go, what to book ahead.`,
    path,
    jsonLd,
  })}
  <main class="page-shell seo-article">
    <nav class="seo-crumbs" aria-label="Breadcrumb"><a href="/en">Home</a> › <span>Destinations</span></nav>
    <h1>Where are you <span class="accent">going?</span></h1>
    <p class="page-sub">A short guide to each place: how many days, when to go, what not to miss. Then one button builds the plan.</p>
${groups.map(([name, list]) => `
    <h2>${esc(name)}</h2>
    <div class="dest-grid">${list.map(destCard).join('')}
    </div>`).join('')}

    <div class="seo-cta glass">
      <div>
        <strong>Your destination isn't here?</strong>
        <span>The planner knows hundreds of cities, islands and regions. Type it and pick.</span>
      </div>
      <a class="btn btn-amber" href="/plan?lang=en">Plan a trip</a>
    </div>
  </main>${footer()}`;
  return i18n.localizePage(html, 'en', { pathHe: '/destinations', pathEn: path });
}

module.exports = { EN, renderDestination, renderHub, pathEn, hasEn, STALE, footer };
