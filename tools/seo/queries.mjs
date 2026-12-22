#!/usr/bin/env node
// Where the site stands per search query: Search Console rows → PostHog events.
// Run by .github/workflows/seo-index.yml after gsc.mjs, on the daily run.
//
// Why PostHog and not the seo-status branch: this repo and its Actions logs are public,
// and the words people find us by are not something to publish. So nothing here prints a
// query; the log holds counts only.
//
// Two events, one per Search Console row and day (finished days only):
//   seo_query  day, query, page, clicks, impressions, position
//   seo_page   day, page, clicks, impressions, position  (Google leaves rare queries out
//              of the first list for privacy, so only this one adds up to the real totals)
// The id is one per page: a burst under a single id goes to PostHog's slow lane.
// Every run re-sends the last days: the uuid is made from the row's own key, so read with
// one row per uuid (argMax(…, timestamp) or LIMIT 1 BY uuid). Average position over days
// is weighted: sum(position * impressions) / sum(impressions).
import crypto from 'node:crypto';

const env = process.env;
const SITE_URL = (env.SITE_URL || '').replace(/\/?$/, '/');
const TOKEN = env.GOOGLE_TOKEN || '';
const DAYS = Math.min(480, Math.max(1, Number(env.QUERY_DAYS || 7)));
if (!TOKEN) { console.log('no Google access: queries skipped'); process.exit(0); }

const day = (d) => d.toISOString().slice(0, 10);
const back = (n) => day(new Date(Date.now() - n * 864e5));
const range = { startDate: back(2 + DAYS), endDate: back(3) };

async function json(url, opts = {}) {
  for (let i = 1; ; i++) {
    const r = await fetch(url, { ...opts, signal: AbortSignal.timeout(30000) }).catch((e) => ({ ok: false, status: 0, text: async () => String(e) }));
    if (r.ok) return r.json();
    if (i === 3) throw new Error(`${new URL(url).host}: HTTP ${r.status} ${(await r.text()).slice(0, 200)}`);
    await new Promise((s) => setTimeout(s, 4000 * i));
  }
}

const property = encodeURIComponent(SITE_URL);
async function rows(dimensions) {
  const out = [];
  for (let startRow = 0; ; startRow += 25000) {
    const r = await json(`https://www.googleapis.com/webmasters/v3/sites/${property}/searchAnalytics/query`, {
      method: 'POST',
      headers: { authorization: `Bearer ${TOKEN}`, 'content-type': 'application/json' },
      body: JSON.stringify({ ...range, dimensions, type: 'web', rowLimit: 25000, startRow }),
    });
    out.push(...(r.rows || []));
    if ((r.rows || []).length < 25000) return out;
  }
}

function uuid(key) {
  const h = crypto.createHash('sha1').update(`tripmaker-seo:${key}`).digest('hex');
  const variant = ((parseInt(h[16], 16) & 3) | 8).toString(16);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-${variant}${h.slice(17, 20)}-${h.slice(20, 32)}`;
}
const event = (name, r, props) => ({
  event: name,
  uuid: uuid([name, ...r.keys].join('|')),
  timestamp: `${r.keys[0]}T12:00:00Z`,
  properties: {
    distinct_id: `seo-bot:${props.page}`, $process_person_profile: false, $geoip_disable: true,
    day: r.keys[0], clicks: r.clicks, impressions: r.impressions, position: Math.round(r.position * 10) / 10, ...props,
  },
});
const path = (u) => u.replace(SITE_URL, '/');

const [byQuery, byPage] = [await rows(['date', 'query', 'page']), await rows(['date', 'page'])];
const events = [
  ...byQuery.map((r) => event('seo_query', r, { query: r.keys[1], page: path(r.keys[2]) })),
  ...byPage.map((r) => event('seo_page', r, { page: path(r.keys[1]) })),
];

// the same public client key the site hands to every browser (routes/analytics.js)
const ph = await json(`${SITE_URL}api/analytics/config`);
if (!ph.enabled) throw new Error('PostHog is off on the site, so the queries have nowhere to go');
for (let i = 0; i < events.length; i += 500) {
  await json(`${ph.host}/batch/`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ api_key: ph.key, batch: events.slice(i, i + 500) }),
  });
}
console.log(`${range.startDate}..${range.endDate}: ${byQuery.length} query rows and ${byPage.length} page rows sent to PostHog`);
