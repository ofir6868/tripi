// One visitor is one guest, however fast they press (public/js/common.js ensureIdentity).
// Dec 27 2026 a visitor from Instagram pressed "לבנות את הטיול" twice, a second apart: two
// guests were minted, the second's sign-in replaced the first's, and the trip the first had
// just made opened as a stranger's, unbuilt. The real common.js runs here on a page that is
// not there, against a server that answers on command. The whole tap, in a browser, is the
// `one-trip` promise (tools/qa/promises/promises.js).
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const code = fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'common.js'), 'utf8');
const tick = () => new Promise((r) => setImmediate(r));

function page() {
  const kept = new Map();
  // whatever the header drawing asks of the page, it gets nothing and carries on
  const nothing = new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => '' : k === 'then' ? undefined : k === 'length' ? 0 : k === Symbol.iterator ? [][Symbol.iterator] : nothing), set: () => true, apply: () => nothing, has: () => true });
  const held = [];
  const box = {
    console, atob, URL, URLSearchParams, Promise, AbortController, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, requestAnimationFrame: () => 0,
    localStorage: { getItem: (k) => (kept.has(k) ? kept.get(k) : null), setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) },
    sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    location: { pathname: '/plan', search: '', hash: '', href: '' }, navigator: { userAgent: '' }, history: { replaceState() {} },
    document: nothing, addEventListener() {}, removeEventListener() {}, dispatchEvent() {}, matchMedia: () => ({ matches: false, addEventListener() {} }),
    CustomEvent: class {}, Event: class {}, MutationObserver: class { observe() {} disconnect() {} },
    fetch: (url, o) => new Promise((resolve) => held.push({ url, auth: o?.headers?.Authorization, answer: (status, body) => resolve({ ok: status < 400, status, text: async () => JSON.stringify(body) }) })),
  };
  box.window = box.self = box.globalThis = box;
  vm.createContext(box);
  vm.runInContext(code, box, { filename: 'common.js' });
  return { T: vm.runInContext('TRIPMAKER', box), guests: () => held.filter((h) => h.url === '/api/auth/guest'), held, kept };
}
const guest = (id) => ({ token: `t${id}`, user: { id, name: 'אורח', is_guest: true } });

(async () => {
  {
    const { T, guests, kept } = page();
    const a = T.ensureIdentity(); await tick();
    const b = T.ensureIdentity(); await tick();
    assert.strictEqual(guests().length, 1, 'two presses asked for two guests');
    guests()[0].answer(200, guest(7));
    assert.deepStrictEqual([(await a).id, (await b).id], [7, 7], 'both presses are the same guest');
    assert.strictEqual((await T.ensureIdentity()).id, 7);
    assert.strictEqual(guests().length, 1, 'a guest is asked for once');
    assert.strictEqual(kept.get('tripmaker_token'), 't7');
  }
  {
    const { T, guests } = page();
    const a = T.ensureIdentity(); const b = T.ensureIdentity(); await tick();
    guests()[0].answer(500, { error: 'שגיאת שרת' });
    await assert.rejects(a); await assert.rejects(b);
    const again = T.ensureIdentity(); await tick();
    assert.strictEqual(guests().length, 2, 'after a failure the next press asks again');
    guests()[1].answer(200, guest(8));
    assert.strictEqual((await again).id, 8);
  }
  // The password was changed in another tab: this one holds the old key, and the new one is
  // in the storage they share. The old key's refusal must not throw the new one away.
  {
    const key = (id, n) => `h.${Buffer.from(JSON.stringify({ id, n })).toString('base64url')}.s`;
    const { T, held, kept } = page();
    const start = (token) => { T.token = token; T.user = { id: 7, name: 'נועה' }; };
    const ended = { error: 'ההתחברות פגה', expired: true };
    start(key(7, 1)); kept.set('tripmaker_token', key(7, 2));
    const a = T.api('/api/x'); await tick(); held[0].answer(401, ended); await tick(); await tick();
    assert.strictEqual(held[1]?.auth, `Bearer ${key(7, 2)}`, 'asked again with the new key');
    held[1].answer(200, { fine: true }); assert.strictEqual((await a).fine, true);
    assert.strictEqual(kept.get('tripmaker_token'), key(7, 2));
    // the new one refused as well: asked once more, not forever, and then the login
    const b = T.api('/api/x'); await tick(); held[2].answer(401, ended); await assert.rejects(b);
    assert.deepStrictEqual([held.length, T.token, kept.has('tripmaker_token')], [3, null, false]);
    // somebody else signed in there: nothing of this person's is sent as them
    start(key(7, 1)); kept.set('tripmaker_token', key(8, 1));
    const c = T.api('/api/x'); await tick(); held[3].answer(401, ended); await assert.rejects(c);
    assert.strictEqual(held.length, 4);
  }
  console.log('one press: one guest for two presses, and a failed one can be pressed again; a tab with an old key takes the new one');
})().catch((e) => { console.error(e); process.exit(1); });
