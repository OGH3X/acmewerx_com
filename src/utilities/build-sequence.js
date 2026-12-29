/*
 * ACMEWERX build sequence
 * The pinned "Position. Risk. Capital." section on the home page.
 *
 * While the visitor scrolls through the section, it stays in place and the
 * ACMEWERX A logo builds itself in three stages, one for each product line:
 *
 *   01 Position  Wealth Hardening    the outer hexagon is drawn
 *   02 Risk      Risk Management     the inner hexagon is drawn and each corner is marked
 *   03 Capital   Capital Readiness   the A rises from the base and its point lights
 *
 * The step text and the progress bars follow the same scroll progress.
 *
 * Markup (index.html):
 *   [data-build-sequence]  the tall scroll track
 *   [data-build-canvas]    the drawing surface
 *   [data-build-step]      the three step panels, in order
 *   [data-build-fill]      the three progress bar fills, in order
 *   [data-build-hint]      the "Scroll to build it" hint
 *
 * Without JavaScript, with reduced motion, or on a phone, the three steps are
 * shown as a plain list with the finished logo. On a phone the pinned
 * sequence would leave the small logo alone on mostly empty screens.
 *
 * Functional pattern: geometry and drawing plans are pure functions of the
 * scroll progress p (0..1). Canvas drawing and DOM class changes are the only
 * effects, and they run from one place, render().
 */

(function () {
  'use strict';

  const M = window.AcmewerxMotion;

  // ---------- Geometry: the A logo, in its own 390 x 390 drawing units ----------
  // Taken from acmewerx-logo-v6-color-on-dark.svg (polygon points + its 20-unit shift).

  const LOGO = Object.freeze({
    center: Object.freeze({ x: 260, y: 240 }),
    size: 400,
    outer: Object.freeze([[260, 50], [424.5, 145], [424.5, 335], [260, 430], [95.5, 335], [95.5, 145]]),
    inner: Object.freeze([[260, 74], [403.7, 157], [403.7, 323], [260, 406], [116.3, 323], [116.3, 157]]),
    blade: Object.freeze([[260, 92], [372, 352], [322, 352], [260, 206], [198, 352], [148, 352]]),
    bladeTop: 92,
    bladeBase: 352,
    dot: Object.freeze({ x: 260, y: 282, r: 14 })
  });

  const STAGES = 3;

  // ---------- Pure functions ----------

  // closePath :: [[x, y]] -> [[x, y]]
  const closePath = (points) => points.concat([points[0]]);

  // distance :: ([x, y], [x, y]) -> Number
  const distance = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

  // pathLength :: [[x, y]] -> Number
  const pathLength = (points) =>
    points.slice(1).reduce((sum, point, i) => sum + distance(points[i], point), 0);

  // partialPath :: ([[x, y]], Number) -> [[x, y]]
  // The first fraction t (0..1) of a path, ending exactly at the cut point.
  const partialPath = (points, t) => {
    const total = pathLength(points) * M.clamp(t, 0, 1);
    return points.slice(1).reduce((acc, point, i) => {
      const from = points[i];
      const length = distance(from, point);
      if (acc.done) {
        return acc;
      }
      if (acc.walked + length >= total) {
        const f = length === 0 ? 0 : (total - acc.walked) / length;
        const cut = [M.lerp(from[0], point[0], f), M.lerp(from[1], point[1], f)];
        return { points: acc.points.concat([cut]), walked: total, done: true };
      }
      return { points: acc.points.concat([point]), walked: acc.walked + length, done: false };
    }, { points: [points[0]], walked: 0, done: false }).points;
  };

  // stageProgress :: Number -> { outer, inner, blade, dot }
  // Splits the overall progress into what each part of the logo has reached.
  const stageProgress = (p) => Object.freeze({
    outer: M.easeInOutCubic(M.segment(p, 0, STAGES)),
    inner: M.easeInOutCubic(M.segment(p, 1, STAGES)),
    blade: M.easeInOutCubic(M.segment(p, 2, STAGES)),
    dot: M.clamp((M.segment(p, 2, STAGES) - 0.75) / 0.25, 0, 1)
  });

  // activeStep :: Number -> Number
  // Which step (0, 1, 2) the text panel should show.
  const activeStep = (p) => Math.min(STAGES - 1, Math.floor(p * STAGES));

  // fitLogo :: (Number, Number) -> { scale, x, y }
  // Scale and offset that center the logo in a surface of width w and height h.
  const fitLogo = (w, h) => {
    const scale = (Math.min(w, h) * 0.82) / LOGO.size;
    return Object.freeze({
      scale,
      x: w / 2 - LOGO.center.x * scale,
      y: h / 2 - LOGO.center.y * scale
    });
  };

  // ---------- Effects: drawing ----------

  // readPalette :: Element -> Palette
  // Logo colors come from the theme file, so a theme swap recolors the drawing.
  const readPalette = (element) => {
    const style = window.getComputedStyle(element);
    const read = (name, fallback) => style.getPropertyValue(name).trim() || fallback;
    return Object.freeze({
      magenta: read('--logo-magenta', '#e056fd'),
      violet: read('--logo-violet', '#b98cff'),
      cyan: read('--logo-cyan', '#3fe0ff'),
      inner: read('--logo-inner', 'rgba(213, 221, 238, 0.45)'),
      ghost: read('--logo-ghost', 'rgba(213, 221, 238, 0.08)'),
      dot: read('--logo-dot', '#ffffff')
    });
  };

  // tracePath :: (CanvasRenderingContext2D, [[x, y]]) -> Effect void
  const tracePath = (ctx, points) => {
    ctx.beginPath();
    points.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  };

  // hexGradient :: (CanvasRenderingContext2D, Palette) -> CanvasGradient
  const hexGradient = (ctx, palette) => {
    const gradient = ctx.createLinearGradient(95, 50, 425, 430);
    gradient.addColorStop(0, palette.magenta);
    gradient.addColorStop(0.5, palette.violet);
    gradient.addColorStop(1, palette.cyan);
    return gradient;
  };

  // bladeGradient :: (CanvasRenderingContext2D, Palette) -> CanvasGradient
  const bladeGradient = (ctx, palette) => {
    const gradient = ctx.createLinearGradient(0, LOGO.bladeBase, 0, LOGO.bladeTop);
    gradient.addColorStop(0, palette.cyan);
    gradient.addColorStop(0.5, palette.violet);
    gradient.addColorStop(1, palette.magenta);
    return gradient;
  };

  // drawLogo :: (CanvasRenderingContext2D, Number, Number, Number, Palette) -> Effect void
  const drawLogo = (ctx, w, h, p, palette) => {
    const fit = fitLogo(w, h);
    const s = stageProgress(p);

    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.translate(fit.x, fit.y);
    ctx.scale(fit.scale, fit.scale);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // Blueprint: the finished outline, faint, so the visitor sees what is being built.
    ctx.strokeStyle = palette.ghost;
    ctx.lineWidth = 2;
    [LOGO.outer, LOGO.inner, LOGO.blade].forEach((shape) => {
      tracePath(ctx, closePath(shape));
      ctx.stroke();
    });

    // 01 Position: the outer hexagon.
    if (s.outer > 0) {
      ctx.save();
      ctx.shadowColor = palette.violet;
      ctx.shadowBlur = 18;
      ctx.strokeStyle = hexGradient(ctx, palette);
      ctx.lineWidth = 9;
      tracePath(ctx, partialPath(closePath(LOGO.outer), s.outer));
      ctx.stroke();
      ctx.restore();
    }

    // 02 Risk: the inner hexagon, with each corner marked as it is reached.
    if (s.inner > 0) {
      ctx.strokeStyle = palette.inner;
      ctx.lineWidth = 2;
      tracePath(ctx, partialPath(closePath(LOGO.inner), s.inner));
      ctx.stroke();
      LOGO.inner
        .filter((_, i) => s.inner >= i / LOGO.inner.length)
        .forEach(([x, y]) => {
          ctx.beginPath();
          ctx.arc(x, y, 4, 0, Math.PI * 2);
          ctx.fillStyle = palette.cyan;
          ctx.fill();
        });
    }

    // 03 Capital: the A rises from its base.
    if (s.blade > 0) {
      const top = M.lerp(LOGO.bladeBase, LOGO.bladeTop, s.blade);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, top, 520, LOGO.bladeBase - top + 1);
      ctx.clip();
      tracePath(ctx, closePath(LOGO.blade));
      ctx.fillStyle = bladeGradient(ctx, palette);
      ctx.fill();
      ctx.restore();
    }

    // The point of the A lights at the close.
    if (s.dot > 0) {
      ctx.save();
      ctx.globalAlpha = s.dot;
      ctx.shadowColor = palette.dot;
      ctx.shadowBlur = 24 * s.dot;
      ctx.beginPath();
      ctx.arc(LOGO.dot.x, LOGO.dot.y, LOGO.dot.r, 0, Math.PI * 2);
      ctx.fillStyle = palette.dot;
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  };

  // sizeCanvas :: HTMLCanvasElement -> Effect { ctx, w, h }
  const sizeCanvas = (canvas) => {
    const ratio = window.devicePixelRatio || 1;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    return Object.freeze({ ctx, w, h });
  };

  // ---------- Effects: page ----------

  // Phones get the static list. Matches the phone breakpoint in site-motion.css.
  const PHONE_QUERY = '(max-width: 640px)';

  // isPhone :: () -> Boolean   (reads the window; called once at setup)
  const isPhone = () => window.matchMedia(PHONE_QUERY).matches;

  // setup :: Element -> Effect void
  const setup = (track) => {
    const canvas = track.querySelector('[data-build-canvas]');
    const steps = Array.from(track.querySelectorAll('[data-build-step]'));
    const fills = Array.from(track.querySelectorAll('[data-build-fill]'));
    const hint = track.querySelector('[data-build-hint]');
    if (!canvas || !canvas.getContext) {
      return;
    }

    const palette = readPalette(track);

    // surfaceOf :: HTMLCanvasElement -> { ctx, w, h }   (reads the canvas as it is now)
    const surfaceOf = () => Object.freeze({
      ctx: canvas.getContext('2d'),
      w: canvas.clientWidth,
      h: canvas.clientHeight
    });

    // Reduced motion or a phone: draw the finished logo once and leave the steps as a list.
    if (M.prefersReducedMotion() || isPhone()) {
      const finished = sizeCanvas(canvas);
      drawLogo(finished.ctx, finished.w, finished.h, 1, palette);
      return;
    }

    track.classList.add('c-build--live');
    sizeCanvas(canvas);

    // render :: () -> Effect void
    // Everything it draws is read fresh from the page, so nothing is remembered between frames.
    const render = () => {
      const rect = track.getBoundingClientRect();
      const p = M.trackProgress(rect.top, rect.height, window.innerHeight);
      const step = activeStep(p);
      const now = surfaceOf();

      drawLogo(now.ctx, now.w, now.h, p, palette);
      steps.forEach((el, i) => el.classList.toggle('c-build__step--active', i === step));
      fills.forEach((el, i) => el.style.setProperty('--fill', String(M.segment(p, i, STAGES))));
      if (hint) {
        hint.classList.toggle('c-build__hint--hidden', p > 0.04);
      }
    };

    M.frameThrottle([[window, 'scroll']], render);
    M.frameThrottle([[window, 'resize']], () => {
      sizeCanvas(canvas);
      render();
    });
  };

  // init :: () -> Effect void
  const init = () => {
    Array.from(document.querySelectorAll('[data-build-sequence]')).forEach(setup);
  };

  const AcmewerxBuildSequence = Object.freeze({
    init,
    partialPath,
    stageProgress,
    activeStep,
    fitLogo
  });

  if (typeof window !== 'undefined') {
    window.AcmewerxBuildSequence = AcmewerxBuildSequence;
    document.addEventListener('DOMContentLoaded', init);
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = AcmewerxBuildSequence;
  }
}());
