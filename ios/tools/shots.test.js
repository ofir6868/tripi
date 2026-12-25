// shots.js against a make-believe App Store Connect: no network, no real key.
//   node ios/tools/shots.test.js
const assert = require('assert');
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

if (process.env.PRETEND) {
  // inside the script's own process: Apple, as its documentation describes it
  const w = JSON.parse(fs.readFileSync(process.env.PRETEND, 'utf8'));
  let n = 100;
  const reply = (status, body) => ({ ok: status < 400, status, json: async () => body });
  const refuse = (code, detail) => reply(409, { errors: [{ code, detail }] });
  const M = 'IPHONE_DYNAMIC_ISLAND_MEDIUM_PROFILE'; const L = 'IPHONE_DYNAMIC_ISLAND_LARGE_PROFILE';
  const spec = (id, x, y) => ({ specId: id, dimensions: { minWidth: x, maxWidth: x, minHeight: y, maxHeight: y } });
  global.fetch = async (url, o) => {
    if (url.startsWith('https://storage.pretend/')) { w.log.push('PUT'); w.images[url.split('/').pop()].got += o.body.length; return reply(200); }
    assert(url.startsWith('https://api.appstoreconnect.apple.com/v1/'), url);
    const p = decodeURIComponent(url.slice(41)); const b = o.body && JSON.parse(o.body).data; const id = p.split('?')[0].split('/')[1];
    w.log.push(`${o.method} ${p.split('?')[0].split('/')[0]}`);
    assert(!/submi|review/i.test(p.split('?')[0]), 'nothing goes to App Review');
    try {
      if (/^apps\?/.test(p)) return reply(200, { data: [{ id: 'A', attributes: { bundleId: 'il.co.tripmaker.app' } }] });
      if (/^apps\/A\/appStoreVersions/.test(p)) return reply(200, { data: [{ id: 'V', attributes: { versionString: '1.0', appStoreState: w.state } }] });
      if (/^appStoreVersions\/V/.test(p)) return reply(200, { data: w.langs.map((l) => ({ id: l, attributes: { locale: l } })) });
      if (/^appAssetLibraryRefData/.test(p)) return reply(200, { data: [{ attributes: { imageSpecs: [spec('m', 1206, 2622), spec('l', 1320, 2868), spec('i', 1320, 2868)], placementTypes: [{ placementTypeId: 'APP_SCREENSHOT', specMappings: [{ placementGroupId: M, specs: ['m'] }, { placementGroupId: L, specs: ['l'] }, { placementGroupId: 'IPHONE_FACE_ID_LARGE_PROFILE', specs: ['z'] }] }] } }] });
      if (p === 'apps/A/assetLibrary') return reply(200, { data: { id: 'LIB' } });
      if (/^appAssetLibraries\/LIB\/images/.test(p)) return reply(200, { data: Object.entries(w.images).map(([i, x]) => ({ id: i, attributes: { referenceName: x.name, state: x.state } })) });
      if (/^appStoreVersionLocalizations\//.test(p)) {
        const mine = w.placed.filter((x) => x.loc === id); const from = +(/cursor=(\d+)/.exec(p) || [0, 0])[1]; const page = mine.slice(from, from + 5); // small pages, so the next one is asked for
        return reply(200, { data: page.map((x) => ({ id: x.id, attributes: { placementGroup: x.group }, relationships: { image: { data: { id: x.image } } } })), included: page.map((x) => ({ type: 'appAssetLibraryImages', id: x.image, attributes: { referenceName: w.images[x.image].name } })), links: from + 5 < mine.length ? { next: `${url.split('&cursor')[0]}&cursor=${from + 5}` } : {} });
      }
      if (p === 'appAssetLibraryImages') { const i = `img${n++}`; w.images[i] = { name: b.attributes.referenceName, size: b.attributes.fileSize, got: 0, state: 'AWAITING_UPLOAD' }; const half = Math.ceil(b.attributes.fileSize / 2); return reply(201, { data: { id: i, attributes: { uploadOperations: [{ method: 'PUT', url: `https://storage.pretend/${i}`, offset: 0, length: half }, { method: 'PUT', url: `https://storage.pretend/${i}`, offset: half, length: b.attributes.fileSize - half }] } } }); }
      if (/^appAssetLibraryImages\//.test(p)) {
        const im = w.images[id];
        if (o.method === 'PATCH') { assert.deepStrictEqual(b.attributes, { uploaded: true }); assert.strictEqual(im.got, im.size); im.state = 'UPLOAD_COMPLETE'; } else if (im.state === 'UPLOAD_COMPLETE') { if (im.seen) im.state = w.refuse ? 'FAILED' : 'PREPARE_FOR_SUBMISSION'; im.seen = true; }
        return reply(200, { data: { id, attributes: { state: im.state, stateDetails: null } } });
      }
      if (p === 'appAssetLibraryPlacements') {
        const r = b.relationships; const loc = r.appStoreVersionLocalization.data.id; const group = b.attributes.placementGroup;
        if (w.images[r.image.data.id].state !== 'PREPARE_FOR_SUBMISSION') return refuse('X', 'not ready');
        if (w.placed.filter((x) => x.loc === loc && x.group === group).length >= 10) return refuse('X', 'too many');
        const one = { id: `p${n++}`, loc, group, image: r.image.data.id }; w.placed.unshift(one); return reply(201, { data: { id: one.id } });
      }
      if (/^appAssetLibraryPlacements\//.test(p)) { assert.strictEqual(o.method, 'DELETE'); w.placed = w.placed.filter((x) => x.id !== id); return reply(204); }
      if (p === 'appAssetLibraryPlacementOrderingRequests') { const order = b.relationships.orderedPlacements.data.map((x) => x.id); w.placed.sort((x, y) => (order.includes(x.id) && order.includes(y.id) ? order.indexOf(x.id) - order.indexOf(y.id) : 0)); return reply(201, { data: { id: 'o' } }); }
      throw new Error(`Apple has no ${o.method} ${p}`);
    } finally { fs.writeFileSync(process.env.PRETEND, JSON.stringify(w)); }
  };
  return;
}

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'shots-')); const world = path.join(dir, 'world.json'); const key = path.join(dir, 'key');
fs.writeFileSync(key, crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' }).privateKey.export({ type: 'pkcs8', format: 'pem' }));
const fresh = (more) => ({ state: 'PREPARE_FOR_SUBMISSION', langs: ['he'], images: {}, placed: [], ...more });
function run(w, replace) {
  fs.writeFileSync(world, JSON.stringify({ ...w, log: [] }));
  const r = spawnSync(process.execPath, ['-r', __filename, path.join(__dirname, 'shots.js')], { encoding: 'utf8', env: { ...process.env, PRETEND: world, KEY_ID: 'K', ISSUER_ID: 'I', KEY_FILE: key, REPLACE: replace ? 'yes' : 'no', WAIT_MS: '1' } });
  return { code: r.status, out: r.stdout + r.stderr, w: JSON.parse(fs.readFileSync(world, 'utf8')) };
}
const shows = (w, loc, size) => w.placed.filter((x) => x.loc === loc && x.group.includes(`ISLAND_${size}`)).map((x) => parseInt(w.images[x.image].name, 10)).join();
const writes = (w) => w.log.filter((l) => !l.startsWith('GET')).length;
const old = (loc, group, k) => Array.from({ length: k }, (_, i) => ({ id: `${loc}${group}${i}`, loc, group: `IPHONE_${group}_PROFILE`, image: 'old' }));
const theirs = { images: { old: { name: 'old screen', state: 'PREPARE_FOR_SUBMISSION' } }, placed: [...old('he', 'DYNAMIC_ISLAND_MEDIUM', 8), ...old('he', 'FACE_ID_LARGE', 2)] };
const ALL = '1,2,3,4,5,6,7,8';

let r = run(fresh());
assert.strictEqual(r.code, 0, r.out); assert.strictEqual(shows(r.w, 'he', 'MEDIUM'), ALL); assert.strictEqual(shows(r.w, 'he', 'LARGE'), ALL); assert.strictEqual(r.w.placed.length, 16);
const again = run(r.w);
assert.strictEqual(again.code, 0, again.out); assert.strictEqual(writes(again.w), 0, 'a second run changes nothing');
r = run(fresh(theirs));
assert.strictEqual(r.code, 1); assert.strictEqual(writes(r.w), 0, 'old pictures stay unless told'); assert.match(r.out, /nothing was changed/);
r = run(fresh(theirs), true);
assert.strictEqual(r.code, 0, r.out); assert.strictEqual(shows(r.w, 'he', 'MEDIUM'), ALL); assert.strictEqual(shows(r.w, 'he', 'LARGE'), ALL); assert.strictEqual(r.w.placed.length, 16, 'no old picture is left on any iPhone size'); assert(r.w.images.old, 'the old one stays in the library');
r = run(fresh({ langs: ['he', 'en-US'] }));
assert.strictEqual(shows(r.w, 'en-US', 'LARGE'), ALL); assert.strictEqual(Object.keys(r.w.images).length, 16, 'each picture goes up once');
r = run(fresh({ ...theirs, refuse: true }), true);
assert.strictEqual(r.code, 1); assert.strictEqual(r.w.placed.length, 10, 'a refused picture leaves the page as it was');
r = run(fresh({ state: 'WAITING_FOR_REVIEW' }), true);
assert.strictEqual(r.code, 1); assert.strictEqual(writes(r.w), 0);
fs.rmSync(dir, { recursive: true });
console.log('shots.js: 7 scenes pass');
