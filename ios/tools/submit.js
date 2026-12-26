// Sends the version being prepared to App Review, as its page stands: only by hand, from
// app-store-page.yml with "submit". It answers no question for the owner: if the build's
// encryption question or the app's content rights are still open, it stops and says so, and
// whatever Apple still wants is printed as Apple says it. The log is public: no id is printed.
//   KEY_ID, ISSUER_ID, KEY_FILE in the environment
const crypto = require('crypto');
const fs = require('fs');

const BUNDLE = 'il.co.tripmaker.app';
const EDITABLE = ['READY_FOR_REVIEW', 'PREPARE_FOR_SUBMISSION', 'DEVELOPER_REJECTED', 'REJECTED', 'METADATA_REJECTED', 'INVALID_BINARY'];
const stop = (why) => { console.log(`::error::${why}`); process.exit(1); };
const b64 = (x) => Buffer.from(typeof x === 'string' ? x : JSON.stringify(x)).toString('base64url');
function token() {
  const now = Math.floor(Date.now() / 1000);
  const body = `${b64({ alg: 'ES256', kid: process.env.KEY_ID, typ: 'JWT' })}.${b64({ iss: process.env.ISSUER_ID, iat: now, exp: now + 600, aud: 'appstoreconnect-v1' })}`;
  return `${body}.${crypto.sign('sha256', Buffer.from(body), { key: fs.readFileSync(process.env.KEY_FILE), dsaEncoding: 'ieee-p1363' }).toString('base64url')}`;
}
async function api(method, p, body) {
  const r = await fetch(`https://api.appstoreconnect.apple.com/v1/${p}`, {
    method, headers: { Authorization: `Bearer ${token()}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(60000),
  });
  if (!r.ok) {
    const e = await r.json().catch(() => ({}));
    stop(`${method} ${p.split('?')[0].replace(/\/[0-9a-f-]{6,}/gi, '/…')}: Apple answered ${r.status}:\n${(e.errors || []).map((x) => `- ${x.title || ''}: ${x.detail || ''}${x.meta && x.meta.associatedErrors ? ` ${JSON.stringify(x.meta.associatedErrors)}` : ''}`).join('\n')}`);
  }
  return r.status === 204 ? null : r.json();
}

(async () => {
  const app = (await api('GET', `apps?filter[bundleId]=${BUNDLE}&fields[apps]=bundleId,contentRightsDeclaration`)).data.find((a) => a.attributes.bundleId === BUNDLE);
  if (!app) stop(`This team has no app ${BUNDLE}`);
  const versions = (await api('GET', `apps/${app.id}/appStoreVersions?filter[platform]=IOS&limit=20&fields[appStoreVersions]=versionString,appStoreState,releaseType`)).data;
  console.error(`Versions: ${versions.map((v) => `${v.attributes.versionString} (${v.attributes.appStoreState})`).join(', ')}`);
  const v = versions.find((x) => EDITABLE.includes(x.attributes.appStoreState));
  if (!v) stop('No version is waiting to be sent: it may be under review already');
  const build = await api('GET', `appStoreVersions/${v.id}/build?fields[builds]=version,usesNonExemptEncryption,processingState`);
  if (!build || !build.data) stop('The version has no build');
  const b = build.data.attributes;
  console.error(`Version ${v.attributes.versionString}, build ${b.version} (${b.processingState}), release ${v.attributes.releaseType}`);
  const open = [];
  if (b.usesNonExemptEncryption === null || b.usesNonExemptEncryption === undefined) open.push(`build ${b.version}: the export compliance (encryption) question`);
  if (!app.attributes.contentRightsDeclaration) open.push('the app: the content rights question (App Information, Content Rights)');
  else console.error(`Content rights: ${app.attributes.contentRightsDeclaration}`);
  if (open.length) stop(`Not sent: these questions are the owner's to answer first: ${open.join('; ')}`);

  // a submission that was started and not sent is used again, not doubled
  const subs = (await api('GET', `reviewSubmissions?filter[app]=${app.id}&filter[platform]=IOS&filter[state]=READY_FOR_REVIEW&fields[reviewSubmissions]=state&include=items`)).data;
  let sub = subs[0];
  if (!sub) sub = (await api('POST', 'reviewSubmissions', { data: { type: 'reviewSubmissions', attributes: { platform: 'IOS' }, relationships: { app: { data: { type: 'apps', id: app.id } } } } })).data;
  const items = (await api('GET', `reviewSubmissions/${sub.id}/items?include=appStoreVersion&fields[reviewSubmissionItems]=state,appStoreVersion`)).data;
  if (!items.some((i) => i.relationships && i.relationships.appStoreVersion && i.relationships.appStoreVersion.data && i.relationships.appStoreVersion.data.id === v.id)) {
    await api('POST', 'reviewSubmissionItems', { data: { type: 'reviewSubmissionItems', relationships: { reviewSubmission: { data: { type: 'reviewSubmissions', id: sub.id } }, appStoreVersion: { data: { type: 'appStoreVersions', id: v.id } } } } });
  }
  // an in-app event riding along whose dates have passed cannot be reviewed, and stops the whole
  // submission: it is taken off this submission (the event itself stays as it is)
  const all = (await api('GET', `reviewSubmissions/${sub.id}/items?include=appEvent&fields[appEvents]=referenceName,territorySchedules&limit=50`));
  for (const it of all.data) {
    const ev = it.relationships && it.relationships.appEvent && it.relationships.appEvent.data;
    if (!ev) continue;
    const e = (all.included || []).find((x) => x.type === 'appEvents' && x.id === ev.id);
    const starts = ((e && e.attributes.territorySchedules) || []).map((t) => Date.parse(t.publishStart || 0));
    if (starts.length && starts.every((t) => t > Date.now())) { console.error(`In-app event "${e ? e.attributes.referenceName : '?'}" stays in the submission`); continue; }
    await api('DELETE', `reviewSubmissionItems/${it.id}`);
    console.error(`In-app event "${e ? e.attributes.referenceName : '?'}": its publish date has passed, which Apple refuses; taken off this submission (the event itself is kept)`);
  }
  await api('PATCH', `reviewSubmissions/${sub.id}`, { data: { type: 'reviewSubmissions', id: sub.id, attributes: { submitted: true } } });
  const s = (await api('GET', `reviewSubmissions/${sub.id}?fields[reviewSubmissions]=state,submittedDate`)).data.attributes;
  const now = (await api('GET', `appStoreVersions/${v.id}?fields[appStoreVersions]=appStoreState,appVersionState`)).data.attributes;
  console.error(`Sent: submission ${s.state} at ${s.submittedDate}; version ${v.attributes.versionString} now ${now.appStoreState}${now.appVersionState ? ` / ${now.appVersionState}` : ''}`);
})().catch((e) => stop(`Could not talk to App Store Connect: ${e.name} ${e.message}`));
