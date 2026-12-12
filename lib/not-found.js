// The page for an address that isn't there. Before this an unknown path got Express's bare
// "Cannot GET /x" in English: a dead end on a Hebrew site, usually reached from a link
// someone mistyped or a trip page that moved. It says so in one line, shows צפי holding
// the map upside down, and points to the three places people are usually looking for.
const { head, footer } = require('./seo');

function renderNotFound() {
  const html = `${head({ title: 'הדף לא נמצא | טריפ מייקר', description: 'הדף שחיפשתם לא נמצא באתר.', path: '/404', jsonLd: [] })}
  <main class="page-shell seo-article">
    <div class="empty-state glass" style="border-radius:var(--radius);margin-top:30px">
      <img class="tzafi" src="/img/tzafi/lost-bd5a52a8.webp" alt="" width="140" height="140" decoding="async">
      <h1 style="font-size:1.7rem;margin-bottom:8px">הדף הזה לא נמצא</h1>
      <p>אולי הקישור השתנה, או שהייתה טעות בכתובת.</p>
      <p style="margin-top:18px;display:flex;gap:10px;justify-content:center;flex-wrap:wrap">
        <a class="btn btn-amber" href="/plan">לתכנן טיול</a>
        <a class="btn btn-ghost" href="/destinations">כל היעדים</a>
        <a class="btn btn-ghost" href="/">לעמוד הבית</a>
      </p>
    </div>
  </main>${footer({ href: '/plan', label: 'לתכנן טיול' })}`;
  // a missing page must not be indexed, and has no canonical of its own
  return html
    .replace(/<link rel="canonical"[^>]*>\s*/, '')
    .replace(/<link rel="alternate"[^>]*>\s*/g, '')
    .replace('<meta charset="UTF-8">', '<meta charset="UTF-8">\n  <meta name="robots" content="noindex">');
}

module.exports = { renderNotFound };
