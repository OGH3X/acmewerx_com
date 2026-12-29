/*
 * ACMEWERX layout core
 * The pure functions renderHeader.js and renderFooter.js share: where the
 * current page sits in the site, how to write an address from it, and how to
 * make text safe to put in HTML.
 *
 * Every function here is pure. The only things read from the browser are the
 * two addresses passed in by the renderers.
 */

(function () {
  'use strict';

  const T = window.FlexTypes;

  // escapeHtml :: String -> String
  const escapeHtml = (text) => String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

  // routeFrom :: (String, String) -> String
  // The page's address written from the site root, e.g. 'about-us/index.html'.
  // A folder address ('about-us/' or the root itself) means its index.html.
  const routeFrom = (rootHref, pageHref) => {
    const page = pageHref.split('#')[0].split('?')[0];
    const route = page.indexOf(rootHref) === 0 ? page.slice(rootHref.length) : page;
    return route === '' || route.endsWith('/') ? `${route}index.html` : route;
  };

  // prefixFor :: String -> String
  // How to climb from the page's folder back to the site root: '' or '../'.
  const prefixFor = (route) => '../'.repeat(route.split('/').length - 1);

  // findPage :: (String, Config) -> Maybe Page
  const findPage = (route, config) => T.Maybe.fromNullable(config.pages.find((page) => page.route === route));

  // contextFor :: (String, Config) -> Context
  // Everything a renderer needs to know about the current page. A page that is
  // not listed in the configuration gets the 'main' layout.
  const contextFor = (route, config) => Object.freeze({
    route,
    prefix: prefixFor(route),
    layout: findPage(route, config).map((page) => page.layout).getOrElse('main'),
    home: config.home
  });

  // hrefTo :: (Context, String) -> String
  const hrefTo = (context, route) => `${context.prefix}${route}`;

  // anchorHref :: (Context, String) -> String
  // A section of the page when a 'main' page carries it, else the home page's.
  const anchorHref = (context, anchor) => (context.layout === 'main'
    ? `#${anchor}`
    : `${hrefTo(context, context.home)}#${anchor}`);

  // currentAttr :: (Context, String) -> String
  const currentAttr = (context, route) => (route === context.route ? ' aria-current="page"' : '');

  // scriptRoot :: (String, Number) -> String
  // The site root, worked out from a script's own address and how many
  // folders deep the script sits.
  const scriptRoot = (scriptSrc, depth) => new URL('../'.repeat(depth), scriptSrc).href;

  const AcmewerxLayout = Object.freeze({
    escapeHtml,
    routeFrom,
    prefixFor,
    findPage,
    contextFor,
    hrefTo,
    anchorHref,
    currentAttr,
    scriptRoot
  });

  if (typeof window !== 'undefined') {
    window.AcmewerxLayout = AcmewerxLayout;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = AcmewerxLayout;
  }
}());
