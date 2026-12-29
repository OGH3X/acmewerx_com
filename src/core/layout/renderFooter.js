/*
 * ACMEWERX footer
 * Builds the footer from site-config.js. 'main' pages get the full footer
 * with the contact block; 'account' pages get the short legal footer.
 *
 * A page loads this script where the footer belongs, after types.js,
 * site-config.js and layout-core.js. The script puts the footer in its own
 * place, then removes itself, so the page is complete before the scripts
 * below it run.
 *
 * Functional pattern: pure functions turn the configuration and the page's
 * address into HTML; mount, at the bottom, is the one effect.
 */

(function () {
  'use strict';

  const L = window.AcmewerxLayout;

  // ---------- Pure functions ----------

  // legalHTML :: (Context, [LegalLink]) -> HTML
  const legalHTML = (context, links) => '<nav class="c-footer__legal" aria-label="Legal">'
    + links.map((link) => `<a href="${L.escapeHtml(L.hrefTo(context, link.route))}"${L.currentAttr(context, link.route)}>${L.escapeHtml(link.label)}</a>`).join('')
    + '</nav>';

  // contactItemHTML :: ContactItem -> HTML
  // An item is either lines of text or one link.
  const contactItemHTML = (item) => `<div><span class="c-footer__label">${L.escapeHtml(item.label)}</span>`
    + (item.href
      ? `<a href="${L.escapeHtml(item.href)}">${L.escapeHtml(item.text)}</a>`
      : item.lines.map(L.escapeHtml).join('<br>'))
    + '</div>';

  // mainFooterHTML :: (Context, Footer) -> HTML
  const mainFooterHTML = (context, footer) => `<footer id="${L.escapeHtml(footer.anchor)}" class="c-footer"><div class="o-container c-footer__stack">`
    + '<div class="c-footer__contact">'
    + `<h2>${L.escapeHtml(footer.heading)}</h2>`
    + '<address class="c-panel c-footer__contact-grid" data-reveal>'
    + footer.contact.map(contactItemHTML).join('')
    + '</address>'
    + '</div>'
    + `<img src="${L.escapeHtml(L.hrefTo(context, footer.logo.src))}" alt="${L.escapeHtml(footer.logo.alt)}" class="c-footer__logo" width="${footer.logo.width}" height="${footer.logo.height}">`
    + `<p class="c-footer__tagline">${L.escapeHtml(footer.tagline)}</p>`
    + `<p class="c-footer__copyright">${L.escapeHtml(footer.copyright)}</p>`
    + legalHTML(context, footer.legal)
    + '</div></footer>';

  // accountFooterHTML :: (Context, Footer) -> HTML
  const accountFooterHTML = (context, footer) => '<footer class="c-auth__footer">'
    + `<p>${L.escapeHtml(footer.copyright)}</p>`
    + legalHTML(context, footer.legal)
    + '</footer>';

  // renderFooter :: (Context, Config) -> HTML
  const renderFooter = (context, config) => (context.layout === 'account'
    ? accountFooterHTML(context, config.footer)
    : mainFooterHTML(context, config.footer));

  // ---------- Effect ----------

  // mount :: (HTMLScriptElement, Config) -> Effect void
  // Puts the footer where this script sits, then removes the script.
  const mount = (script, config) => () => {
    const root = L.scriptRoot(script.src, 3);
    const context = L.contextFor(L.routeFrom(root, window.location.href), config);
    script.insertAdjacentHTML('beforebegin', renderFooter(context, config));
    script.remove();
  };

  const AcmewerxFooter = Object.freeze({ renderFooter });

  if (typeof window !== 'undefined') {
    window.AcmewerxFooter = AcmewerxFooter;
    if (typeof document !== 'undefined' && document.currentScript) {
      mount(document.currentScript, window.AcmewerxSiteConfig)();
    }
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = AcmewerxFooter;
  }
}());
