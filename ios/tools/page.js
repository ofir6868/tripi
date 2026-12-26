// The App Store page of the version being prepared: says what stands there now, and with
// FILL=yes fills in what is easy to change back by hand, from ios/AppStore/listing.json:
//   the build (BUILD, or the newest one Apple has processed), manual release, and where they
//   are still empty the app's name, subtitle, privacy address, categories and the version's texts,
//   and a free price with Israel alone, where no price or country was chosen yet.
// It never submits anything to App Review, and never touches the reviewer's account and
// password, the privacy answers or the age rating: those stay with the owner.
// Each step stands alone: one that Apple refuses is said, and the others still run.
// The log is public: no key, id, email or password is printed.
//   KEY_ID, ISSUER_ID, KEY_FILE in the environment; FILL=yes to change; BUILD=<number>
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const BUNDLE = 'il.co.tripmaker.app';
const L = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'AppStore', 'listing.json'), 'utf8'));
const FILL = process.env.FILL === 'yes';
const EDITABLE = ['PREPARE_FOR_SUBMISSION', 'DEVELOPER_REJECTED', 'REJECTED', 'METADATA_REJECTED', 'INVALID_BINARY'];
const b64 = (x) => Buffer.from(typeof x === 'string' ? x : JSON.stringify(x)).toString('base64url');
const said = [];
const say = (s) => { console.error(s); said.push(s); };
const warn = (s) => { console.log(`::warning::${s}`); said.push(`! ${s}`); };

class Refused extends Error {}
function token() {
  const now = Math.floor(Date.now() / 1000);
  const body = `${b64({ alg: 'ES256', kid: process.env.KEY_ID, typ: 'JWT' })}.${b64({ iss: process.env.ISSUER_ID, iat: now, exp: now + 600, aud: 'appstoreconnect-v1' })}`;
  return `${body}.${crypto.sign('sha256', Buffer.from(body), { key: fs.readFileSync(process.env.KEY_FILE), dsaEncoding: 'ieee-p1363' }).toString('base64url')}`;
}
async function api(method, p, body) {
  const url = p.startsWith('v2/') ? `https://api.appstoreconnect.apple.com/${p}` : `https://api.appstoreconnect.apple.com/v1/${p}`;
  const r = await fetch(url, {
    method,
    headers: { Authorization: `Bearer ${token()}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(60000),
  });
  if (r.status === 401) { console.log('::error::Apple does not accept the key'); process.exit(1); }
  if (r.status === 404 && method === 'GET') return null;
  if (!r.ok) {
    const e = await r.json().catch(() => ({}));
    throw new Refused(`${r.status} ${(e.errors || []).map((x) => x.detail || x.title).join('; ').slice(0, 400)}`);
  }
  return r.status === 204 ? null : r.json();
}
// one step: what Apple refuses is said, and the run goes on
async function step(what, fn) {
  try { await fn(); } catch (e) { warn(`${what}: ${e instanceof Refused ? `Apple refused (${e.message})` : `${e.name} ${e.message}`}`); }
}
// text only the holder of SEAL_KEY's private half can read: AES-256-GCM, its key sealed with RSA-OAEP
function seal(text) {
  const k = crypto.randomBytes(32), iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', k, iv);
  const body = Buffer.concat([c.update(text, 'utf8'), c.final()]);
  const wrapped = crypto.publicEncrypt({ key: process.env.SEAL_KEY.replace(/\\n/g, '\n'), oaepHash: 'sha256' }, k);
  return [wrapped, iv, c.getAuthTag(), body].map((b) => b.toString('base64')).join('.');
}
const short = (s) => (s ? (s.length > 40 ? `${s.slice(0, 40)}…` : s) : '(empty)');

(async () => {
  const app = (await api('GET', `apps?filter[bundleId]=${BUNDLE}&fields[apps]=bundleId,name`)).data.find((a) => a.attributes.bundleId === BUNDLE);
  if (!app) { console.log(`::error::This team has no app ${BUNDLE}`); process.exit(1); }
  const versions = (await api('GET', `apps/${app.id}/appStoreVersions?filter[platform]=IOS&limit=20&fields[appStoreVersions]=versionString,appStoreState,releaseType&include=build`));
  say(`Versions: ${versions.data.map((v) => `${v.attributes.versionString} (${v.attributes.appStoreState})`).join(', ') || 'none'}`);
  const version = versions.data.find((v) => EDITABLE.includes(v.attributes.appStoreState));
  if (!version) { console.log('::error::No version is open for changes (it may be waiting for review already): nothing was changed'); process.exit(1); }
  const V = version.id;
  say(`Mode: ${FILL ? 'fill in' : 'look only, nothing is changed'}`);

  // the build
  await step('Build', async () => {
    const cur = (await api('GET', `appStoreVersions/${V}/build?fields[builds]=version,processingState`));
    const now = cur && cur.data ? cur.data.attributes.version : null;
    const builds = (await api('GET', `builds?filter[app]=${app.id}&filter[processingState]=VALID&filter[expired]=false&sort=-uploadedDate&limit=20&fields[builds]=version,usesNonExemptEncryption`)).data;
    const want = process.env.BUILD ? builds.find((b) => b.attributes.version === process.env.BUILD) : builds[0];
    say(`Build: now ${now || 'none'}; processed at Apple: ${builds.map((b) => b.attributes.version).join(', ') || 'none'}`);
    if (!want) { warn(`Build ${process.env.BUILD || ''} is not among the processed builds`); return; }
    if (want.attributes.usesNonExemptEncryption === null) say(`Build ${want.attributes.version}: the encryption question is still open (the owner answers it)`);
    if (FILL && now !== want.attributes.version) {
      await api('PATCH', `appStoreVersions/${V}/relationships/build`, { data: { type: 'builds', id: want.id } });
      say(`Build: set to ${want.attributes.version} (was ${now || 'none'})`);
    }
  });

  // manual release
  await step('Release', async () => {
    say(`Release: ${version.attributes.releaseType}`);
    if (FILL && version.attributes.releaseType !== 'MANUAL') {
      await api('PATCH', `appStoreVersions/${V}`, { data: { type: 'appStoreVersions', id: V, attributes: { releaseType: 'MANUAL' } } });
      say('Release: set to MANUAL (the owner presses release after approval)');
    }
  });

  // the app's name, subtitle, privacy address and categories
  await step('App information', async () => {
    const infos = (await api('GET', `apps/${app.id}/appInfos?include=primaryCategory,secondaryCategory&fields[appInfos]=state,appStoreState,primaryCategory,secondaryCategory`)).data;
    const info = infos.find((i) => !['READY_FOR_DISTRIBUTION', 'READY_FOR_SALE'].includes(i.attributes.appStoreState || i.attributes.state)) || infos[0];
    const cat = (k) => (info.relationships && info.relationships[k] && info.relationships[k].data ? info.relationships[k].data.id : null);
    say(`Categories: ${cat('primaryCategory') || 'none'} / ${cat('secondaryCategory') || 'none'}`);
    if (FILL && (!cat('primaryCategory') || !cat('secondaryCategory'))) {
      await step('Categories', async () => {
        const rel = {};
        if (!cat('primaryCategory')) rel.primaryCategory = { data: { type: 'appCategories', id: L.app.primaryCategory } };
        if (!cat('secondaryCategory')) rel.secondaryCategory = { data: { type: 'appCategories', id: L.app.secondaryCategory } };
        await api('PATCH', `appInfos/${info.id}`, { data: { type: 'appInfos', id: info.id, relationships: rel } });
        say(`Categories: set ${Object.values(rel).map((x) => x.data.id).join(' / ')}`);
      });
    }
    const locs = (await api('GET', `appInfos/${info.id}/appInfoLocalizations?fields[appInfoLocalizations]=locale,name,subtitle,privacyPolicyUrl`)).data;
    say(`App languages: ${locs.map((l) => l.attributes.locale).join(', ')}`);
    let loc = locs.find((l) => l.attributes.locale.startsWith(L.locale));
    if (!loc) {
      if (!FILL) { say(`No ${L.locale} language on the app yet`); return; }
      loc = (await api('POST', 'appInfoLocalizations', { data: { type: 'appInfoLocalizations', attributes: { locale: L.locale, name: L.app.name }, relationships: { appInfo: { data: { type: 'appInfos', id: info.id } } } } })).data;
      say(`App language ${L.locale}: added`);
    }
    const a = loc.attributes;
    say(`Name: ${a.name || '(empty)'} | subtitle: ${a.subtitle || '(empty)'} | privacy address: ${a.privacyPolicyUrl || '(empty)'}`);
    if (!FILL) return;
    // NAME and SUBTITLE from the run replace what stands there; anything else only fills a gap
    const force = { name: process.env.NAME, subtitle: process.env.SUBTITLE };
    const taken = process.env.NAME_IF_TAKEN || L.app.nameIfTaken;
    for (const [k, v] of [['name', force.name || L.app.name], ['subtitle', force.subtitle || L.app.subtitle], ['privacyPolicyUrl', L.app.privacyPolicyUrl]]) {
      if (a[k] === v || (a[k] && !force[k])) continue; // what the owner wrote stays
      await step(k, async () => {
        try {
          await api('PATCH', `appInfoLocalizations/${loc.id}`, { data: { type: 'appInfoLocalizations', id: loc.id, attributes: { [k]: v } } });
          say(`${k}: set to ${v} (was ${a[k] || 'empty'})`);
        } catch (e) {
          if (k !== 'name' || !(e instanceof Refused)) throw e;
          warn(`name "${v}" refused (${e.message}); trying "${taken}"`);
          await api('PATCH', `appInfoLocalizations/${loc.id}`, { data: { type: 'appInfoLocalizations', id: loc.id, attributes: { name: taken } } });
          say(`name: set to ${taken}`);
        }
      });
    }
  });

  if (FILL && (process.env.NAME || process.env.SUBTITLE)) await step('Read back', async () => {
    const infos = (await api('GET', `apps/${app.id}/appInfos?fields[appInfos]=appStoreState`)).data;
    for (const i of infos) {
      const l = (await api('GET', `appInfos/${i.id}/appInfoLocalizations?fields[appInfoLocalizations]=locale,name,subtitle`)).data;
      for (const x of l) say(`Apple now has (${i.attributes.appStoreState}, ${x.attributes.locale}): name "${x.attributes.name}", subtitle "${x.attributes.subtitle}"`);
    }
  });

  // the version's texts: only where they are empty, so nothing the owner wrote is lost
  await step('Version texts', async () => {
    const F = Object.keys(L.version);
    const locs = (await api('GET', `appStoreVersions/${V}/appStoreVersionLocalizations?fields[appStoreVersionLocalizations]=locale,${F.join(',')}`)).data;
    say(`Version languages: ${locs.map((l) => l.attributes.locale).join(', ') || 'none'}`);
    let loc = locs.find((l) => l.attributes.locale.startsWith(L.locale));
    if (!loc && FILL) {
      loc = (await api('POST', 'appStoreVersionLocalizations', { data: { type: 'appStoreVersionLocalizations', attributes: { locale: L.locale }, relationships: { appStoreVersion: { data: { type: 'appStoreVersions', id: V } } } } })).data;
      say(`Version language ${L.locale}: added`);
    }
    if (!loc) { say(`No ${L.locale} language on the version yet`); return; }
    const empty = {};
    if (process.env.KEYWORDS && loc.attributes.keywords !== process.env.KEYWORDS) {
      say(`keywords were: [${loc.attributes.keywords || ''}]`);
      if (FILL) {
        await api('PATCH', `appStoreVersionLocalizations/${loc.id}`, { data: { type: 'appStoreVersionLocalizations', id: loc.id, attributes: { keywords: process.env.KEYWORDS } } });
        loc.attributes.keywords = process.env.KEYWORDS;
        say(`keywords: set to [${process.env.KEYWORDS}]`);
      }
    }
    for (const k of F) {
      const now = loc.attributes[k];
      say(`${k}: ${!now ? '(empty)' : now === L.version[k] ? 'as in listing.json' : `other text: ${short(now)}`}${k === 'keywords' && now ? ` [${now}]` : ''}`);
      if (!now) empty[k] = L.version[k];
    }
    if (FILL && Object.keys(empty).length) {
      await api('PATCH', `appStoreVersionLocalizations/${loc.id}`, { data: { type: 'appStoreVersionLocalizations', id: loc.id, attributes: empty } });
      say(`Version texts: filled ${Object.keys(empty).join(', ')}`);
    }
  });

  // price: free, only when no price was chosen yet
  await step('Price', async () => {
    const s = await api('GET', `apps/${app.id}/appPriceSchedule?include=manualPrices,baseTerritory`);
    const has = s && s.data && s.data.relationships && s.data.relationships.manualPrices && (s.data.relationships.manualPrices.data || []).length;
    say(`Price: ${has ? 'already chosen' : 'not chosen yet'}`);
    if (!FILL || has) return;
    const base = L.territories[0];
    let pts = await api('GET', `apps/${app.id}/appPricePoints?filter[territory]=${base}&limit=200&fields[appPricePoints]=customerPrice`);
    const free = pts.data.find((p) => +p.attributes.customerPrice === 0);
    if (!free) { warn('No free price point was found'); return; }
    await api('POST', 'appPriceSchedules', {
      data: { type: 'appPriceSchedules', relationships: { app: { data: { type: 'apps', id: app.id } }, baseTerritory: { data: { type: 'territories', id: base } }, manualPrices: { data: [{ type: 'appPrices', id: '${p0}' }] } } },
      included: [{ type: 'appPrices', id: '${p0}', attributes: { startDate: null }, relationships: { appPricePoint: { data: { type: 'appPricePoints', id: free.id } } } }],
    });
    say('Price: set to free');
  });

  // countries: Israel alone, only when none were chosen yet
  await step('Countries', async () => {
    const a = await api('GET', `apps/${app.id}/appAvailabilityV2`);
    if (a && a.data) {
      const t = await api('GET', `v2/appAvailabilities/${a.data.id}/territoryAvailabilities?filter[available]=true&include=territory&limit=200&fields[territoryAvailabilities]=available,territory`).catch(() => null);
      const ids = t ? t.data.map((x) => x.relationships.territory.data.id) : [];
      say(`Countries: already chosen${t ? ` (${ids.length}: ${ids.slice(0, 10).join(', ')}${ids.length > 10 ? '…' : ''})` : ''}`);
      return;
    }
    say('Countries: not chosen yet');
    if (!FILL) return;
    // Apple wants every country said, yes or no
    const all = [];
    for (let next = 'territories?limit=200&fields[territories]=currency'; next;) {
      const r = await api('GET', next.replace('https://api.appstoreconnect.apple.com/v1/', ''));
      all.push(...r.data.map((t) => t.id)); next = r.links && r.links.next;
    }
    if (!L.territories.every((t) => all.includes(t))) { warn(`Apple's list of countries has no ${L.territories.join(', ')}`); return; }
    await api('POST', 'v2/appAvailabilities', {
      data: { type: 'appAvailabilities', attributes: { availableInNewTerritories: false }, relationships: { app: { data: { type: 'apps', id: app.id } }, territoryAvailabilities: { data: all.map((_, i) => ({ type: 'territoryAvailabilities', id: `\${t${i}}` })) } } },
      included: all.map((id, i) => ({ type: 'territoryAvailabilities', id: `\${t${i}}`, attributes: { available: L.territories.includes(id) }, relationships: { territory: { data: { type: 'territories', id } } } })),
    });
    say(`Countries: set to ${L.territories.join(', ')} alone`);
  });

  // the reviewer's details stay with the owner: only whether each one is there
  await step('Reviewer details', async () => {
    const r = await api('GET', `appStoreVersions/${V}/appStoreReviewDetail`);
    const d = r && r.data ? r.data.attributes : null;
    if (!d) { say('Reviewer details: none yet'); return; }
    const has = (k) => (d[k] ? 'yes' : 'no');
    // the notes may name the demo account, and this log is public: only sealed, for whoever holds the key
    if (process.env.SEAL_KEY && d.notes) say(`Notes, sealed: ${seal(d.notes)}`);
    // new notes come with the run with {{EMAIL}} and {{PASSWORD}} in place of the demo account,
    // which is taken from the notes that stand there now: the account never passes through the run
    if (FILL && process.env.NOTES) {
      const was = (k) => ((d.notes || '').match(new RegExp(`^${k}: *(.+)$`, 'm')) || [])[1];
      let notes = process.env.NOTES.replace(/\r/g, '').trim();
      for (const [ph, k] of [['{{EMAIL}}', 'Email'], ['{{PASSWORD}}', 'Password']]) {
        if (!notes.includes(ph)) continue;
        if (!was(k)) throw new Error(`the notes there now have no "${k}:" line to keep, so the new notes were not put`);
        notes = notes.split(ph).join(was(k).trim());
      }
      if (/\{\{[A-Z]+\}\}/.test(notes)) throw new Error('the new notes still have a {{…}} in them, and were not put');
      if (notes !== d.notes) {
        await api('PATCH', `appStoreReviewDetails/${r.data.id}`, { data: { type: 'appStoreReviewDetails', id: r.data.id, attributes: { notes } } });
        const back = (await api('GET', `appStoreVersions/${V}/appStoreReviewDetail`)).data.attributes.notes;
        say(`Notes: replaced (${notes.length} letters), Apple reads back ${back === notes ? 'the same text' : 'a different text!'}`);
      }
    }
    say(`Reviewer details: contact name ${has('contactFirstName')}, phone ${has('contactPhone')}, email ${has('contactEmail')}, demo user ${has('demoAccountName')}, password ${has('demoAccountPassword')}, sign-in needed ${d.demoAccountRequired}, notes ${d.notes ? `${d.notes.length} letters${/build 4|גרסה 4/i.test(d.notes) ? ', they mention build 4' : ''}` : 'none'}`);
    // a film for the reviewer, in two runs, so that the film itself never passes through this
    // public run: the first reserves it and gives Apple's upload addresses sealed, the bytes go
    // to Apple from elsewhere, and the second says they are there (ATTACH_DONE and ATTACH_MD5)
    if (FILL && process.env.ATTACH_NAME && process.env.SEAL_KEY) {
      const made = await api('POST', 'appStoreReviewAttachments', { data: { type: 'appStoreReviewAttachments', attributes: { fileName: process.env.ATTACH_NAME, fileSize: +process.env.ATTACH_SIZE }, relationships: { appStoreReviewDetail: { data: { type: 'appStoreReviewDetails', id: r.data.id } } } } });
      say(`Reviewer film: reserved, upload sealed: ${seal(JSON.stringify({ id: made.data.id, ops: made.data.attributes.uploadOperations }))}`);
    }
    if (FILL && process.env.ATTACH_DONE) {
      const id = process.env.ATTACH_DONE;
      await api('PATCH', `appStoreReviewAttachments/${id}`, { data: { type: 'appStoreReviewAttachments', id, attributes: { uploaded: true, sourceFileChecksum: process.env.ATTACH_MD5 } } });
      for (let i = 0; i < 24; i++) {
        const a = (await api('GET', `appStoreReviewAttachments/${id}?fields[appStoreReviewAttachments]=fileName,assetDeliveryState`)).data.attributes;
        const st = (a.assetDeliveryState || {}).state;
        if (st === 'COMPLETE' || st === 'FAILED' || i === 23) { say(`Reviewer film ${a.fileName}: ${st}${st === 'FAILED' ? ` ${JSON.stringify(a.assetDeliveryState.errors || [])}` : ''}`); break; }
        await new Promise((ok) => setTimeout(ok, 5000));
      }
    }
    const att = await api('GET', `appStoreReviewDetails/${r.data.id}/appStoreReviewAttachments?fields[appStoreReviewAttachments]=fileName,fileSize,assetDeliveryState`).catch(() => null);
    if (att) say(`Reviewer attachments: ${att.data.map((x) => `${x.attributes.fileName} (${x.attributes.fileSize} bytes, ${(x.attributes.assetDeliveryState || {}).state})`).join(', ') || 'none'}`);
  });

  await step('Age rating', async () => {
    const infos = (await api('GET', `apps/${app.id}/appInfos?fields[appInfos]=appStoreState`)).data;
    let r = null;
    for (const i of infos) r = r || await api('GET', `appInfos/${i.id}/ageRatingDeclaration`).catch(() => null);
    say(`Age rating: ${r && r.data ? 'there is a declaration (the owner checks its answers)' : 'not answered'}`);
    if (r && r.data) say(`Age rating answers now: ${Object.entries(r.data.attributes).map(([k, v]) => `${k}=${v}`).join(', ')}`);
  });

  say(`Version ${version.attributes.versionString}: done. Nothing was sent to App Review.`);
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### App Store page\n\n${said.map((s) => `- ${s}`).join('\n')}\n`);
})().catch((e) => { console.log(`::error::Could not talk to App Store Connect: ${e.name} ${e.message}`); process.exit(1); });
