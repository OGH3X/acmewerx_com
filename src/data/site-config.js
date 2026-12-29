/*
 * ACMEWERX site configuration
 * Every page, the header, the phone and tablet menu, the footer, and every
 * outside service the site talks to are set here, and only here.
 * Pages and scripts read this frozen object; no address is written into a page.
 * renderHeader.js and renderFooter.js build the header, menu and footer from it.
 *
 * An empty endpoint means "not connected yet": the page shows the visitor a
 * plain message instead of sending anything.
 *
 * To connect a service, put its address in the matching field and publish.
 */

(function () {
  'use strict';

  // icon :: String -> String
  // The inner shapes of a 24x24 menu icon; renderHeader.js draws the frame.
  const ICONS = Object.freeze({
    home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    about: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
    team: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.6"/><path d="M15.5 14.2c3 .2 5.5 2.6 5.5 5.8"/>',
    services: '<rect x="3" y="4" width="18" height="12" rx="1"/><path d="M8 20h8M12 16v4"/>',
    contact: '<path d="M4 6h16v12H4z"/><path d="M4 7l8 6 8-6"/>'
  });

  const SiteConfig = Object.freeze({
    version: '1.2.14',

    // The home page, written from the site root.
    home: 'index.html',

    // Every page of the site and the layout it uses. Addresses are written
    // from the site root. 'main' pages carry the full contact footer;
    // 'account' pages carry the short legal footer.
    pages: Object.freeze([
      Object.freeze({ route: 'index.html', layout: 'main' }),
      Object.freeze({ route: 'about-us/index.html', layout: 'main' }),
      Object.freeze({ route: 'join-the-team/index.html', layout: 'main' }),
      Object.freeze({ route: 'services/index.html', layout: 'main' }),
      Object.freeze({ route: 'privacy-policy/index.html', layout: 'main' }),
      Object.freeze({ route: 'terms-of-use/index.html', layout: 'main' }),
      Object.freeze({ route: 'client-login/index.html', layout: 'account' }),
      Object.freeze({ route: 'reset-password/index.html', layout: 'account' }),
      Object.freeze({ route: 'sign-up/index.html', layout: 'account' }),
      Object.freeze({ route: 'ai-help/index.html', layout: 'account' })
    ]),

    // Header: the logo, the main navigation (also the phone and tablet menu)
    // and the header buttons. A link with an anchor instead of a route points
    // at that section of the page when the page has it, and at the home page's
    // section when it does not.
    header: Object.freeze({
      logo: Object.freeze({ src: 'public/assets/images/logo.svg', alt: 'ACMEWERX', homeAnchor: 'home' }),
      navigation: Object.freeze([
        Object.freeze({ label: 'Home', route: 'index.html', icon: ICONS.home }),
        Object.freeze({ label: 'About Us', route: 'about-us/index.html', icon: ICONS.about }),
        Object.freeze({ label: 'Join the Team', route: 'join-the-team/index.html', icon: ICONS.team }),
        Object.freeze({ label: 'Services', route: 'services/index.html', icon: ICONS.services }),
        Object.freeze({ label: 'Contact', anchor: 'contact', icon: ICONS.contact })
      ]),
      // A button is left off the page it links to.
      actions: Object.freeze([
        Object.freeze({ label: 'Client LogIn', route: 'client-login/index.html', variant: 'secondary' }),
        Object.freeze({ label: '?', route: 'ai-help/index.html', variant: 'help', ariaLabel: 'AI help' })
      ])
    }),

    // Footer. The contact block, logo and tagline show on 'main' pages only.
    footer: Object.freeze({
      anchor: 'contact',
      heading: 'Get Connected with ACMEWERX',
      contact: Object.freeze([
        Object.freeze({ label: 'Mail', lines: Object.freeze(['ACMEWERX, INC.', '1500 N Grant St, Suite 12379', 'Denver, CO 80203']) }),
        Object.freeze({ label: 'Phone', text: '+1 (720) 504-5344', href: 'tel:+17205045344' }),
        Object.freeze({ label: 'Email', text: 'info@acmewerx.com', href: 'mailto:info@acmewerx.com' }),
        Object.freeze({ label: 'Corporate', lines: Object.freeze(['D-U-N-S® 114669392']) })
      ]),
      logo: Object.freeze({ src: 'public/assets/images/acmewerx-logo-v6-color-on-dark.svg', alt: 'ACMEWERX', width: 390, height: 410 }),
      tagline: 'From the Battlefield to the Boardroom',
      copyright: '© 2026 ACMEWERX, INC.',
      legal: Object.freeze([
        Object.freeze({ label: 'Privacy Policy', route: 'privacy-policy/index.html' }),
        Object.freeze({ label: 'Terms of Use', route: 'terms-of-use/index.html' })
      ])
    }),

    // Builderall booking calendar (Set an Appointment buttons).
    booking: Object.freeze({
      url: 'https://booking.builderall.com/c/drwhetsel/acmewerx/6OazWA7N?utm_source=booking&utm_medium=cta&utm_campaign=acmewerx_launch'
    }),

    // Client accounts. Builderall (the CRM) receives sign-ups. Sign-in and
    // password resets need a service that checks passwords.
    accounts: Object.freeze({
      loginEndpoint: '',          // POST { email, password }              -> { ok, redirect }
      resetEndpoint: '',          // POST { email }                         -> { ok }
      inviteVerifyEndpoint: '',   // POST { token }                         -> { ok }
      signUpEndpoint: '',         // POST the onboarding record (sign-up.js) -> { ok, redirect }
      portalUrl: ''               // where a signed-in client is sent when the service gives no redirect
    }),

    // AI Help: the ACMEWERX API that calls Claude with the company's own key.
    // The key lives on the API's server, never in the browser.
    aiHelp: Object.freeze({
      endpoint: '',               // base address, e.g. https://api.acmewerx.com/ai-help
      askPath: '/ask',            // POST { question, history } -> { answer }
      popularPath: '/popular',    // GET                        -> { questions: [{ text, count }] }
      maxHistory: 10,             // earlier messages sent with each question
      maxBubbles: 8               // most-asked questions shown as bubbles
    })
  });

  if (typeof window !== 'undefined') {
    window.AcmewerxSiteConfig = SiteConfig;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = SiteConfig;
  }
}());
