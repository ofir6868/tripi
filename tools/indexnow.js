// Tell Bing, Yandex and the other IndexNow engines that pages changed — free, no account.
//
// IndexNow (indexnow.org) is a ping: we POST a list of URLs and the key; the engine fetches
// https://tripmaker.co.il/<key>.txt to prove we own the site, then crawls the URLs. Google
// does not take part, and its sitemap ping was retired in 2023 — Google finds new pages from
// /sitemap.xml and the links to them (a separate workflow handles Search Console).
//
// The key is not a secret: it is published at the root on purpose. Changing it means a new
// public/<key>.txt and the constant below, in the same commit.
//
//   node tools/indexnow.js https://tripmaker.co.il/destinations/rome …   explicit URLs
//   node tools/indexnow.js --since 2026-12-11    sitemap entries with lastmod on/after a date
//   node tools/indexnow.js --all                 every URL in the live sitemap
//   add --dry to print the list without sending
//
// Only changed pages should be sent: engines throttle sites that resubmit everything.
const KEY = 'f2dc014026e15ba835a925c9868c5370';
const HOST = 'tripmaker.co.il';
const SITE = `https://${HOST}`;

async function sitemapUrls() {
  // a query string skips the edge copies (Cloudflare keeps /sitemap.xml for up to an hour,
  // and a stale copy made an earlier run miss the pages added by the push it ran for)
  const res = await fetch(`${SITE}/sitemap.xml?fresh=${Date.now()}`);
  if (!res.ok) throw new Error(`sitemap: HTTP ${res.status}`);
  const xml = await res.text();
  return [...xml.matchAll(/<url><loc>([^<]+)<\/loc>(?:<lastmod>([^<]+)<\/lastmod>)?/g)].map((m) => ({ loc: m[1], lastmod: m[2] || '' }));
}

async function main() {
  const args = process.argv.slice(2);
  const dry = args.includes('--dry');
  let urls = args.filter((a) => a.startsWith('https://'));
  const sinceAt = args.indexOf('--since');
  if (sinceAt >= 0) {
    const since = args[sinceAt + 1];
    urls = (await sitemapUrls()).filter((u) => u.lastmod && u.lastmod >= since).map((u) => u.loc);
  } else if (args.includes('--all')) {
    urls = (await sitemapUrls()).map((u) => u.loc);
  }
  urls = [...new Set(urls)].filter((u) => u.startsWith(`${SITE}/`));
  if (!urls.length) { console.log('indexnow: nothing to send'); return; }
  console.log(`indexnow: ${urls.length} URL(s)\n  ${urls.join('\n  ')}`);
  if (dry) return;

  // the engines check the key file before they believe us — make sure it is live first
  const keyRes = await fetch(`${SITE}/${KEY}.txt`);
  const keyBody = keyRes.ok ? (await keyRes.text()).trim() : '';
  if (keyBody !== KEY) throw new Error(`key file not live yet (HTTP ${keyRes.status})`);

  const res = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: HOST, key: KEY, keyLocation: `${SITE}/${KEY}.txt`, urlList: urls }),
  });
  // 200 = received, 202 = received and the key is still being checked; both are fine
  console.log(`indexnow: HTTP ${res.status} ${res.statusText}`);
  if (res.status !== 200 && res.status !== 202) {
    console.log(await res.text().catch(() => ''));
    process.exit(1);
  }
}

main().catch((err) => { console.error(`indexnow: ${err.message}`); process.exit(1); });
