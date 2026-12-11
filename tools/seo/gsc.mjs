#!/usr/bin/env node
// Google + Bing indexing for one site, run by .github/workflows/seo-index.yml.
// Kept byte-identical in ofir6868/tripi (tools/seo/) and ofir6868/practik-law (scripts/seo/).
//
// What one run does:
//   1. IndexNow (Bing, Yandex, Seznam…), only when INDEXNOW_KEY is set: every sitemap URL
//      that is new or has a new <lastmod> is sent once. Both sites currently leave this to
//      their own indexnow.yml, so the key is empty there.
//   2. Google, when the workflow got an access token (keyless: GitHub OIDC → Workload
//      Identity Federation → the seo-bot service account, see tools/seo/google-setup.sh):
//      a. The service account proves it owns SITE_URL by itself (Site Verification API,
//         FILE method): it asks Google for a token file, commits it to the public dir,
//         waits for the deploy to serve it and verifies. Nobody touches Search Console.
//      b. Submits the sitemap (Search Console API) and reads back what Google says about it.
//      c. Daily runs only: URL Inspection on up to INSPECT_MAX sitemap URLs (never checked
//         first, then not-indexed ones), and clicks/impressions for the last 7 days.
//      d. INDEXING_API=on only: URL_UPDATED to Google's Indexing API for new/changed URLs.
//         Off by default: Google documents that API for job-posting and livestream pages.
//   3. Writes STATE_DIR/state.json and STATE_DIR/status.md (the workflow keeps them on the
//      seo-status branch, where the morning brief reads status.md) and the job summary.
//
// Exits 1 only when Google access is set up and something that should work broke, so a
// red run (and GitHub's mail) means something real.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const env = process.env;
const SITE_URL = (env.SITE_URL || '').replace(/\/?$/, '/');
if (!/^https:\/\//.test(SITE_URL)) { console.error('SITE_URL must be https://…/'); process.exit(2); }
const HOST = new URL(SITE_URL).host;
const SITEMAP_URL = env.SITEMAP_URL || `${SITE_URL}sitemap.xml`;
const PUBLIC_DIR = env.PUBLIC_DIR || 'public';
const INDEXNOW_KEY = env.INDEXNOW_KEY || '';
const INDEXING_API = (env.INDEXING_API || 'off') === 'on';
const MODE = env.MODE === 'push' ? 'push' : 'daily';
const TOKEN = env.GOOGLE_TOKEN || '';
const STATE_DIR = env.STATE_DIR || 'seo-state';
const INSPECT_MAX = Number(env.INSPECT_MAX || 60);
const INDEXING_MAX = Number(env.INDEXING_MAX || 100);
const RUN_URL = env.GITHUB_RUN_ID
  ? `${env.GITHUB_SERVER_URL}/${env.GITHUB_REPOSITORY}/actions/runs/${env.GITHUB_RUN_ID}` : '';

const now = new Date();
const iso = now.toISOString();
const day = (d) => d.toISOString().slice(0, 10);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const problems = []; // real breakage → exit 1
const notes = [];    // worth knowing, not a failure

// ---------------------------------------------------------------------------- state
fs.mkdirSync(STATE_DIR, { recursive: true });
const STATE_FILE = path.join(STATE_DIR, 'state.json');
let state = {};
try { state = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8')); } catch { /* first run */ }
state.urls ||= {};
state.google ||= {};

// ---------------------------------------------------------------------------- http
async function http(url, { method = 'GET', body, auth = false, timeout = 30000 } = {}) {
  const headers = { 'user-agent': 'seo-bot (GitHub Actions; +https://github.com/ofir6868)' };
  if (body !== undefined) headers['content-type'] = 'application/json';
  if (auth) headers.authorization = `Bearer ${TOKEN}`;
  for (let attempt = 1; ; attempt++) {
    let res, text;
    try {
      res = await fetch(url, {
        method, headers, body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(timeout), redirect: 'follow',
      });
      text = await res.text();
    } catch (e) {
      if (attempt < 3) { await sleep(3000 * attempt); continue; }
      return { status: 0, text: String(e.message || e), json: null };
    }
    if ((res.status === 429 || res.status >= 500) && attempt < 3) { await sleep(5000 * attempt); continue; }
    let json = null;
    try { json = JSON.parse(text); } catch { /* not json */ }
    return { status: res.status, text, json };
  }
}
const gErr = (r) => (r.json && r.json.error && r.json.error.message) || r.text.slice(0, 200);

// ---------------------------------------------------------------------------- sitemap
async function readSitemap(url, depth = 0) {
  const r = await http(url);
  if (r.status !== 200) throw new Error(`sitemap ${url} answered HTTP ${r.status}`);
  const xml = r.text;
  if (/<sitemapindex/i.test(xml) && depth < 2) {
    const out = [];
    for (const m of xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)) out.push(...await readSitemap(m[1], depth + 1));
    return out;
  }
  const out = [];
  for (const m of xml.matchAll(/<url>([\s\S]*?)<\/url>/gi)) {
    const loc = (m[1].match(/<loc>\s*([^<\s]+)\s*<\/loc>/i) || [])[1];
    const lastmod = (m[1].match(/<lastmod>\s*([^<\s]+)\s*<\/lastmod>/i) || [])[1] || '';
    if (loc) out.push({ url: loc.replace(/&amp;/g, '&'), lastmod });
  }
  return out;
}

// ---------------------------------------------------------------------------- git (verification file)
function git(...args) { return execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim(); }
function commitToMain(file, message) {
  git('config', 'user.name', 'seo-bot');
  git('config', 'user.email', '41898282+github-actions[bot]@users.noreply.github.com');
  git('add', file);
  git('commit', '-m', message);
  for (let i = 1; i <= 5; i++) {
    try { git('pull', '--rebase', '--quiet', 'origin', 'main'); git('push', '--quiet', 'origin', 'HEAD:main'); return true; }
    catch (e) { if (i === 5) throw e; execFileSync('sleep', [String(5 * i)]); }
  }
  return false;
}
// 'served', 'blocked' (the site turns this runner away, as Cloudflare does for
// practik.co.il — Googlebot still gets through) or 'missing'
async function waitServed(url, mustContain, minutes) {
  const until = Date.now() + minutes * 60000;
  let blocked = 0;
  while (Date.now() < until) {
    const r = await http(`${url}${url.includes('?') ? '&' : '?'}t=${Date.now()}`, { timeout: 15000 });
    if (r.status === 200 && (!mustContain || r.text.includes(mustContain))) return 'served';
    if (r.status === 403 && ++blocked >= 3) return 'blocked';
    await sleep(20000);
  }
  return 'missing';
}

// ---------------------------------------------------------------------------- google
const SV = 'https://www.googleapis.com/siteVerification/v1';
const WM = 'https://www.googleapis.com/webmasters/v3';
const enc = encodeURIComponent;

async function ensureVerified() {
  const list = await http(`${SV}/webResource`, { auth: true });
  if (list.status !== 200) { problems.push(`Site Verification list: HTTP ${list.status} ${gErr(list)}`); return false; }
  const owned = (list.json.items || []).some((it) =>
    (it.site.type === 'SITE' && it.site.identifier.replace(/\/?$/, '/') === SITE_URL) ||
    (it.site.type === 'INET_DOMAIN' && it.site.identifier === HOST));
  if (owned) return true;

  const site = { type: 'SITE', identifier: SITE_URL };
  const tok = await http(`${SV}/token`, { method: 'POST', auth: true, body: { verificationMethod: 'FILE', site } });
  if (tok.status !== 200 || !tok.json.token) { problems.push(`verification token: HTTP ${tok.status} ${gErr(tok)}`); return false; }
  const name = path.basename(tok.json.token);
  const content = `google-site-verification: ${name}`;
  const file = path.join(PUBLIC_DIR, name);
  const fresh = !fs.existsSync(file) || !fs.readFileSync(file, 'utf8').includes(content);
  if (fresh) {
    fs.writeFileSync(file, `${content}\n`);
    commitToMain(file, `SEO: Google site-verification file for the seo-bot service account\n\nWritten by .github/workflows/seo-index.yml. Keep it: removing it un-verifies the bot.`);
    console.log(`committed ${file}; waiting for the deploy to serve it`);
    const seen = await waitServed(`${SITE_URL}${name}`, content, 15);
    if (seen === 'missing') { notes.push(`verification file ${name} is not served yet; the next run retries`); return false; }
    if (seen === 'blocked') await sleep(5 * 60000); // can't watch the deploy: give it time
  }
  const ins = await http(`${SV}/webResource?verificationMethod=FILE`, { method: 'POST', auth: true, body: { site } });
  if (ins.status !== 200) {
    const msg = `verification: HTTP ${ins.status} ${gErr(ins)}`;
    if (fresh) notes.push(`${msg} (file just deployed; the next run retries)`); else problems.push(msg);
    return false;
  }
  notes.push(`verified the service account as owner of ${SITE_URL}`);
  return true;
}

async function pickProperty() {
  // make sure the verified URL-prefix property is in the bot's own Search Console list
  const add = await http(`${WM}/sites/${enc(SITE_URL)}`, { method: 'PUT', auth: true });
  if (add.status >= 300) notes.push(`adding ${SITE_URL} to Search Console: HTTP ${add.status} ${gErr(add)}`);
  const r = await http(`${WM}/sites`, { auth: true });
  if (r.status !== 200) { problems.push(`Search Console sites: HTTP ${r.status} ${gErr(r)}`); return null; }
  const ok = (e) => ['siteOwner', 'siteFullUser'].includes(e.permissionLevel);
  const entries = r.json.siteEntry || [];
  const dom = entries.find((e) => e.siteUrl === `sc-domain:${HOST}` && ok(e));
  const pre = entries.find((e) => e.siteUrl.replace(/\/?$/, '/') === SITE_URL && ok(e));
  const pick = dom || pre;
  if (!pick) { problems.push(`no Search Console property for ${HOST} the bot may use (it sees: ${entries.map((e) => `${e.siteUrl}=${e.permissionLevel}`).join(', ') || 'none'})`); return null; }
  return pick;
}

async function submitSitemap(site) {
  const p = `${WM}/sites/${enc(site)}/sitemaps/${enc(SITEMAP_URL)}`;
  const put = await http(p, { method: 'PUT', auth: true });
  if (put.status >= 300) { problems.push(`sitemap submit: HTTP ${put.status} ${gErr(put)}`); return null; }
  const get = await http(p, { auth: true });
  if (get.status !== 200) { notes.push(`sitemap status: HTTP ${get.status} ${gErr(get)}`); return null; }
  const s = get.json;
  return {
    submitted: s.lastSubmitted || '', downloaded: s.lastDownloaded || '', pending: !!s.isPending,
    errors: Number(s.errors || 0), warnings: Number(s.warnings || 0),
    contents: (s.contents || []).map((c) => ({ type: c.type, submitted: Number(c.submitted || 0), indexed: c.indexed === undefined ? null : Number(c.indexed) })),
  };
}

async function inspect(site, urls) {
  let done = 0;
  for (const url of urls) {
    const r = await http('https://searchconsole.googleapis.com/v1/urlInspection/index:inspect', {
      method: 'POST', auth: true, body: { inspectionUrl: url, siteUrl: site, languageCode: 'en' },
    });
    if (r.status === 429) { notes.push('URL Inspection quota reached for today'); break; }
    if (r.status !== 200) { notes.push(`inspect ${url}: HTTP ${r.status} ${gErr(r)}`); if (r.status === 403) break; continue; }
    const x = (r.json.inspectionResult || {}).indexStatusResult || {};
    state.urls[url] = {
      ...state.urls[url],
      checkedAt: iso, verdict: x.verdict || 'UNKNOWN', coverage: x.coverageState || '',
      lastCrawl: x.lastCrawlTime || '', robots: x.robotsTxtState || '', fetch: x.pageFetchState || '',
      googleCanonical: x.googleCanonical && x.googleCanonical !== url ? x.googleCanonical : '',
    };
    done++;
    await sleep(250);
  }
  return done;
}

async function searchTotals(site) {
  const end = new Date(now.getTime() - 3 * 864e5);
  const range = (back) => {
    const e = new Date(end.getTime() - back * 864e5);
    return { startDate: day(new Date(e.getTime() - 6 * 864e5)), endDate: day(e) };
  };
  const q = async (rg) => {
    const r = await http(`${WM}/sites/${enc(site)}/searchAnalytics/query`, { method: 'POST', auth: true, body: { ...rg, type: 'web' } });
    if (r.status !== 200) return null;
    const row = (r.json.rows || [])[0] || { clicks: 0, impressions: 0 };
    return { ...rg, clicks: row.clicks, impressions: row.impressions };
  };
  return { last: await q(range(0)), prev: await q(range(7)) };
}

async function indexingApi(urls) {
  let sent = 0;
  for (const url of urls.slice(0, INDEXING_MAX)) {
    const r = await http('https://indexing.googleapis.com/v3/urlNotifications:publish', {
      method: 'POST', auth: true, body: { url, type: 'URL_UPDATED' },
    });
    if (r.status === 200) { state.urls[url].googleNotifiedAt = iso; sent++; continue; }
    notes.push(`Indexing API ${url}: HTTP ${r.status} ${gErr(r)}`);
    if (r.status === 403 || r.status === 429) break;
  }
  return sent;
}

// ---------------------------------------------------------------------------- indexnow
async function indexNow(urls) {
  if (!INDEXNOW_KEY || !urls.length) return { sent: 0, status: null };
  const r = await http('https://api.indexnow.org/indexnow', {
    method: 'POST',
    body: { host: HOST, key: INDEXNOW_KEY, keyLocation: `${SITE_URL}${INDEXNOW_KEY}.txt`, urlList: urls.slice(0, 10000) },
  });
  if (r.status === 200 || r.status === 202) {
    for (const u of urls) state.urls[u].indexnowAt = iso;
    return { sent: urls.length, status: r.status };
  }
  notes.push(`IndexNow answered HTTP ${r.status} ${r.text.slice(0, 120)}`);
  return { sent: 0, status: r.status };
}

// ---------------------------------------------------------------------------- main
const run = { mode: MODE, at: iso, url: RUN_URL };
let entries = [];
try { entries = await readSitemap(SITEMAP_URL); } catch (e) {
  // a site behind Cloudflare may turn the runner away; the checkout has the same file
  const local = env.SITEMAP_FILE && fs.existsSync(env.SITEMAP_FILE) ? fs.readFileSync(env.SITEMAP_FILE, 'utf8') : '';
  if (local) {
    for (const m of local.matchAll(/<url>([\s\S]*?)<\/url>/gi)) {
      const loc = (m[1].match(/<loc>\s*([^<\s]+)\s*<\/loc>/i) || [])[1];
      const lastmod = (m[1].match(/<lastmod>\s*([^<\s]+)\s*<\/lastmod>/i) || [])[1] || '';
      if (loc) entries.push({ url: loc.replace(/&amp;/g, '&'), lastmod });
    }
    notes.push(`read the sitemap from ${env.SITEMAP_FILE} (${String(e.message || e)})`);
  } else problems.push(String(e.message || e));
}
const inSitemap = new Set(entries.map((e) => e.url));
for (const { url, lastmod } of entries) {
  const s = state.urls[url];
  if (!s) state.urls[url] = { firstSeen: iso, lastmod, changed: true };
  else if (lastmod && s.lastmod !== lastmod) Object.assign(s, { lastmod, changed: true });
}
for (const u of Object.keys(state.urls)) if (!inSitemap.has(u) && entries.length) delete state.urls[u];
const changed = entries.map((e) => e.url).filter((u) => state.urls[u].changed);

const inow = await indexNow(changed);
run.indexnow = inow;

if (TOKEN) {
  const verified = await ensureVerified();
  state.google.verified = verified;
  // a property he added the bot to by hand (or a domain property) works even before
  // the bot's own verification has gone through, so look either way
  const prop = await pickProperty();
  if (prop) {
    state.google.property = prop.siteUrl;
    state.google.permission = prop.permissionLevel;
    const sm = await submitSitemap(prop.siteUrl);
    if (sm) state.google.sitemap = { ...sm, checkedAt: iso };
    if (INDEXING_API) run.indexingApi = await indexingApi(changed);
    if (MODE === 'daily') {
      const urls = entries.map((e) => e.url);
      const stale = (u, days) => !state.urls[u].checkedAt || (now - new Date(state.urls[u].checkedAt)) > days * 864e5;
      const order = [
        ...urls.filter((u) => !state.urls[u].checkedAt),
        ...urls.filter((u) => state.urls[u].checkedAt && state.urls[u].verdict !== 'PASS' && stale(u, 2)),
        ...urls.filter((u) => state.urls[u].verdict === 'PASS' && stale(u, 7))
          .sort((a, b) => String(state.urls[a].checkedAt).localeCompare(String(state.urls[b].checkedAt))),
      ];
      run.inspected = await inspect(prop.siteUrl, [...new Set(order)].slice(0, INSPECT_MAX));
      const t = await searchTotals(prop.siteUrl);
      if (t.last) state.google.search = { ...t, checkedAt: iso };
    }
  }
} else {
  notes.push('Google access is not set up yet (tools/seo/google-setup.sh), so Google was skipped');
}
// a URL stays "changed" until IndexNow took it, so a failed send is retried next run
for (const u of changed) if (!INDEXNOW_KEY || state.urls[u].indexnowAt === iso) state.urls[u].changed = false;
state.lastRun = run;
fs.writeFileSync(STATE_FILE, `${JSON.stringify(state, null, 1)}\n`);

// ---------------------------------------------------------------------------- status.md
const all = entries.map((e) => e.url);
const count = (v) => all.filter((u) => state.urls[u].verdict === v).length;
const unchecked = all.filter((u) => !state.urls[u].checkedAt).length;
const notIndexed = all.filter((u) => state.urls[u].checkedAt && state.urls[u].verdict !== 'PASS');
const g = state.google;
const L = [];
L.push(`# ${HOST}: indexing status`, '');
L.push(`Updated ${iso.slice(0, 16)}Z (${MODE} run${RUN_URL ? `, ${RUN_URL}` : ''}).`, '');
L.push(`- Sitemap: ${all.length} URLs, ${changed.length} new or changed this run.`);
if (INDEXNOW_KEY) L.push(`- IndexNow (Bing etc.): ${inow.sent ? `sent ${inow.sent} (HTTP ${inow.status})` : inow.status ? `failed (HTTP ${inow.status})` : 'nothing new to send'}.`);
if (TOKEN) {
  L.push(`- Google property: ${g.property || 'none'} (${g.permission || '-'}), bot verified as owner: ${g.verified ? 'yes' : 'no'}.`);
  if (g.sitemap) {
    const c = g.sitemap.contents.map((x) => `${x.type} submitted ${x.submitted}${x.indexed === null ? '' : `, indexed ${x.indexed}`}`).join('; ');
    L.push(`- Google sitemap: submitted ${g.sitemap.submitted.slice(0, 10) || '-'}, last read by Google ${g.sitemap.downloaded.slice(0, 10) || 'not yet'}${g.sitemap.pending ? ' (pending)' : ''}, errors ${g.sitemap.errors}, warnings ${g.sitemap.warnings}${c ? `; ${c}` : ''}.`);
  }
  L.push(`- Google index (URL Inspection): indexed ${count('PASS')}, not indexed ${notIndexed.length}, not checked yet ${unchecked}${run.inspected !== undefined ? ` (checked ${run.inspected} this run)` : ''}.`);
  if (g.search && g.search.last) {
    const s = g.search;
    L.push(`- Google search ${s.last.startDate}..${s.last.endDate}: clicks ${s.last.clicks}, impressions ${s.last.impressions}${s.prev ? ` (week before: ${s.prev.clicks} / ${s.prev.impressions})` : ''}.`);
  }
  L.push(`- Google Indexing API: ${INDEXING_API ? `sent ${run.indexingApi || 0}` : 'off'}.`);
} else {
  L.push('- Google: not connected yet.');
}
if (notIndexed.length) {
  L.push('', '## Not indexed', '');
  for (const u of notIndexed.slice(0, 25)) {
    const s = state.urls[u];
    L.push(`- ${u.replace(SITE_URL, '/')}: ${s.coverage || s.verdict}${s.lastCrawl ? `, last crawl ${s.lastCrawl.slice(0, 10)}` : ''}${s.googleCanonical ? `, Google picked ${s.googleCanonical}` : ''}`);
  }
  if (notIndexed.length > 25) L.push(`- …and ${notIndexed.length - 25} more (state.json)`);
}
if (problems.length || notes.length) {
  L.push('', '## Notes', '');
  for (const p of problems) L.push(`- PROBLEM: ${p}`);
  for (const n of notes) L.push(`- ${n}`);
}
const md = `${L.join('\n')}\n`;
fs.writeFileSync(path.join(STATE_DIR, 'status.md'), md);
if (env.GITHUB_STEP_SUMMARY) fs.appendFileSync(env.GITHUB_STEP_SUMMARY, md);
console.log(md);
for (const p of problems) console.log(`::error::${p}`);
for (const n of notes) console.log(`::notice::${n}`);
process.exit(problems.length && TOKEN ? 1 : 0);
