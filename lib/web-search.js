// The AI's window onto the web — a small one, on purpose.
//
// The model may search and read only a fixed list of sites a traveller actually books
// and checks with: hotels (Booking, Airbnb), activities (Klook, GetYourGuide, Viator,
// Tiqets), flights (SWISS, El Al, Skyscanner, Kayak), Google Maps, ground transport
// (Rome2rio, Omio, 12Go), guides (Wikipedia, Wikivoyage, Time Out, Lonely Planet, Atlas
// Obscura), food (Tripadvisor, TheFork, the Michelin guide) and a few references (XE for
// currency, gov.il for travel warnings). Everything else is filtered out of the results
// before the model sees them, and read_page refuses any host not on the list. An open
// web is where an invented restaurant finds a confirming blog post; a closed list of
// sites that themselves sell the thing is evidence of a different grade.
//
// Providers, tried in order (engineSearch): Brave Search when BRAVE_SEARCH_API_KEY is set
// (2,000 free queries a month), then keyless pages — DuckDuckGo's HTML and lite pages,
// Mojeek, Bing — parsed defensively because they are pages and not APIs. Engines refuse
// servers now and then (DuckDuckGo answered production with 403 on every call on
// 2026-12-12), so one that fails rests ten minutes and the next one answers; guides and
// reference questions also fall back to the Wikipedia/Wikivoyage API. All of it sits
// behind the same allowlist, and when nothing answers the tool says so and hands the
// model the category's own search page to pass on. AI_SEARCH_EXTRA_SITES adds hosts
// ("example.com,other.org") without a code change.
const { cacheGet, cacheSet } = require('./api-budget');

const SCOPE = 'web_search';

// category → hosts. A search names a category, so the site: group stays short enough for
// a search engine to honour; "any" searches the open web and keeps only allowlisted hits.
const SITES = {
  hotels: ['booking.com', 'airbnb.com'],
  activities: ['klook.com', 'getyourguide.com', 'viator.com', 'tiqets.com'],
  flights: ['swiss.com', 'elal.com', 'elal.co.il', 'skyscanner.com', 'skyscanner.co.il', 'kayak.com'],
  maps: ['google.com/maps', 'maps.google.com', 'maps.app.goo.gl'],
  transport: ['rome2rio.com', 'omio.com', '12go.asia', 'trainline.com'],
  guides: ['wikipedia.org', 'wikivoyage.org', 'timeout.com', 'lonelyplanet.com', 'atlasobscura.com'],
  food: ['tripadvisor.com', 'thefork.com', 'guide.michelin.com'],
  reference: ['xe.com', 'gov.il', 'israir.com', 'arkia.com'],
};
const EXTRA = String(process.env.AI_SEARCH_EXTRA_SITES || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
const ALL_HOSTS = [...new Set([...Object.values(SITES).flat(), ...EXTRA])];
const CATEGORIES = Object.keys(SITES);

// a URL is allowed when its host is one of ours or a subdomain of one; the Google Maps
// entries carry a path, so the match covers host+path for those
function allowed(url) {
  let u;
  try { u = new URL(String(url)); } catch { return false; }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return false;
  const host = u.hostname.toLowerCase().replace(/^www\./, '');
  const hostPath = host + u.pathname.toLowerCase();
  return ALL_HOSTS.some((h) => {
    if (h.includes('/')) return hostPath.startsWith(h) || hostPath.startsWith('www.' + h);
    return host === h || host.endsWith('.' + h);
  });
}

const siteFilter = (category) => {
  const hosts = SITES[category];
  if (!hosts) return '';
  return ' (' + hosts.map((h) => 'site:' + h.split('/')[0]).join(' OR ') + ')';
};

// `guard`, when given, is asked about every address along the way, redirects included.
// readPage passes `allowed`: it used to check only the first URL and then follow any
// redirect, so an allowlisted page that bounced elsewhere (an open redirect on a big
// site is not rare) had the server fetch, and the model read, wherever it pointed.
async function fetchText(url, { timeoutMs = 8000, headers = {}, guard = null } = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    let current = url;
    for (let hop = 0; ; hop++) {
      const res = await fetch(current, {
        signal: ctrl.signal, redirect: guard ? 'manual' : 'follow',
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; TRIPMAKER/1.0; +https://tripmaker.co.il)',
          'Accept-Language': 'he,en;q=0.8',
          ...headers,
        },
      });
      if (guard && res.status >= 300 && res.status < 400 && res.headers.get('location')) {
        const next = new URL(res.headers.get('location'), current).href;
        if (hop >= 5 || !/^https?:$/.test(new URL(next).protocol) || !guard(next)) {
          return { ok: false, status: 403, text: '', url: next, type: '' };
        }
        current = next;
        continue;
      }
      const text = await res.text();
      return { ok: res.ok, status: res.status, text, url: res.url || current, type: res.headers.get('content-type') || '' };
    }
  } finally {
    clearTimeout(timer);
  }
}

const decodeEntities = (s) => String(s || '')
  .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'")
  .replace(/&nbsp;/g, ' ').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n));
const strip = (html) => decodeEntities(String(html || '').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();

async function braveSearch(q, key) {
  const url = `https://api.search.brave.com/res/v1/web/search?count=10&q=${encodeURIComponent(q)}`;
  const r = await fetchText(url, { headers: { Accept: 'application/json', 'X-Subscription-Token': key } });
  if (!r.ok) throw new Error(`brave ${r.status}`);
  const data = JSON.parse(r.text);
  return ((data.web && data.web.results) || []).map((x) => ({ title: strip(x.title), url: x.url, snippet: strip(x.description) }));
}

// DuckDuckGo's HTML results page: result links carry the target in `uddg`
async function ddgSearch(q) {
  const r = await fetchText(`https://html.duckduckgo.com/html/?q=${encodeURIComponent(q)}`);
  if (!r.ok) throw new Error(`duckduckgo ${r.status}`);
  // the links first, then each one's snippet: the first result__snippet between a
  // link and the next link belongs to that link
  const links = [];
  const re = /<a[^>]+class="result__a"[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g;
  let m;
  while ((m = re.exec(r.text)) && links.length < 12) links.push({ href: m[1], title: m[2], at: m.index, end: re.lastIndex });
  const snippetRe = /<(?:a|div|span)[^>]+class="result__snippet"[^>]*>([\s\S]*?)<\/(?:a|div|span)>/g;
  return links.map((l, i) => {
    let href = decodeEntities(l.href);
    const u = /[?&]uddg=([^&]+)/.exec(href);
    if (u) { try { href = decodeURIComponent(u[1]); } catch { /* keep as is */ } }
    if (href.startsWith('//')) href = 'https:' + href;
    const until = links[i + 1] ? links[i + 1].at : r.text.length;
    snippetRe.lastIndex = l.end;
    const sm = snippetRe.exec(r.text);
    const snippet = sm && sm.index < until ? strip(sm[1]) : '';
    return { title: strip(l.title), url: href, snippet };
  });
}

// DuckDuckGo's lite page — a different front door that is sometimes open when the HTML
// one answers a datacenter address with 403
async function ddgLiteSearch(q) {
  const r = await fetchText(`https://lite.duckduckgo.com/lite/?q=${encodeURIComponent(q)}`, { timeoutMs: 6000 });
  if (!r.ok) throw new Error(`ddg-lite ${r.status}`);
  const out = [];
  const re = /<a[^>]+href=["']([^"']+)["'][^>]*class=['"]result-link['"][^>]*>([\s\S]*?)<\/a>|<a[^>]+class=['"]result-link['"][^>]+href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/g;
  const snipRe = /<td[^>]+class=['"]result-snippet['"][^>]*>([\s\S]*?)<\/td>/g;
  const snippets = [];
  let m;
  while ((m = snipRe.exec(r.text))) snippets.push(strip(m[1]));
  while ((m = re.exec(r.text)) && out.length < 12) {
    let href = decodeEntities(m[1] || m[3]);
    const u = /[?&]uddg=([^&]+)/.exec(href);
    if (u) { try { href = decodeURIComponent(u[1]); } catch { /* keep */ } }
    if (href.startsWith('//')) href = 'https:' + href;
    out.push({ title: strip(m[2] || m[4]), url: href, snippet: snippets[out.length] || '' });
  }
  if (!out.length && /anomaly|captcha|challenge/i.test(r.text)) throw new Error('ddg-lite challenge');
  return out;
}

// Mojeek: an independent index that serves plain HTML and honours site:
async function mojeekSearch(q) {
  const r = await fetchText(`https://www.mojeek.com/search?q=${encodeURIComponent(q)}`, { timeoutMs: 6000 });
  if (!r.ok) throw new Error(`mojeek ${r.status}`);
  const out = [];
  const re = /<a[^>]+class="title"[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g;
  let m;
  while ((m = re.exec(r.text)) && out.length < 12) {
    const rest = r.text.slice(re.lastIndex, re.lastIndex + 3000);
    const sm = /<p class="s"[^>]*>([\s\S]*?)<\/p>/.exec(rest);
    out.push({ title: strip(m[2]), url: decodeEntities(m[1]), snippet: sm ? strip(sm[1]) : '' });
  }
  return out;
}

// Bing's results page; its links sometimes go through a /ck/a redirect that carries the
// target base64url-encoded after "a1"
async function bingSearch(q) {
  const r = await fetchText(`https://www.bing.com/search?q=${encodeURIComponent(q)}&setlang=en&cc=US`, {
    timeoutMs: 6000,
    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36' },
  });
  if (!r.ok) throw new Error(`bing ${r.status}`);
  const out = [];
  const re = /<li class="b_algo"[\s\S]*?<h2[^>]*><a[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>([\s\S]*?)(?=<li class="b_algo"|<\/ol>)/g;
  let m;
  while ((m = re.exec(r.text)) && out.length < 12) {
    let href = decodeEntities(m[1]);
    const u = /[?&]u=a1([^&]+)/.exec(href);
    if (u) {
      try { href = Buffer.from(u[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'); } catch { /* keep */ }
    }
    const sm = /<p[^>]*>([\s\S]*?)<\/p>/.exec(m[3]);
    out.push({ title: strip(m[2]), url: href, snippet: sm ? strip(sm[1]) : '' });
  }
  return out;
}

// Wikipedia / Wikivoyage's own search API — keyless, made for machines, and never blocks
// a server. Only guides and reference questions can be answered from it, and it ignores
// the site: group, so it gets the bare query.
async function wikiSearch(q, { lang = 'en' } = {}) {
  const out = [];
  for (const site of ['wikivoyage', 'wikipedia']) {
    const url = `https://${lang}.${site}.org/w/api.php?action=query&list=search&format=json&srlimit=4&srsearch=${encodeURIComponent(q)}`;
    try {
      const r = await fetchText(url, { timeoutMs: 6000, headers: { Accept: 'application/json' } });
      if (!r.ok) continue;
      const j = JSON.parse(r.text);
      for (const x of ((j.query && j.query.search) || [])) {
        out.push({ title: x.title, url: `https://${lang}.${site}.org/wiki/${encodeURIComponent(x.title.replace(/ /g, '_'))}`, snippet: strip(x.snippet) });
      }
    } catch { /* the other wiki may still answer */ }
  }
  return out;
}

// Search engines refuse servers now and then, each in its own way, so a search walks a
// chain of them. One that failed rests for ten minutes (per instance) instead of costing
// every turn its timeout.
const ENGINES = { duckduckgo: ddgSearch, 'ddg-lite': ddgLiteSearch, mojeek: mojeekSearch, bing: bingSearch };
const resting = new Map(); // engine → until (ms)
const REST_MS = 10 * 60 * 1000;
async function engineSearch(full) {
  const chain = [];
  const brave = process.env.BRAVE_SEARCH_API_KEY;
  if (brave) chain.push(['brave', (q) => braveSearch(q, brave)]);
  for (const [name, fn] of Object.entries(ENGINES)) chain.push([name, fn]);
  for (const [name, fn] of chain) {
    if ((resting.get(name) || 0) > Date.now()) continue;
    try {
      const raw = await fn(full);
      if (raw && raw.length) return { raw, engine: name };
      // an empty page from an engine that usually returns something: likely a soft block
      if (!raw || !raw.length) console.warn(`web-search: ${name} returned nothing for "${full.slice(0, 80)}"`);
    } catch (err) {
      console.warn(`web-search: ${name} failed: ${err.message}`);
      resting.set(name, Date.now() + REST_MS);
    }
  }
  return null;
}

// When no engine answers, the model still has somewhere to send the traveller: the
// category's own search page for the query, on a site that sells the thing.
function fallbackLinks(q, cat) {
  const e = encodeURIComponent(q);
  const links = {
    hotels: { Booking: `https://www.booking.com/searchresults.html?ss=${e}` },
    activities: { GetYourGuide: `https://www.getyourguide.com/s/?q=${e}`, Klook: `https://www.klook.com/search/result/?query=${e}` },
    flights: { 'Google Flights': `https://www.google.com/travel/flights?q=${e}&hl=iw&curr=ILS` },
    transport: { Rome2rio: `https://www.rome2rio.com/s/${e}` },
    food: { Tripadvisor: `https://www.tripadvisor.com/Search?q=${e}` },
    maps: { 'Google Maps': `https://www.google.com/maps/search/?api=1&query=${e}` },
  }[cat];
  return links || null;
}

// the tool: up to `limit` allowlisted results for a query in a category. Cached a day.
async function search(query, { category = 'any', limit = 6 } = {}) {
  const q = String(query || '').trim().slice(0, 200);
  if (!q) return { error: 'חסרה שאילתת חיפוש' };
  const cat = CATEGORIES.includes(category) ? category : 'any';
  const full = q + siteFilter(cat);
  const key = `${cat}:${full.toLowerCase()}`;
  const hit = await cacheGet(SCOPE, key, { ttlDays: 1 });
  if (hit.hit && hit.value) return hit.value;
  const got = await engineSearch(full);
  let raw = got ? got.raw : null;
  let results = raw ? raw.filter((x) => x.url && allowed(x.url)) : [];
  // the engines found nothing on our sites (or nobody answered): a guide or reference
  // question can still be answered from the wikis' own API
  if (!results.length && ['guides', 'reference', 'any'].includes(cat)) {
    const wiki = await wikiSearch(q);
    if (wiki.length) { raw = wiki; results = wiki; }
  }
  if (!raw) {
    const links = fallbackLinks(q, cat);
    return { error: 'החיפוש ברשת לא ענה כרגע', ...(links ? { search_links: links, note: 'אפשר לתת למטיילים את הקישור לחיפוש באתר עצמו' } : {}) };
  }
  results = results.slice(0, limit)
    .map((x) => ({ title: x.title.slice(0, 120), url: x.url.slice(0, 300), snippet: x.snippet.slice(0, 240) }));
  const out = { query: q, category: cat, results, sites: cat === 'any' ? 'allowlisted sites only' : SITES[cat].join(', ') };
  if (!results.length) {
    const links = fallbackLinks(q, cat);
    if (links) out.search_links = links;
  }
  if (results.length) await cacheSet(SCOPE, key, out);
  return out;
}

// the tool: the readable text of one allowlisted page, bounded. Sites that refuse a bot
// (most booking sites do, sometimes) come back as an error the model can report.
async function readPage(url, { maxChars = 3000 } = {}) {
  if (!allowed(url)) return { error: 'האתר הזה לא ברשימת האתרים שמותר לקרוא' };
  const key = 'page:' + String(url).slice(0, 400);
  const hit = await cacheGet(SCOPE, key, { ttlDays: 1 });
  if (hit.hit && hit.value) return hit.value;
  let r;
  try { r = await fetchText(url, { timeoutMs: 10000, guard: allowed }); } catch (err) { return { error: `הדף לא נענה (${err.name === 'AbortError' ? 'timeout' : err.message})` }; }
  if (!r.ok) return { error: `הדף ענה ${r.status}` };
  if (!/html|text|json/i.test(r.type)) return { error: 'הדף אינו טקסט' };
  let html = r.text;
  const title = strip((/<title[^>]*>([\s\S]*?)<\/title>/i.exec(html) || [])[1] || '');
  html = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<noscript[\s\S]*?<\/noscript>|<svg[\s\S]*?<\/svg>/gi, ' ');
  // the main content when the page names one, the body otherwise
  const main = (/<main[^>]*>([\s\S]*?)<\/main>/i.exec(html) || /<article[^>]*>([\s\S]*?)<\/article>/i.exec(html) || [])[1];
  const text = strip((main || html).replace(/<\/(p|div|li|h\d|tr|br)>/gi, '\n')).replace(/\n{2,}/g, '\n').slice(0, maxChars);
  const out = { url: r.url, title: title.slice(0, 160), text };
  if (text.length > 200) await cacheSet(SCOPE, key, out);
  return out;
}

module.exports = { search, readPage, allowed, SITES, CATEGORIES, ALL_HOSTS, _test: { ddgParse: ddgSearch, strip, ENGINES, wikiSearch, engineSearch } };
