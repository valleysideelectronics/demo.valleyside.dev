/* Pulse: Valleyside's own cookie-free visit counter (see https://valleyside.dev/privacy/#visitor-counts).
   Copy of https://valleyside.dev/pulse.js, hosted here so no script loads from another site. Only the endpoint line differs:
   keep the rest in step with valleyside-site/pulse.js when that changes.
   Sends the page path, the linking site's domain, any utm_ campaign tag, and a few click events to our
   own /api/hit. No cookies, no storage, no IDs. Does nothing when the browser sends Global Privacy Control. */
(() => {
  'use strict';
  const nav = navigator;
  if (nav.globalPrivacyControl || nav.webdriver) return;

  const endpoint = 'https://valleyside.dev/api/hit'; // demo copy: always count on valleyside.dev
  const onDemo = location.hostname === 'demo.valleyside.dev';

  const send = (params) => {
    try {
      const u = new URL(endpoint);
      for (const [k, v] of Object.entries(params)) if (v) u.searchParams.set(k, String(v).slice(0, 200));
      // referrerPolicy: the counter reads which site this is from the Referer, so send just the origin, even on pages
      // that set no-referrer (the cards demo).
      fetch(u.href, { keepalive: true, mode: 'no-cors', credentials: 'omit', cache: 'no-store', referrerPolicy: 'strict-origin' }).catch(() => {});
    } catch (e) { /* counting must never break the page */ }
  };
  const event = (name) => send({ e: name, p: location.pathname });

  let ref = '';
  try { ref = document.referrer ? new URL(document.referrer).hostname : ''; } catch (e) { /* none */ }
  const q = new URLSearchParams(location.search);
  send({ e: 'pv', p: location.pathname, r: ref, us: q.get('utm_source'), um: q.get('utm_medium'), uc: q.get('utm_campaign') });

  // Which link was clicked, as one of a few fixed event names (nothing about the visitor).
  const linkEvent = (a) => {
    let u;
    try { u = new URL(a.href, location.href); } catch (e) { return null; }
    const contact = u.hostname.endsWith('valleyside.dev') && !u.hostname.startsWith('demo.') &&
      (u.pathname === '/contact/' || u.hash === '#contact');
    if (onDemo) return contact ? 'demo_cta_contact' : null;
    if (u.protocol === 'mailto:') return 'cta_email';
    if (u.protocol === 'tel:') return 'cta_phone';
    if (u.hostname === 'demo.valleyside.dev') return 'cta_demo';
    if (u.hostname !== location.hostname) return null;
    if (u.pathname === '/contact/') return 'cta_contact';
    if (u.pathname.startsWith('/support/')) return 'cta_support';
    return null;
  };
  document.addEventListener('click', (ev) => {
    const a = ev.target instanceof Element ? ev.target.closest('a[href]') : null;
    const name = a && linkEvent(a);
    if (name) event(name);
  }, true);

  // Demo site: which demo was opened, and whether anyone tried it (first click inside, once per load).
  if (onDemo) {
    const demo = (location.pathname.match(/^\/(platform|website|booking|cards)\//) || [])[1];
    let from = '';
    try { from = document.referrer ? new URL(document.referrer) : ''; } catch (e) { /* none */ }
    const insideSameDemo = from && from.hostname === location.hostname && from.pathname.startsWith(`/${demo}/`);
    if (demo) {
      if (!insideSameDemo) event(`demo_open_${demo}`); // moving between pages of one demo is not a new open
      document.addEventListener('pointerdown', () => event('demo_interact'), { once: true, capture: true });
    }
  }
})();
