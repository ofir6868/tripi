// Affiliate links (Travelpayouts) — one table for the browser and the server.
//
// TripMaker's Travelpayouts account (partner 766283, project "Tripmaker" = trs 567116)
// is approved for the brands below. A link to one of them goes out through tp.media,
// which credits the click and redirects to the very page the link named — the traveller
// lands where they would have landed anyway. Hosts that are not in the table (Booking,
// Agoda, GetYourGuide…: not approved for this project yet) stay bare. Never add a brand
// here before its program shows as connected in the dashboard: a tp.media link for a
// program we are not in redirects fine and earns nothing, which is worse than honest.
//
// campaign_id is the program's id in Travelpayouts; p is the program's link id. Both
// were read off links generated in the dashboard on Dec 11 2026.
//
// The /about pages disclose these links (lib/about.js). Wrapped links carry
// rel="sponsored" where we render them.
(function (root) {
  const MARKER = '766283';
  const TRS = '567116';

  const PROGRAMS = [
    { brand: 'Airalo', host: 'airalo.com', campaign_id: 541, p: 8310 },
    { brand: 'Yesim', host: 'yesim.app', campaign_id: 224, p: 5998 },
    { brand: 'Klook', host: 'klook.com', campaign_id: 137, p: 4110 },
    { brand: 'Tiqets', host: 'tiqets.com', campaign_id: 89, p: 2074 },
    { brand: 'Localrent', host: 'localrent.com', campaign_id: 87, p: 2043 },
    { brand: 'Kiwitaxi', host: 'kiwitaxi.com', campaign_id: 1, p: 647 },
    // AirHelp (flight delay compensation, joined Dec 12 2026). Custom deep links are not
    // offered for it, so p is the id of its compensation search widget (8679); a tp.media
    // link with it was checked on Dec 12 to land on airhelp.com with the Travelpayouts
    // affiliate parameters and our marker.
    { brand: 'AirHelp', host: 'airhelp.com', campaign_id: 120, p: 8679 },
  ];

  // Airalo sells by country page; the slug is the English name. Only the countries we
  // are sure of get a direct page — anything else lands on the store's front door, which
  // is a worse link than a wrong one is a broken one.
  const AIRALO_SLUGS = {
    jp: 'japan', th: 'thailand', us: 'united-states', gb: 'united-kingdom', it: 'italy', fr: 'france', es: 'spain',
    pt: 'portugal', gr: 'greece', de: 'germany', nl: 'netherlands', at: 'austria', ch: 'switzerland', cz: 'czech-republic',
    hu: 'hungary', pl: 'poland', hr: 'croatia', tr: 'turkey', cy: 'cyprus', ge: 'georgia', ae: 'united-arab-emirates',
    vn: 'vietnam', kh: 'cambodia', la: 'laos', id: 'indonesia', my: 'malaysia', sg: 'singapore', ph: 'philippines',
    kr: 'south-korea', tw: 'taiwan', cn: 'china', hk: 'hong-kong', in: 'india', lk: 'sri-lanka', np: 'nepal',
    au: 'australia', nz: 'new-zealand', ca: 'canada', mx: 'mexico', br: 'brazil', ar: 'argentina', cl: 'chile',
    pe: 'peru', co: 'colombia', cr: 'costa-rica', za: 'south-africa', ma: 'morocco', eg: 'egypt', ke: 'kenya',
    tz: 'tanzania', ie: 'ireland', be: 'belgium', dk: 'denmark', se: 'sweden', no: 'norway', fi: 'finland', is: 'iceland',
    ro: 'romania', bg: 'bulgaria', rs: 'serbia', me: 'montenegro', al: 'albania', mt: 'malta', ee: 'estonia', lv: 'latvia',
    lt: 'lithuania', sk: 'slovakia', si: 'slovenia', jo: 'jordan', om: 'oman', qa: 'qatar', mv: 'maldives', mu: 'mauritius',
    sc: 'seychelles', do: 'dominican-republic', cu: 'cuba', pa: 'panama', gt: 'guatemala', uz: 'uzbekistan', kz: 'kazakhstan',
    am: 'armenia', az: 'azerbaijan', mn: 'mongolia', bt: 'bhutan', ec: 'ecuador', bo: 'bolivia', uy: 'uruguay',
  };

  function hostOf(url) {
    try { return new URL(url).hostname.toLowerCase(); } catch { return ''; }
  }

  function programFor(url) {
    const host = hostOf(url);
    if (!host) return null;
    return PROGRAMS.find((pr) => host === pr.host || host.endsWith('.' + pr.host)) || null;
  }

  // the tp.media form of a link to an approved brand; any other link comes back as it was
  function wrap(url) {
    const pr = programFor(url);
    if (!pr || !/^https:\/\//i.test(String(url))) return url;
    return `https://tp.media/r?campaign_id=${pr.campaign_id}&marker=${MARKER}&p=${pr.p}&trs=${TRS}` +
      `&u=${encodeURIComponent(url)}`;
  }

  const isWrapped = (url) => /^https:\/\/tp\.media\/r\?/.test(String(url || ''));

  const api = { MARKER, TRS, PROGRAMS, AIRALO_SLUGS, programFor, wrap, isWrapped };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Affiliate = api;
})(typeof self !== 'undefined' ? self : this);
