// Puts the pictures in ios/AppStore/screenshots on the App Store page of the version that is
// being prepared, in every language it has, as the 6.9-inch iPhone set (Apple scales it down
// for the smaller iPhones). It never submits anything to App Review.
// A set that already has pictures is left as it is, unless REPLACE=yes.
// The log is public: no key, id or name is printed.
//   KEY_ID, ISSUER_ID, KEY_FILE in the environment
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const BUNDLE = 'il.co.tripmaker.app';
const DIR = path.join(__dirname, '..', 'AppStore', 'screenshots');
const TYPE = 'APP_IPHONE_67'; // 1320x2868, the 6.9-inch display
const EDITABLE = ['PREPARE_FOR_SUBMISSION', 'DEVELOPER_REJECTED', 'REJECTED', 'METADATA_REJECTED', 'INVALID_BINARY'];
const stop = (why) => { console.log(`::error::${why}`); process.exit(1); };
const b64 = (x) => Buffer.from(typeof x === 'string' ? x : JSON.stringify(x)).toString('base64url');

function token() {
  const now = Math.floor(Date.now() / 1000);
  const body = `${b64({ alg: 'ES256', kid: process.env.KEY_ID, typ: 'JWT' })}.${b64({ iss: process.env.ISSUER_ID, iat: now, exp: now + 600, aud: 'appstoreconnect-v1' })}`;
  return `${body}.${crypto.sign('sha256', Buffer.from(body), { key: fs.readFileSync(process.env.KEY_FILE), dsaEncoding: 'ieee-p1363' }).toString('base64url')}`;
}
async function api(method, p, body) {
  const r = await fetch(`https://api.appstoreconnect.apple.com/v1/${p}`, {
    method,
    headers: { Authorization: `Bearer ${token()}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(60000),
  });
  if (r.status === 401) stop('Apple does not accept the key');
  if (!r.ok) {
    const e = await r.json().catch(() => ({}));
    stop(`${method} ${p.split('?')[0].replace(/\/[0-9a-f-]{6,}/gi, '/…')}: ${r.status} ${(e.errors || []).map((x) => x.detail || x.title).join('; ')}`);
  }
  return r.status === 204 ? null : r.json();
}
const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));

async function upload(set, file) {
  const bytes = fs.readFileSync(path.join(DIR, file));
  const made = await api('POST', 'appScreenshots', {
    data: { type: 'appScreenshots', attributes: { fileName: file, fileSize: bytes.length }, relationships: { appScreenshotSet: { data: { type: 'appScreenshotSets', id: set } } } },
  });
  const id = made.data.id;
  for (const op of made.data.attributes.uploadOperations) {
    const headers = Object.fromEntries((op.requestHeaders || []).map((h) => [h.name, h.value]));
    const r = await fetch(op.url, { method: op.method, headers, body: bytes.subarray(op.offset, op.offset + op.length), signal: AbortSignal.timeout(120000) });
    if (!r.ok) stop(`Apple's storage did not take part of ${file}: ${r.status}`);
  }
  await api('PATCH', `appScreenshots/${id}`, {
    data: { type: 'appScreenshots', id, attributes: { uploaded: true, sourceFileChecksum: crypto.createHash('md5').update(bytes).digest('hex') } },
  });
  return id;
}

(async () => {
  const files = fs.readdirSync(DIR).filter((f) => /\.(png|jpe?g)$/i.test(f)).sort();
  if (!files.length || files.length > 10) stop(`There have to be 1 to 10 pictures in ios/AppStore/screenshots, there are ${files.length}`);
  const app = (await api('GET', `apps?filter[bundleId]=${BUNDLE}&fields[apps]=bundleId`)).data.find((a) => a.attributes.bundleId === BUNDLE);
  if (!app) stop(`This team has no app ${BUNDLE}`);
  const versions = (await api('GET', `apps/${app.id}/appStoreVersions?filter[platform]=IOS&limit=20&fields[appStoreVersions]=versionString,appStoreState`)).data;
  console.error(`Versions: ${versions.map((v) => `${v.attributes.versionString} (${v.attributes.appStoreState})`).join(', ') || 'none'}`);
  const version = versions.find((v) => EDITABLE.includes(v.attributes.appStoreState));
  if (!version) stop('No version is open for changes: make a new version on the app\'s page in App Store Connect first');
  const locs = (await api('GET', `appStoreVersions/${version.id}/appStoreVersionLocalizations?fields[appStoreVersionLocalizations]=locale`)).data;
  if (!locs.length) stop('The version has no language yet');
  let left = 0;
  for (const loc of locs) {
    const lang = loc.attributes.locale;
    const sets = (await api('GET', `appStoreVersionLocalizations/${loc.id}/appScreenshotSets?fields[appScreenshotSets]=screenshotDisplayType`)).data;
    let set = sets.find((s) => s.attributes.screenshotDisplayType === TYPE);
    if (!set) {
      set = (await api('POST', 'appScreenshotSets', { data: { type: 'appScreenshotSets', attributes: { screenshotDisplayType: TYPE }, relationships: { appStoreVersionLocalization: { data: { type: 'appStoreVersionLocalizations', id: loc.id } } } } })).data;
    }
    const old = (await api('GET', `appScreenshotSets/${set.id}/appScreenshots?limit=10&fields[appScreenshots]=fileName`)).data;
    if (old.length && process.env.REPLACE !== 'yes') {
      console.log(`::warning::${lang}: the 6.9-inch set already has ${old.length} pictures (${old.map((o) => o.attributes.fileName).join(', ')}); left as it is. Run again with replace to put these instead.`);
      left++;
      continue;
    }
    for (const o of old) await api('DELETE', `appScreenshots/${o.id}`);
    const ids = [];
    for (const f of files) ids.push(await upload(set.id, f));
    await api('PATCH', `appScreenshotSets/${set.id}/relationships/appScreenshots`, { data: ids.map((id) => ({ type: 'appScreenshots', id })) });
    // Apple checks each picture after the upload: wait for its answer
    for (let i = 0; i < 30; i++) {
      const now = (await api('GET', `appScreenshotSets/${set.id}/appScreenshots?limit=10&fields[appScreenshots]=fileName,assetDeliveryState`)).data;
      const states = now.map((s) => (s.attributes.assetDeliveryState || {}).state);
      const bad = now.filter((s) => (s.attributes.assetDeliveryState || {}).state === 'FAILED');
      if (bad.length) stop(`${lang}: Apple refused ${bad.map((s) => `${s.attributes.fileName} (${(s.attributes.assetDeliveryState.errors || []).map((e) => e.description || e.code).join('; ')})`).join(', ')}`);
      if (states.every((s) => s === 'COMPLETE')) { console.error(`${lang}: ${now.length} pictures in, in this order: ${now.map((s) => s.attributes.fileName).join(', ')}${old.length ? ` (instead of ${old.length} before)` : ''}`); break; }
      if (i === 29) console.log(`::warning::${lang}: Apple is still checking the pictures (${states.join(', ')})`);
      await sleep(5000);
    }
  }
  console.error(`Version ${version.attributes.versionString}: done${left ? `, ${left} language(s) left as they were` : ''}. Nothing was sent to App Review.`);
})().catch((e) => stop(`Could not talk to App Store Connect: ${e.code || e.name} ${e.message || ''}`));
