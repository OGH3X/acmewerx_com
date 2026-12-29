/*
 * ACMEWERX count-up
 * Counts a figure up from zero when it scrolls into view.
 *
 *   <strong data-count>56%</strong>
 *
 * The HTML always holds the final figure, so the page reads correctly without
 * JavaScript, with reduced motion, and to screen readers. The module reads the
 * number, its decimals and any text around it ("$", "%"), then animates.
 */

(function () {
  'use strict';

  const M = window.AcmewerxMotion;

  // ---------- Configuration ----------

  const CONFIG = Object.freeze({
    duration: 1400   // milliseconds
  });

  // ---------- Pure functions ----------

  // parseFigure :: String -> Maybe { prefix, value, decimals, suffix }
  // Returns null when the text holds no number.
  const parseFigure = (text) => {
    const match = /^(\D*?)(\d+(?:\.\d+)?)(.*)$/.exec(text.trim());
    if (!match) {
      return null;
    }
    const decimals = match[2].includes('.') ? match[2].split('.')[1].length : 0;
    return Object.freeze({
      prefix: match[1],
      value: parseFloat(match[2]),
      decimals,
      suffix: match[3]
    });
  };

  // formatFigure :: ({ prefix, decimals, suffix }, Number) -> String
  const formatFigure = (figure, value) =>
    figure.prefix + value.toFixed(figure.decimals) + figure.suffix;

  // figureAt :: ({ value }, Number) -> Number
  // The figure's value at time fraction t (0..1), eased so it slows at the end.
  const figureAt = (figure, t) => figure.value * M.easeOutCubic(M.clamp(t, 0, 1));

  // ---------- Effects ----------

  // run :: (Element, Figure) -> Effect void
  const run = (element, figure) => {
    const start = window.performance.now();
    const frame = (now) => {
      const t = (now - start) / CONFIG.duration;
      element.textContent = formatFigure(figure, figureAt(figure, t));
      if (t < 1) {
        window.requestAnimationFrame(frame);
      } else {
        element.textContent = formatFigure(figure, figure.value);
      }
    };
    window.requestAnimationFrame(frame);
  };

  // init :: () -> Effect void
  const init = () => {
    if (M.prefersReducedMotion() || !('IntersectionObserver' in window)) {
      return;
    }

    const targets = Array.from(document.querySelectorAll('[data-count]'))
      .map((element) => [element, parseFigure(element.textContent)])
      .filter(([, figure]) => figure !== null);

    // figureFor :: Element -> Figure   (looks the element up in the frozen list)
    const figureFor = (element) => targets.find(([target]) => target === element)[1];

    const observer = new IntersectionObserver((entries) => {
      entries
        .filter((entry) => entry.isIntersecting)
        .forEach((entry) => {
          run(entry.target, figureFor(entry.target));
          observer.unobserve(entry.target);
        });
    }, { threshold: 0.6 });

    targets.forEach(([element, figure]) => {
      element.setAttribute('aria-label', element.textContent);
      element.textContent = formatFigure(figure, 0);
      observer.observe(element);
    });
  };

  const AcmewerxCountUp = Object.freeze({ init, parseFigure, formatFigure, figureAt });

  if (typeof window !== 'undefined') {
    window.AcmewerxCountUp = AcmewerxCountUp;
    document.addEventListener('DOMContentLoaded', init);
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = AcmewerxCountUp;
  }
}());
