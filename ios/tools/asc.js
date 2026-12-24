// Asks App Store Connect, with the team key from the repository's secrets, what the upload
// needs to know: that the key works, that the app is there, and which build number is free.
// The log of a run is public, so nothing of the key is ever printed.
//   KEY_ID, ISSUER_ID, KEY_FILE in the environment; prints "build=<n>" for $GITHUB_OUTPUT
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
async function ask(path) {
  const r = await fetch(`https://api.appstoreconnect.apple.com/v1/${path}`, { headers: { Authorization: `Bearer ${token()}` }, signal: AbortSignal.timeout(20000) });
  if (r.status === 401) stop('Apple does not accept the key: check ASC_KEY_ID, ASC_ISSUER_ID and ASC_PRIVATE_KEY (all three from the same team key)');
  if (r.status === 403) stop('The key works but may not do this: it has to be a team key with the Admin role');
  if (!r.ok) stop(`App Store Connect answered ${r.status}`);
  return r.json();
}

// How far the last upload got, and whether the team's own testers get a build by themselves.
// States and yes or no: no tester or group is named.
async function newest(app) {
  const r = await ask(`builds?filter[app]=${app}&sort=-uploadedDate&limit=1&fields[builds]=version,processingState,usesNonExemptEncryption,buildBetaDetail&include=buildBetaDetail&fields[buildBetaDetails]=internalBuildState,externalBuildState`);
  const b = r.data[0], d = (r.included || [])[0];
  if (b) console.error(`Newest build ${b.attributes.version}: ${b.attributes.processingState}, team testers ${d ? d.attributes.internalBuildState : '?'}, outside testers ${d ? d.attributes.externalBuildState : '?'}, encryption question ${b.attributes.usesNonExemptEncryption === null ? 'open' : 'answered'}`);
  const g = (await ask(`betaGroups?filter[app]=${app}&fields[betaGroups]=isInternalGroup,hasAccessToAllBuilds`)).data.map((x) => x.attributes);
  console.error(`Groups: ${g.map((x) => (x.isInternalGroup ? `team (${x.hasAccessToAllBuilds ? 'every build by itself' : 'builds added by hand'})` : 'outside')).join(', ') || 'none'}`);
}

(async () => {
  const app = (await ask(`apps?filter[bundleId]=${BUNDLE}&fields[apps]=bundleId`)).data.find((a) => a.attributes.bundleId === BUNDLE);
  if (!app) stop(`The key works, but this team has no app ${BUNDLE}`);
  // the list of users opens to an Admin, the role that signing in Apple's cloud needs too;
  // nothing of the answer is used
  await ask('users?limit=1&fields[users]=roles');
  const builds = (await ask(`builds?filter[app]=${app.id}&sort=-uploadedDate&limit=50&fields[builds]=version`)).data.map((b) => parseInt(b.attributes.version, 10) || 0);
  const project = Math.max(...[...fs.readFileSync(`${__dirname}/../TripMaker.xcodeproj/project.pbxproj`, 'utf8').matchAll(/CURRENT_PROJECT_VERSION = (\d+);/g)].map((m) => +m[1]));
  const next = Math.max(project, ...builds.map((n) => n + 1));
  console.error(`The key works, the app is there. Builds at Apple: ${builds.join(', ') || 'none'}. This one: ${next}`);
  await newest(app.id);
  console.log(`build=${next}`);
})().catch((e) => stop(`Could not ask App Store Connect: ${e.code || e.name}`));
