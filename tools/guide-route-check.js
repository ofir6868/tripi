// lib/guide-route.js: every destination hands the build its guide's leading places, as text
// with no markup, and a place without a guide adds nothing to the prompt.
const assert = require('assert');
const { guideFacts } = require('../lib/guide-route');
const { DESTINATIONS } = require('../lib/seo');

const bare = DESTINATIONS.filter((d) => !guideFacts(d.dest)).map((d) => d.slug);
assert.deepStrictEqual(bare, [], 'a guide with no leading places');
for (const d of DESTINATIONS) {
  const g = guideFacts(d.dest);
  assert.ok(!/<|undefined|null/.test(g), `${d.slug}: ${g}`);
  assert.ok(g.length < 1600, `${d.slug}: ${g.length} characters`);
}
const sicily = guideFacts('סיציליה');
for (const place of ['טאורמינה', 'אתנה', 'עמק המקדשים', 'סירקוזה']) assert.ok(sicily.includes(place), place);
assert.strictEqual(guideFacts('פלרמו'), '');
assert.strictEqual(guideFacts(null), '');
console.log(`guide-route: ${DESTINATIONS.length} guides hand the build their leading places`);
