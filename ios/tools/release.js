// The approved version to the App Store: only by hand, from app-store-page.yml.
// "check release" only reads: the version's state, its build, how it is released and in
// which countries. "release" also sends Apple the release request, and only for a version
// that is Pending Developer Release. The log is public: no id is printed.
//   KEY_ID, ISSUER_ID, KEY_FILE in the environment; RELEASE=yes to release
const crypto = require('crypto');
const fs = require('fs');

const BUNDLE = 'il.co.tripmaker.app';
const stop = (why) => { console.log(`::error::${why}`); process.exit(1); };
const b64 = (x) => Buffer.from(typeof x === 'string' ? x : JSON.stringify(x)).toString('base64url');
function token() {
  const now = Math.floor(Date.now() / 1000);
  const body = `${b64({ alg: 'ES256', kid: process.env.KEY_ID, typ: 'JWT' })}.${b64({ iss: process.env.ISSUER_ID, iat: now, exp: now + 600, aud: 'appstoreconnect-v1' })}`;
  return `${body}.${crypto.sign('sha256', Buffer.from(body), { key: fs.readFileSync(process.env.KEY_FILE), dsaEncoding: 'ieee-p1363' }).toString('base64url')}`;
}
async function api(method, p, body, soft) {
  const url = p.startsWith('v2/') ? `https://api.appstoreconnect.apple.com/${p}` : `https://api.appstoreconnect.apple.com/v1/${p}`;
  const r = await fetch(url, { method, headers: { Authorization: `Bearer ${token()}`, ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(60000) });
  if (!r.ok) {
    if (soft) return null;
    const e = await r.json().catch(() => ({}));
    stop(`${method} ${p.split('?')[0].replace(/\/[0-9a-f-]{6,}/gi, '/…')}: Apple answered ${r.status}: ${(e.errors || []).map((x) => `${x.title || ''} ${x.detail || ''}`).join('; ')}`);
  }
  return r.status === 204 ? null : r.json();
}

(async () => {
  const app = (await api('GET', `apps?filter[bundleId]=${BUNDLE}&fields[apps]=bundleId`)).data.find((a) => a.attributes.bundleId === BUNDLE);
  if (!app) stop(`This team has no app ${BUNDLE}`);
  const versions = (await api('GET', `apps/${app.id}/appStoreVersions?filter[platform]=IOS&limit=20&fields[appStoreVersions]=versionString,appStoreState,appVersionState,releaseType,earliestReleaseDate`)).data;
  console.error(`Versions: ${versions.map((v) => `${v.attributes.versionString} (${v.attributes.appStoreState}${v.attributes.appVersionState ? ` / ${v.attributes.appVersionState}` : ''})`).join(', ')}`);
  const v = versions.find((x) => x.attributes.appStoreState === 'PENDING_DEVELOPER_RELEASE' || x.attributes.appVersionState === 'PENDING_DEVELOPER_RELEASE') || versions[0];
  const b = await api('GET', `appStoreVersions/${v.id}/build?fields[builds]=version,processingState,expired`, null, true);
  console.error(`Version ${v.attributes.versionString}: build ${b && b.data ? `${b.data.attributes.version} (${b.data.attributes.processingState}${b.data.attributes.expired ? ', expired' : ''})` : 'none'}, release ${v.attributes.releaseType}`);
  const a = await api('GET', `apps/${app.id}/appAvailabilityV2?fields[appAvailabilities]=availableInNewTerritories`, null, true);
  if (a && a.data) {
    const t = await api('GET', `v2/appAvailabilities/${a.data.id}/territoryAvailabilities?limit=200&fields[territoryAvailabilities]=available,contentStatuses,territory`, null, true);
    const on = t ? t.data.filter((x) => x.attributes.available) : [];
    for (const x of on) console.error(`Country entry: ${JSON.stringify({ attributes: x.attributes, relationships: x.relationships, links: undefined })}`);
    console.error(`Countries: ${on.map((x) => `${((x.relationships || {}).territory || {}).data?.id || "?"}${(x.attributes.contentStatuses || []).length ? ` (${x.attributes.contentStatuses.join(', ')})` : ''}`).join(', ') || 'none'}; new countries by themselves: ${a.data.attributes.availableInNewTerritories}`);
  } else console.error('Countries: none chosen');
  const pending = v.attributes.appStoreState === 'PENDING_DEVELOPER_RELEASE' || v.attributes.appVersionState === 'PENDING_DEVELOPER_RELEASE';
  if (process.env.RELEASE !== 'yes') { console.error(pending ? 'Ready to release: nothing was changed' : 'Not waiting for release: nothing was changed'); return; }
  if (!pending) stop(`Version ${v.attributes.versionString} is not Pending Developer Release, so it was not released`);
  await api('POST', 'appStoreVersionReleaseRequests', { data: { type: 'appStoreVersionReleaseRequests', relationships: { appStoreVersion: { data: { type: 'appStoreVersions', id: v.id } } } } });
  const now = (await api('GET', `appStoreVersions/${v.id}?fields[appStoreVersions]=appStoreState,appVersionState`)).data.attributes;
  console.error(`Released: version ${v.attributes.versionString} now ${now.appStoreState}${now.appVersionState ? ` / ${now.appVersionState}` : ''}`);
})().catch((e) => stop(`Could not talk to App Store Connect: ${e.name} ${e.message}`));
