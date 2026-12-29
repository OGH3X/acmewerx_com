/*
 * ACMEWERX header
 * Builds the header and the phone and tablet menu from site-config.js.
 *
 * A page loads this script where the header belongs, after types.js,
 * site-config.js and layout-core.js. The script puts the header and the menu
 * in its own place, then removes itself, so the page is complete before the
 * scripts below it run.
 *
 * Functional pattern: pure functions turn the configuration and the page's
 * address into HTML; mount, at the bottom, is the one effect.
 */

(function () {
  'use strict';

  const L = window.AcmewerxLayout;

  // ---------- Pure functions ----------

  // linkHref :: (Context, NavItem) -> String
  const linkHref = (context, item) => (item.anchor
    ? L.anchorHref(context, item.anchor)
    : L.hrefTo(context, item.route));

  // linkCurrent :: (Context, NavItem) -> String
  const linkCurrent = (context, item) => (item.route ? L.currentAttr(context, item.route) : '');

  // logoHTML :: (Context, Config) -> HTML
  // On the home page the logo returns to the top of the page.
  const logoHTML = (context, config) => {
    const logo = config.header.logo;
    const href = context.route === config.home ? `#${logo.homeAnchor}` : L.hrefTo(context, config.home);
    return `<a class="c-header__logo-link" href="${L.escapeHtml(href)}">`
      + `<img src="${L.escapeHtml(L.hrefTo(context, logo.src))}" alt="${L.escapeHtml(logo.alt)}" class="c-header__logo">`
      + '</a>';
  };

  // navHTML :: (Context, [NavItem]) -> HTML
  const navHTML = (context, items) => '<nav class="c-header__nav" aria-label="Main navigation">'
    + items.map((item) => `<a href="${L.escapeHtml(linkHref(context, item))}"${linkCurrent(context, item)}>${L.escapeHtml(item.label)}</a>`).join('')
    + '</nav>';

  // actionHTML :: (Context, Action) -> HTML
  const actionHTML = (context, action) => `<a class="c-button c-button--${L.escapeHtml(action.variant)}" href="${L.escapeHtml(L.hrefTo(context, action.route))}"`
    + (action.ariaLabel ? ` aria-label="${L.escapeHtml(action.ariaLabel)}"` : '')
    + `>${L.escapeHtml(action.label)}</a>`;

  // actionsHTML :: (Context, [Action]) -> HTML
  // A button is left off the page it links to.
  const actionsHTML = (context, actions) => '<div class="c-header__actions">'
    + actions.filter((action) => action.route !== context.route).map((action) => actionHTML(context, action)).join('')
    + '</div>';

  // headerHTML :: (Context, Config) -> HTML
  const headerHTML = (context, config) => '<header class="c-header"><div class="o-container c-header__bar">'
    + logoHTML(context, config)
    + navHTML(context, config.header.navigation)
    + actionsHTML(context, config.header.actions)
    + '</div></header>';

  // iconHTML :: String -> HTML
  const iconHTML = (shapes) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
    + shapes
    + '</svg>';

  // tabBarHTML :: (Context, [NavItem]) -> HTML
  // The bottom icon menu for phones and tablets: the same links as the header.
  const tabBarHTML = (context, items) => '<nav class="c-tab-bar" aria-label="Main navigation">'
    + items.map((item) => `<a href="${L.escapeHtml(linkHref(context, item))}"${linkCurrent(context, item)}>${iconHTML(item.icon)}<span>${L.escapeHtml(item.label)}</span></a>`).join('')
    + '</nav>';

  // renderHeader :: (Context, Config) -> HTML
  const renderHeader = (context, config) => headerHTML(context, config) + tabBarHTML(context, config.header.navigation);

  // ---------- Effect ----------

  // mount :: (HTMLScriptElement, Config) -> Effect void
  // Puts the header and menu where this script sits, then removes the script.
  const mount = (script, config) => () => {
    const root = L.scriptRoot(script.src, 3);
    const context = L.contextFor(L.routeFrom(root, window.location.href), config);
    script.insertAdjacentHTML('beforebegin', renderHeader(context, config));
    script.remove();
  };

  const AcmewerxHeader = Object.freeze({ renderHeader });

  if (typeof window !== 'undefined') {
    window.AcmewerxHeader = AcmewerxHeader;
    if (typeof document !== 'undefined' && document.currentScript) {
      mount(document.currentScript, window.AcmewerxSiteConfig)();
    }
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = AcmewerxHeader;
  }
}());
