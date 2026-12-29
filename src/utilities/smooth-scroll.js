/*
 * ACMEWERX smooth scroll
 * Gives mouse-wheel scrolling a weighted, gliding feel, and glides to
 * in-page links (#services, #about ...). Touch screens, keyboards and
 * scrollbars keep the browser's own scrolling.
 *
 * Off when the visitor has asked for reduced motion, and on touch-first devices.
 *
 * Functional pattern: the easing step (nextPosition) and the wheel-to-target
 * mapping (nextTarget) are pure. Reading and moving the page happen only in
 * the effect functions below them.
 */

(function () {
  'use strict';

  const M = window.AcmewerxMotion;

  // ---------- Configuration ----------

  const CONFIG = Object.freeze({
    ease: 0.1,          // share of the remaining distance covered each frame
    wheelFactor: 1,     // multiplier on the wheel's distance
    lineHeight: 16,     // pixels per line for wheels that report lines
    settle: 0.5         // distance in pixels at which the glide stops
  });

  // ---------- Pure functions ----------

  // wheelDistance :: WheelEvent -> Number
  const wheelDistance = (event) =>
    event.deltaY * (event.deltaMode === 1 ? CONFIG.lineHeight : 1) * CONFIG.wheelFactor;

  // nextTarget :: (Number, Number, Number) -> Number
  const nextTarget = (target, distance, maxScroll) =>
    M.clamp(target + distance, 0, maxScroll);

  // nextPosition :: (Number, Number) -> Number
  const nextPosition = (current, target) =>
    Math.abs(target - current) < CONFIG.settle ? target : M.lerp(current, target, CONFIG.ease);

  // ---------- Effects ----------

  // maxScroll :: () -> Number
  const maxScroll = () =>
    document.documentElement.scrollHeight - window.innerHeight;

  // scrollsOnItsOwn :: Element -> Boolean
  // True when the wheel is over an element that scrolls by itself (a text box,
  // a scrolling panel). Those keep the browser's own scrolling.
  const scrollsOnItsOwn = (element) => {
    if (!element || element === document.body || element === document.documentElement) {
      return false;
    }
    const style = window.getComputedStyle(element);
    const scrollable = /(auto|scroll)/.test(style.overflowY) && element.scrollHeight > element.clientHeight;
    return scrollable || scrollsOnItsOwn(element.parentElement);
  };

  // headerOffset :: () -> Number
  // Reads the scroll-padding-top the stylesheet sets for the sticky header.
  const headerOffset = () =>
    parseFloat(window.getComputedStyle(document.documentElement).scrollPaddingTop) || 0;

  // init :: () -> Effect void
  const init = () => {
    const touchFirst = window.matchMedia('(pointer: coarse)').matches;
    if (M.prefersReducedMotion() || touchFirst) {
      return;
    }

    document.documentElement.classList.add('u-smooth-scroll');
    const T = window.FlexTypes;

    // ownWheel :: WheelEvent -> Boolean   true when this page should glide instead of the browser
    const ownWheel = (event) => !(event.ctrlKey || event.defaultPrevented || scrollsOnItsOwn(event.target));

    // linkTarget :: MouseEvent -> Maybe { id, top }   an in-page link and where its section starts
    const linkTarget = (event) => T.Maybe.fromNullable(event.target.closest ? event.target.closest('a[href^="#"]') : null)
      .chain((link) => T.Maybe.fromNullable(document.getElementById(link.getAttribute('href').slice(1))))
      .map((section) => Object.freeze({
        id: section.id,
        top: section.getBoundingClientRect().top + window.scrollY - headerOffset()
      }));

    // The scroll is a machine: its state is where the page is and where it is headed.
    M.machine({
      initial: { target: window.scrollY, current: window.scrollY, gliding: false },
      sources: (state) => [
        M.fromEvent(window, 'wheel',
          (event) => (ownWheel(event) ? T.Maybe.Just(Object.freeze({ type: 'wheel', delta: wheelDistance(event), max: maxScroll() })) : T.Maybe.Nothing()),
          { prevent: ownWheel }),
        M.fromEvent(document, 'click',
          (event) => linkTarget(event).map((link) => Object.freeze({ type: 'link', link, max: maxScroll() })),
          { prevent: (event) => linkTarget(event).isJust })
      ].concat(state.gliding
        ? [M.nextFrame(() => Object.freeze({ type: 'frame' }))]
        // Keyboard, scrollbar and find-in-page scrolling: follow the browser.
        : [M.fromEvent(window, 'scroll', () => T.Maybe.Just(Object.freeze({ type: 'scroll', y: window.scrollY })))]),
      update: (message) => T.State.modify((state) => {
        if (message.type === 'wheel') {
          return { ...state, target: nextTarget(state.target, message.delta, message.max), gliding: true };
        }
        if (message.type === 'link') {
          return { ...state, target: M.clamp(message.link.top, 0, message.max), gliding: true };
        }
        if (message.type === 'frame') {
          const position = nextPosition(state.current, state.target);
          return { ...state, current: position, gliding: position !== state.target };
        }
        return { target: message.y, current: message.y, gliding: false };
      }),
      render: (previous, next, message) => {
        if (message.type === 'frame') {
          window.scrollTo(0, next.current);
        }
        if (message.type === 'link') {
          window.history.pushState(null, '', '#' + message.link.id);
        }
      }
    });
  };

  const AcmewerxSmoothScroll = Object.freeze({ init, nextTarget, nextPosition });

  if (typeof window !== 'undefined') {
    window.AcmewerxSmoothScroll = AcmewerxSmoothScroll;
    document.addEventListener('DOMContentLoaded', init);
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = AcmewerxSmoothScroll;
  }
}());
