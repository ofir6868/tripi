// Product analytics + session replay (PostHog), active only when the server has
// POSTHOG_KEY configured — without it this file does nothing, same contract as
// push.js. Privacy posture: every input is masked in recordings, anything tagged
// .ph-mask (user's name in the header) or .copyable (share codes) has its text
// hidden, the auth modal is excluded from capture entirely (ph-no-capture in
// common.js), and users are identified by numeric id only — no email or name
// ever reaches PostHog. Not loaded on /admin, which renders other users' emails.
(async () => {
  // the privacy page (/privacy) sets this; respecting it before the SDK even loads
  // means no request ever leaves the browser for an opted-out user
  if (localStorage.getItem('tm_analytics_optout') === '1') return;
  // Apple lets an app collect how it is used only from people who agreed to it (guideline
  // 5.1.1(ii)), and the iPhone app does not ask: nothing here runs inside it (common.js TM_APP)
  if (document.documentElement.classList.contains('tm-app')) return;

  // Vercel Web Analytics alongside PostHog: cookieless page counts with referrer and
  // UTM, served from our own domain, so ad blockers that drop PostHog's script still
  // count here — and the numbers can be read through Vercel's API without a dashboard.
  // Production hosts only; a local or preview run has no /_vercel route to answer it.
  if (/^(www\.)?tripmaker\.co\.il$/.test(location.hostname)) {
    window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };
    const va = document.createElement('script');
    va.src = '/_vercel/insights/script.js';
    va.defer = true;
    document.head.appendChild(va);
  }

  const unkey = (s) => String(s).replace(/((?:#|%23)mine)(?:=|%3D)[\w-]*/gi, '$1');
  let cfg;
  try {
    cfg = await (await fetch('/api/analytics/config')).json();
  } catch {
    return; // offline / server hiccup — analytics is never worth an error
  }
  if (!cfg || !cfg.enabled || !cfg.key) return;

  // PostHog serves the library from a per-region assets host mirroring the API host
  const assets = cfg.host.replace('.i.posthog.com', '-assets.i.posthog.com');
  const s = document.createElement('script');
  s.src = assets + '/static/array.js';
  s.async = true;
  s.onload = () => {
    if (!window.posthog || !posthog.init) return;
    posthog.init(cfg.key, {
      api_host: cfg.host,
      defaults: '2025-05-24',
      person_profiles: 'identified_only',
      // one pageview per load: the explicit capture below is the one that counts (it
      // carries visit_source). Left on, the SDK also fired its own at init and every
      // page was counted twice. Pageleave is kept on by name, since its default
      // follows capture_pageview.
      capture_pageview: false,
      capture_pageleave: true,
      // Page speed as visitors get it ($web_vitals: LCP, FCP, INP, CLS). Asked for by name:
      // PostHog's own switch for it was never turned on, and the "performance capture" that
      // is on there is only the network timing inside recordings.
      capture_performance: { web_vitals: true },
      session_recording: {
        maskAllInputs: true,
        maskTextSelector: '.ph-mask, .copyable',
        maskCapturedNetworkRequestFn: (r) => { if (r && r.name) r.name = unkey(r.name); return r; },
      },
      // The key in a maker's own link never gets this far: page-shell.js takes it off the
      // address before this file is even asked for. But the browser's own timing of the
      // page may still name the address it was opened with, so nothing leaves with one in it.
      before_send: (ev) => {
        try { const s = JSON.stringify(ev); return s.includes('mine=') ? JSON.parse(unkey(s)) : ev; } catch { return ev; }
      },
    });

    // ---- acquisition: where a visit came from is a property, not a guess.
    // visit_source rides on every event of this load (register), and the first
    // source that ever brought this browser here is stamped once onto the person
    // after identify — so signups can be broken down by their original channel.
    // App-generated share links carry utm_source (invite / trip_share / referral);
    // everything else falls back to the referrer. 'internal' (same-host referrer,
    // e.g. a hard navigation between pages) never overwrites a real source.
    const params = new URLSearchParams(location.search);
    const visitSource = (() => {
      const utm = params.get('utm_source');
      if (utm) return utm.slice(0, 60);
      if (params.get('ref')) return 'referral';
      if (params.get('join')) return 'invite';
      if (!document.referrer) return 'direct';
      try {
        const host = new URL(document.referrer).hostname;
        if (host === location.hostname) return 'internal';
        if (/(^|\.)google\./.test(host)) return 'organic_search';
        return host.replace(/^www\./, '');
      } catch { return 'direct'; }
    })();
    if (visitSource !== 'internal') {
      posthog.register({ visit_source: visitSource, visit_medium: params.get('utm_medium') || null });
    }
    let firstTouch = null;
    try {
      firstTouch = JSON.parse(localStorage.getItem('tm_first_touch') || 'null');
      if (!firstTouch && visitSource !== 'internal') {
        firstTouch = {
          source: visitSource,
          medium: params.get('utm_medium') || null,
          landing: location.pathname,
          ts: new Date().toISOString(),
        };
        localStorage.setItem('tm_first_touch', JSON.stringify(firstTouch));
      }
    } catch { /* no storage — visit_source still rides the session's events */ }

    // The load's pageview, sent here and not by the SDK so it carries visit_source.
    posthog.capture('$pageview');

    // The team and our own test browser are not visitors: PostHog's cohort "Internal / Test
    // users" is whoever carries this property, and nobody did until 2026-12-23, so every
    // count "without the team" had the team in it. A yes on the person, no details.
    const markOurs = () => {
      if (/Claude-Agent/.test(navigator.userAgent) || (TRIPMAKER.user && TRIPMAKER.user.is_admin === true)) {
        posthog.setPersonProperties({ $internal_or_test_user: true });
      }
    };

    const identify = () => {
      if (TRIPMAKER.user && TRIPMAKER.user.id != null) {
        posthog.identify('user_' + TRIPMAKER.user.id);
        // set-once: the person keeps the channel that first brought them, however
        // many times this runs — which lets signed_up (server-side) join to it
        if (firstTouch) {
          posthog.setPersonProperties({}, {
            first_source: firstTouch.source,
            first_medium: firstTouch.medium,
            first_landing: firstTouch.landing,
            first_touch_at: firstTouch.ts,
          });
        }
      }
      markOurs();
    };
    identify();

    // login can complete without a page load (authOnSuccess callbacks), and logout
    // must drop the identity before the shared-device next user shows up
    const saveAuth = TRIPMAKER.saveAuth.bind(TRIPMAKER);
    TRIPMAKER.saveAuth = (token, user) => { saveAuth(token, user); identify(); };
    const logout = TRIPMAKER.logout.bind(TRIPMAKER);
    TRIPMAKER.logout = () => { try { posthog.reset(); } catch { /* recorder gone — proceed */ } logout(); };
  };
  document.head.appendChild(s);
})();
