#!/usr/bin/env node
// The screens of this checkout, before they are live: the same local copy the promises run on
// (run.js), photographed screen by screen (tools/qa/screens.js) with the machine checks beside
// them. No photos of places (no internet): for those, the walk's "screens" scene.
//   NODE_PATH=tools/visual/node_modules node tools/qa/promises/look.js --db postgres://… [--only reminders-empty,stop]
const fs = require('fs');
const path = require('path');
const { boot } = require('./run');
const { runChecks } = require('../checks');
const { screens, makeTrips } = require('../screens');

boot(async ({ person, api, phone, plus, OUT, ONLY, BASE }) => {
  const me = await person('נועה לוי');
  const { trip, bare, blank, draft } = await makeTrips((method, p, body) => api(me, p, { method, body }), plus, me.user.name);
  const S = { noise: [], phones: [] };
  const page = await phone(me, S);
  const found = [];
  const shot = async (tag, o = {}) => {
    await page.screenshot({ path: path.join(OUT, 'shots', `${tag}.png`) });
    if (o.check) found.push(...await runChecks(page, tag));
  };
  await screens(page, shot, { base: BASE, trip: trip.share_code, bare: bare.share_code, blank: blank.share_code, draft: draft.share_code, visitor: '590346', only: ONLY }).catch((e) => console.log(e.message));
  const lines = [...new Map(found.map((f) => [f.where + f.kind + f.detail, f])).values()].map((f) => `${f.where} · ${f.rule} ${f.kind}: ${f.detail}`);
  fs.writeFileSync(path.join(OUT, 'look.md'), `${lines.join('\n')}\n`);
  console.log(lines.join('\n'));
  for (const n of new Set(S.noise)) console.log(`noise: ${n}`);
});
