/*
 * ACMEWERX parallax
 * Glows and images drift at their own speed as the page scrolls, so the
 * page has depth as a visitor moves through it.
 *
 *   data-parallax="0.2"   how far the element drifts against the scroll
 *                         (0 = not at all, 0.2 = one fifth of the distance)
 *
 * The movement is a CSS variable (--parallax-y) that site-motion.css applies
 * with the translate property, so it never fights an element's own transform.
 * With reduced motion, nothing moves.
 */

(function () {
  'use strict';

  const M = window.AcmewerxMotion;

  // MAX_DRIFT :: Number — the farthest, in pixels, any element drifts.
  const MAX_DRIFT = 160;

  // ---------- Pure functions ----------

  // offsetFor :: (DOMRect, Number, Number) -> Number
  // How far an element drifts: its distance from the middle of the window,
  // times its factor, in the opposite direction.
  // The drift is capped so an element far off screen never strays far.
  const offsetFor = (rect, viewportHeight, factor) =>
    M.clamp(-((rect.top + rect.height / 2) - viewportHeight / 2) * factor, -MAX_DRIFT, MAX_DRIFT);

  // ---------- Effects ----------

  // place :: HTMLElement -> Effect void
  const place = (el) => {
    const factor = Number(el.dataset.parallax) || 0;
    const y = offsetFor(el.getBoundingClientRect(), window.innerHeight, factor);
    el.style.setProperty('--parallax-y', `${y.toFixed(1)}px`);
  };

  // init :: () -> Effect void
  const init = () => {
    const elements = Array.from(document.querySelectorAll('[data-parallax]'));
    if (!elements.length || M.prefersReducedMotion()) {
      return;
    }
    M.frameThrottle([[window, 'scroll'], [window, 'resize']], () => elements.forEach(place));
  };

  if (typeof window !== 'undefined') {
    window.AcmewerxParallax = Object.freeze({ init, offsetFor });
    document.addEventListener('DOMContentLoaded', init);
  }
  if (typeof module !== 'undefined' && module.exports && M) {
    module.exports = Object.freeze({ offsetFor });
  }
}());
