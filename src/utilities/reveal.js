/*
 * ACMEWERX reveal
 * Fades and lifts elements into place as they scroll into view.
 *
 *   data-reveal        on any element that should reveal itself
 *   data-reveal-group  on a parent whose [data-reveal] children reveal one
 *                      after another (cards, steps)
 *
 * The motion itself is CSS (site-motion.css). This module only decides when:
 * it marks <html> as u-motion-ready, gives each grouped child its place in the
 * order, and adds .u-revealed when the element enters the viewport.
 * Without JavaScript, or with reduced motion, everything is simply shown.
 */

(function () {
  'use strict';

  const M = window.AcmewerxMotion;

  // ---------- Pure functions ----------

  // groupIndexes :: [Element] -> [[Element, Number]]
  // Pairs each child of a group with its place in the group.
  const groupIndexes = (children) => children.map((child, index) => [child, index]);

  // ---------- Effects ----------

  // revealAll :: [Element] -> Effect void
  const revealAll = (elements) => elements.forEach((el) => el.classList.add('u-revealed'));

  // init :: () -> Effect void
  const init = () => {
    const elements = Array.from(document.querySelectorAll('[data-reveal]'));

    if (M.prefersReducedMotion() || !('IntersectionObserver' in window)) {
      revealAll(elements);
      return;
    }

    // Stagger order inside each group, as a CSS variable the transition reads.
    Array.from(document.querySelectorAll('[data-reveal-group]')).forEach((group) => {
      groupIndexes(Array.from(group.querySelectorAll('[data-reveal]')))
        .forEach(([child, index]) => child.style.setProperty('--reveal-index', String(index)));
    });

    document.documentElement.classList.add('u-motion-ready');

    const observer = new IntersectionObserver((entries) => {
      entries
        .filter((entry) => entry.isIntersecting)
        .forEach((entry) => {
          entry.target.classList.add('u-revealed');
          observer.unobserve(entry.target);
        });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.12 });

    elements.forEach((el) => observer.observe(el));
  };

  const AcmewerxReveal = Object.freeze({ init, groupIndexes });

  if (typeof window !== 'undefined') {
    window.AcmewerxReveal = AcmewerxReveal;
    document.addEventListener('DOMContentLoaded', init);
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = AcmewerxReveal;
  }
}());
