import { renderHeader } from './layout/renderHeader.js';
import { renderFooter } from './layout/renderFooter.js';

const byId = (id) => document.getElementById(id);

const getCurrentRoute = () => {
  const hash = window.location.hash || '#/';
  const path = hash.startsWith('#') ? hash.slice(1) : hash;
  return path || '/';
};

const mountShell = (config, route) => {
  renderHeader(config, route);
  renderFooter(config, route);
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

  mountShell(config, getCurrentRoute());
  initRouter(config);
  initMobileNav();

  window.addEventListener('routechange', (event) => {
    const route = event.detail?.path || '/';
    mountShell(config, route);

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
