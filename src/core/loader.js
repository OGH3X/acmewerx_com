import { renderHeader } from './layout/renderHeader.js';
import { renderFooter } from './layout/renderFooter.js';

// ============================================================================
// Pure Utility Functions
// ============================================================================

/**
 * Get element by ID
 * @pure
 * @param {String} id - Element ID
 * @returns {HTMLElement|null}
 */
const byId = (id) => document.getElementById(id);

const getCurrentRoutePath = () => {
  const hash = window.location.hash || '';
  if (!hash || hash === '#' || hash === '#/') {
    return window.location.pathname || '/';
  }
  const raw = hash.startsWith('#') ? hash.slice(1) : hash;
  const anchorIndex = raw.indexOf('#');
  const pathOnly = anchorIndex >= 0 ? raw.slice(0, anchorIndex) : raw;
  return pathOnly || '/';
};

const emitConsoleEasterEgg = () => {
  try {
    const jokes = Object.freeze([
      'In theory, theory and practice are equivalent. In practice, entropy files an appeal.',
      'All models are wrong; the useful ones pay technical debt on time.',
      'Correlation is not causation, but it is often enough to start a funding meeting.',
      'If your architecture diagram has no feedback loop, it is fiction.',
      'The second law of legacy systems: complexity never decreases, it only gets better documentation.',
      'A distributed system is one where the failure domain includes your assumptions.',
      'Adding "AI" to the roadmap does not reduce Shannon entropy, but it does increase slide entropy.'
    ]);

    const safeIndex = (() => {
      if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
        const buf = new Uint32Array(1);
        crypto.getRandomValues(buf);
        return buf[0] % jokes.length;
      }
      return Math.floor(Math.random() * jokes.length);
    })();

    console.log('%cWelcome, fellow systems thinker.', 'color:#ff9a2f;font-size:17px;font-weight:700;');
    console.log(`%cKitBaroness says: "${jokes[safeIndex]}"`, 'color:#f2ece5;font-size:13px;line-height:1.5;');
    console.log('%c- Hidden in plain sight for the technically literate.', 'color:#b9b0a7;font-size:11px;');
    console.log('%cSincerely, KitBaroness · DevOps', 'color:#ff9a2f;font-size:12px;font-weight:600;');

  } catch (_) {
    // Ignore console restrictions in locked-down contexts.
  }
};

const sanitizeFlexNetLocalStorage = () => {
  if (typeof window === 'undefined' || !window.localStorage) return;
  const keysToClear = Object.freeze([
    'flexnet-admin-state',
    'flexnet-sidebar-collapsed'
  ]);
  keysToClear.forEach((key) => {
    try {
      localStorage.removeItem(key);
    } catch (_) {
      // Ignore storage errors in restricted contexts.
    }
  });
};

const mountShell = (config, route) => {
  renderHeader(config, route);
  renderFooter(config, route);
};

const getDocumentTitle = (route) => {
  if (route === '/' || route === '/index.html') {
    return 'ACMEWERX - From the Battlefield to the Boardroom';
  }
  return 'ACMEWERX | Comprehensive AI Digital Transformation Services';
};

const setDocumentTitle = (route) => {
  document.title = getDocumentTitle(route);
};

const initRouter = (config) => {
  if (!window.FlexNetRouter) {
    console.warn('[Loader] FlexNetRouter not loaded');
    return;
  }

  window.FlexNetRouter.init(config, {
    containerId: 'content-placeholder',
    enableClickHandling: true,
    enableHashChange: true
  });
};

const initMobileNav = () => {
  document.addEventListener('click', (event) => {
    const toggle = event.target.closest('#mobile-nav-toggle');
    const mobileNav = byId('mobile-nav');

    if (toggle && mobileNav) {
      event.preventDefault();
      const isHidden = mobileNav.classList.contains('hidden');
      mobileNav.classList.toggle('hidden', !isHidden);
      toggle.setAttribute('aria-expanded', isHidden ? 'true' : 'false');
      return;
    }

    if (mobileNav && !mobileNav.classList.contains('hidden') && !event.target.closest('#mobile-nav')) {
      mobileNav.classList.add('hidden');
      const headerToggle = byId('mobile-nav-toggle');
      if (headerToggle) {
        headerToggle.setAttribute('aria-expanded', 'false');
      }
    }
  });
};

const initializeApp = () => {
  const config = window.FlexNetSiteConfig?.config;
  if (!config) {
    console.error('[Loader] Missing site configuration');
    return;
  }

  sanitizeFlexNetLocalStorage();
  emitConsoleEasterEgg();

  const initialRoute = getCurrentRoutePath();
  mountShell(config, initialRoute);
  setDocumentTitle(initialRoute);
  initRouter(config);
  initMobileNav();

  window.addEventListener('routechange', (event) => {
    const route = event.detail?.path || '/';
    mountShell(config, route);
    setDocumentTitle(route);

    if (window.AcmewerxRuntime?.init) {
      window.AcmewerxRuntime.init();
    }
  });

  if (window.AcmewerxRuntime?.init) {
    window.AcmewerxRuntime.init();
  }
};

window.addEventListener('DOMContentLoaded', initializeApp);

export { initializeApp };
