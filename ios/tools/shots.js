// Puts the store pictures on the App Store page of the version that is being prepared, in every
// language it has: ios/AppStore/screenshots/medium (1206x2622) and large (1320x2868), the same
// eight in the order of their numbers. The set was chosen on 2026-12-24, and its screens are the app's own.
// It never submits anything to App Review.
//
// Through the App Asset Library (App Store Connect API 4.5), which replaced screenshot sets:
// a picture is uploaded once to the library, and a placement puts it on the page. So a picture
// taken off the page stays in the library, and a second run uploads nothing twice.
//
// A page that already has other pictures is left exactly as it is, unless REPLACE=yes. Then the
// old ones come off every iPhone size, so that no phone keeps showing them: sizes we have no
// picture for take ours, scaled by Apple.
// The log is public: no key or id is printed.
//   KEY_ID, ISSUER_ID, KEY_FILE in the environment
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const BUNDLE = 'il.co.tripmaker.app';
const DIR = path.join(__dirname, '..', 'AppStore', 'screenshots');
const SIZES = { medium: [1206, 2622], large: [1320, 2868] };
const KIND = 'APP_SCREENSHOT';
const WAIT = +process.env.WAIT_MS || 5000;
const EDITABLE = ['PREPARE_FOR_SUBMISSION', 'DEVELOPER_REJECTED', 'REJECTED', 'METADATA_REJECTED', 'INVALID_BINARY'];
const stop = (why) => { console.log(`::error::${why}`); process.exit(1); };
const b64 = (x) => Buffer.from(typeof x === 'string' ? x : JSON.stringify(x)).toString('base64url');

function token() {
  const now = Math.floor(Date.now() / 1000);
  const body = `${b64({ alg: 'ES256', kid: process.env.KEY_ID, typ: 'JWT' })}.${b64({ iss: process.env.ISSUER_ID, iat: now, exp: now + 600, aud: 'appstoreconnect-v1' })}`;
  return `${body}.${crypto.sign('sha256', Buffer.from(body), { key: fs.readFileSync(process.env.KEY_FILE), dsaEncoding: 'ieee-p1363' }).toString('base64url')}`;
}
async function api(method, p, body) {
  const r = await fetch(p.startsWith('https://api.appstoreconnect.apple.com/') ? p : `https://api.appstoreconnect.apple.com/v1/${p}`, {
    method,
    headers: { Authorization: `Bearer ${token()}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(60000),
  });
  if (r.status === 401) stop('Apple does not accept the key');
  if (!r.ok) {
    const e = await r.json().catch(() => ({}));
    stop(`${method} ${p.split('?')[0].replace(/^https:.*\/v1\//, '').replace(/\/[0-9a-f-]{6,}/gi, '/…')}: ${r.status} ${(e.errors || []).map((x) => x.detail || x.title).join('; ')}`);
  }
  return r.status === 204 ? null : r.json();
}
const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));

// every page of a list, with what came along with it
async function all(p) {
  const out = { data: [], included: [] };
  for (let next = p; next;) {
    const r = await api('GET', next);
    out.data.push(...r.data); out.included.push(...(r.included || []));
    next = r.links && r.links.next;
  }
  return out;
}

// width and height of a JPEG, read from the file itself
function measure(bytes) {
  for (let i = 2; i < bytes.length - 9;) {
    const kind = bytes[i + 1];
    if (kind >= 0xc0 && kind <= 0xc3) return [bytes.readUInt16BE(i + 7), bytes.readUInt16BE(i + 5)];
    i += 2 + bytes.readUInt16BE(i + 2);
  }
  return [0, 0];
}

function pictures() {
  const out = {};
  for (const [size, want] of Object.entries(SIZES)) {
    out[size] = fs.readdirSync(path.join(DIR, size)).filter((f) => /^\d+-.*\.jpg$/.test(f)).sort((a, b) => parseInt(a, 10) - parseInt(b, 10)).map((file) => {
      const bytes = fs.readFileSync(path.join(DIR, size, file));
      const got = measure(bytes);
      if (got.join() !== want.join()) stop(`${size}/${file} is ${got.join('x')} and has to be ${want.join('x')}`);
      // the name carries the picture's own fingerprint: the same picture is found again, a changed one is new
      return { file, bytes, name: `${file.replace(/\.jpg$/, '')} ${size} ${crypto.createHash('md5').update(bytes).digest('hex').slice(0, 8)}` };
    });
  }
  const names = Object.values(out).map((l) => l.map((x) => x.file).join());
  if (!out.large.length || out.large.length > 10 || new Set(names).size !== 1) stop('Both folders have to hold the same 1 to 10 pictures');
  return out;
}

async function upload(library, pic) {
  const made = await api('POST', 'appAssetLibraryImages', {
    data: {
      type: 'appAssetLibraryImages',
      attributes: { fileName: pic.file, fileSize: pic.bytes.length, category: 'APP_SCREENSHOTS_AND_PREVIEWS', referenceName: pic.name },
      relationships: { assetLibrary: { data: { type: 'appAssetLibraries', id: library } } },
    },
  });
  const id = made.data.id;
  for (const op of made.data.attributes.uploadOperations) {
    const headers = Object.fromEntries((op.requestHeaders || []).map((h) => [h.name, h.value]));
    const r = await fetch(op.url, { method: op.method, headers, body: pic.bytes.subarray(op.offset, op.offset + op.length), signal: AbortSignal.timeout(120000) });
    if (!r.ok) stop(`Apple's storage did not take part of ${pic.file}: ${r.status}. The page was not changed`);
  }
  await api('PATCH', `appAssetLibraryImages/${id}`, { data: { type: 'appAssetLibraryImages', id, attributes: { uploaded: true } } });
  return id;
}

// Apple checks each picture after the upload; only a checked one can be placed
async function ready(id, pic) {
  for (let i = 0; i < 60; i++) {
    const a = (await api('GET', `appAssetLibraryImages/${id}`)).data.attributes;
    if (a.state === 'FAILED') stop(`Apple refused ${pic.name}: ${JSON.stringify(a.stateDetails)}. The page was not changed`);
    if (!['AWAITING_UPLOAD', 'UPLOAD_COMPLETE'].includes(a.state)) return;
    await sleep(WAIT);
  }
  stop(`Apple is still checking ${pic.name}. The page was not changed: run this again in a few minutes`);
}

// the page's sizes are Apple's own list: the iPhone group that takes a picture of exactly this size
async function groups() {
  const ref = (await api('GET', `appAssetLibraryRefData?filter[placementTypes]=${KIND}&fields[appAssetLibraryRefData]=imageSpecs,placementTypes`)).data[0].attributes;
  const kind = ref.placementTypes.find((t) => t.placementTypeId === KIND);
  const out = {};
  for (const [size, [w, h]] of Object.entries(SIZES)) {
    const specs = ref.imageSpecs.filter((x) => x.dimensions.minWidth === w && x.dimensions.maxWidth === w && x.dimensions.minHeight === h && x.dimensions.maxHeight === h).map((x) => x.specId);
    const fit = ((kind && kind.specMappings) || []).filter((m) => /^IPHONE_/.test(m.placementGroupId) && m.specs.some((x) => specs.includes(x)));
    if (fit.length !== 1) stop(`Apple's list has ${fit.length} iPhone sizes for ${w}x${h}, and one was expected. The page was not changed`);
    out[size] = fit[0].placementGroupId;
  }
  return out;
}

// what stands on the page in one language, by size and in the order it shows
async function standing(loc) {
  const r = await all(`appStoreVersionLocalizations/${loc}/placements?filter[placementType]=${KIND}&sort=placementGroupPosition&include=image&limit=50`);
  const names = new Map(r.included.filter((x) => x.type === 'appAssetLibraryImages').map((x) => [x.id, x.attributes.referenceName || x.attributes.fileName]));
  const out = {};
  for (const p of r.data) {
    const image = p.relationships && p.relationships.image && p.relationships.image.data;
    (out[p.attributes.placementGroup] ||= []).push({ id: p.id, name: (image && names.get(image.id)) || '?' });
  }
  return out;
}

(async () => {
  const pics = pictures();
  const app = (await api('GET', `apps?filter[bundleId]=${BUNDLE}&fields[apps]=bundleId`)).data.find((a) => a.attributes.bundleId === BUNDLE);
  if (!app) stop(`This team has no app ${BUNDLE}`);
  const versions = (await api('GET', `apps/${app.id}/appStoreVersions?filter[platform]=IOS&limit=20&fields[appStoreVersions]=versionString,appStoreState`)).data;
  console.error(`Versions: ${versions.map((v) => `${v.attributes.versionString} (${v.attributes.appStoreState})`).join(', ') || 'none'}`);
  const version = versions.find((v) => EDITABLE.includes(v.attributes.appStoreState));
  if (!version) stop('No version is open for changes: make a new version on the app\'s page in App Store Connect first');
  const locs = (await api('GET', `appStoreVersions/${version.id}/appStoreVersionLocalizations?fields[appStoreVersionLocalizations]=locale`)).data;
  if (!locs.length) stop('The version has no language yet');
  const group = await groups();

  // look at the whole page before touching any of it
  const same = (now, size) => (now[group[size]] || []).map((x) => x.name).join('|') === pics[size].map((x) => x.name).join('|');
  const work = [];
  for (const loc of locs) {
    const now = await standing(loc.id);
    const mine = Object.values(group);
    const others = Object.keys(now).filter((g) => /^IPHONE_/.test(g) && !/DUO/.test(g) && !mine.includes(g));
    const wrong = Object.keys(SIZES).filter((size) => !same(now, size));
    if (!wrong.length && !others.length) { console.error(`${loc.attributes.locale}: the ${pics.large.length} pictures already stand there, in order`); continue; }
    const old = [...wrong.map((size) => group[size]), ...others].flatMap((g) => now[g] || []);
    work.push({ loc, wrong, old, now });
  }
  const taken = work.filter((w) => w.old.length);
  if (taken.length && process.env.REPLACE !== 'yes') {
    for (const w of taken) console.error(`${w.loc.attributes.locale} now: ${Object.entries(w.now).filter(([g]) => /^IPHONE_/.test(g)).map(([g, l]) => `${g}: ${l.map((x) => x.name).join(', ')}`).join(' | ')}`);
    stop(`The page already has other pictures (${taken.map((w) => `${w.loc.attributes.locale}: ${w.old.length}`).join(', ')}), and nothing was changed. Run again with the box for replacing them ticked`);
  }

  if (work.length) {
    const library = (await api('GET', `apps/${app.id}/assetLibrary`)).data.id;
    const have = new Map((await all(`appAssetLibraries/${library}/images?limit=50`)).data
      .filter((x) => !['AWAITING_UPLOAD', 'FAILED', 'ARCHIVED'].includes(x.attributes.state)).map((x) => [x.attributes.referenceName, x.id]));
    for (const pic of Object.values(pics).flat()) pic.id = have.get(pic.name) || await upload(library, pic);
    for (const pic of Object.values(pics).flat()) await ready(pic.id, pic);
  }
  for (const { loc, wrong, old } of work) {
    const target = { appStoreVersionLocalization: { data: { type: 'appStoreVersionLocalizations', id: loc.id } } };
    for (const o of old) await api('DELETE', `appAssetLibraryPlacements/${o.id}`);
    for (const size of wrong) {
      const placed = [];
      for (const pic of pics[size]) {
        placed.push((await api('POST', 'appAssetLibraryPlacements', {
          data: { type: 'appAssetLibraryPlacements', attributes: { placementType: KIND, placementGroup: group[size] }, relationships: { image: { data: { type: 'appAssetLibraryImages', id: pic.id } }, ...target } },
        })).data.id);
      }
      await api('POST', 'appAssetLibraryPlacementOrderingRequests', {
        data: { type: 'appAssetLibraryPlacementOrderingRequests', attributes: { placementGroup: group[size] }, relationships: { orderedPlacements: { data: placed.map((id) => ({ type: 'appAssetLibraryPlacements', id })) }, ...target } },
      });
    }
    // read the page again: what counts is what stands there
    const now = await standing(loc.id);
    const off = Object.keys(SIZES).filter((size) => !same(now, size));
    if (off.length) stop(`${loc.attributes.locale}: the pictures went up, but the page does not show the set in order (${off.join(', ')}). Look at it in App Store Connect`);
    console.error(`${loc.attributes.locale}: ${pics.large.length} pictures stand in both sizes, in order${old.length ? `, instead of ${old.length} old ones (kept in the library)` : ''}`);
  }
  console.error(`Version ${version.attributes.versionString}: done. Nothing was sent to App Review.`);
})().catch((e) => stop(`Could not talk to App Store Connect: ${e.code || e.name} ${e.message || ''}`));
