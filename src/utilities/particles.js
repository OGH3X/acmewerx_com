/*
 * ACMEWERX particles
 * Points of light that drift, fade in and out at the edges, and lean toward
 * the mouse, as on the current acmewerx.com.
 *
 *   <canvas data-particles
 *           data-particle-quantity="30"    how many points (default 30)
 *           data-particle-staticity="50"   lower = the points follow the mouse more (default 50)
 *           data-particle-ease="50"></canvas>  higher = they follow it more slowly (default 50)
 *
 * The canvas fills its parent; size and place the parent with CSS.
 *
 * Site-wide sky: loading this script is all a page needs. On start it adds
 * one fixed canvas behind the whole page (.c-sky), sized to the
 * window, so every section shows the same moving field. Its point count
 * follows the window's area, and as the page scrolls each point drifts at
 * its own depth, which gives the field a sense of distance.
 *
 * Functional pattern:
 *   - Settings and particles are frozen objects.
 *   - stepParticle is a pure function: it takes one particle, the mouse and the
 *     field size, and returns the particle for the next frame. Nothing is changed in place.
 *   - Drawing, mouse tracking, resizing and the animation loop are the effects,
 *     isolated at the bottom. Each frame hands its new particle list to the next.
 */

(function () {
  'use strict';

  // ---------- Configuration ----------

  const DEFAULTS = Object.freeze({
    quantity: 30,
    staticity: 50,
    ease: 50
  });

  const CONFIG = Object.freeze({
    drift: 0.2,          // maximum drift speed, pixels per frame
    edgeFade: 20,        // distance in pixels over which a point fades at an edge
    fadeInStep: 0.02,    // alpha added each frame while a point fades in
    color: '255, 255, 255',
    skyArea: 14000,      // one point per this many square pixels of window
    skyMin: 30,          // fewest points in the sky
    skyMax: 140,         // most points in the sky
    skyDepth: 0.04       // how strongly scrolling moves a point, per unit of magnetism
  });

  // ---------- Pure functions ----------

  // skyQuantity :: (Number, Number) -> Number
  // How many points the site-wide sky holds for a window of this size.
  const skyQuantity = (w, h) =>
    Math.min(CONFIG.skyMax, Math.max(CONFIG.skyMin, Math.round((w * h) / CONFIG.skyArea)));

  // readSettings :: (DOMStringMap, Number, Number) -> Settings
  const readSettings = (data, w, h) => Object.freeze({
    sky: data.particleSky === 'true',
    quantity: data.particleSky === 'true'
      ? skyQuantity(w, h)
      : Number(data.particleQuantity) || DEFAULTS.quantity,
    staticity: Number(data.particleStaticity) || DEFAULTS.staticity,
    ease: Number(data.particleEase) || DEFAULTS.ease
  });

  // wrap :: (Number, Number) -> Number
  // Keeps a position inside 0..size, entering on one side as it leaves the other.
  const wrap = (value, size) => ((value % size) + size) % size;

  // drawY :: (Particle, Number, Number) -> Number
  // Where a point is drawn once the page's scroll is applied at its depth.
  const drawY = (p, scroll, h) =>
    scroll === 0 ? p.y + p.translateY : wrap(p.y + p.translateY - scroll * p.magnetism * CONFIG.skyDepth, h);

  // createParticle :: (Number, Number, () -> Number) -> Particle
  // random is passed in so the function stays testable.
  const createParticle = (w, h, random) => Object.freeze({
    x: Math.floor(random() * w),
    y: Math.floor(random() * h),
    translateX: 0,
    translateY: 0,
    size: Math.floor(random() * 2) + 1,
    alpha: 0,
    targetAlpha: Math.round((random() * 0.6 + 0.1) * 10) / 10,
    dx: (random() - 0.5) * CONFIG.drift,
    dy: (random() - 0.5) * CONFIG.drift,
    magnetism: 0.1 + random() * 4
  });

  // createParticles :: (Settings, Number, Number, () -> Number) -> [Particle]
  const createParticles = (settings, w, h, random) => Object.freeze(
    Array.from({ length: settings.quantity }, () => createParticle(w, h, random))
  );

  // remap :: (Number, Number, Number, Number, Number) -> Number
  // Maps value from one range to another, never below zero.
  const remap = (value, start1, end1, start2, end2) =>
    Math.max(0, ((value - start1) * (end2 - start2)) / (end1 - start1) + start2);

  // edgeDistance :: (Particle, Number, Number) -> Number
  // How far the point is from the nearest edge of the field.
  const edgeDistance = (p, w, h) => Math.min(
    p.x + p.translateX - p.size,
    w - p.x - p.translateX - p.size,
    p.y + p.translateY - p.size,
    h - p.y - p.translateY - p.size
  );

  // nextAlpha :: (Particle, Number) -> Number
  // Fades a point in to its target brightness, and out as it nears an edge.
  const nextAlpha = (p, edge) => {
    const nearness = remap(edge, 0, CONFIG.edgeFade, 0, 1);
    return nearness > 1
      ? Math.min(p.targetAlpha, p.alpha + CONFIG.fadeInStep)
      : p.targetAlpha * nearness;
  };

  // outside :: (Particle, Number, Number) -> Boolean
  const outside = (p, w, h) =>
    p.x < -p.size || p.x > w + p.size || p.y < -p.size || p.y > h + p.size;

  // stepParticle :: (Settings, Mouse, Number, Number) -> Particle -> Particle
  // One frame of movement: drift, lean toward the mouse, fade at the edges.
  const stepParticle = (settings, mouse, w, h) => (p) => Object.freeze({
    ...p,
    alpha: nextAlpha(p, edgeDistance(p, w, h)),
    x: p.x + p.dx,
    y: p.y + p.dy,
    translateX: p.translateX +
      ((mouse.x / (settings.staticity / p.magnetism)) - p.translateX) / settings.ease,
    translateY: p.translateY +
      ((mouse.y / (settings.staticity / p.magnetism)) - p.translateY) / settings.ease
  });

  // stepField :: (Settings, Mouse, Number, Number, () -> Number, [Particle]) -> [Particle]
  // Moves every point; a point that leaves the field is replaced by a new one.
  const stepField = (settings, mouse, w, h, random, particles) => Object.freeze(
    particles
      .map(stepParticle(settings, mouse, w, h))
      .map((p) => (outside(p, w, h) ? createParticle(w, h, random) : p))
  );

  // mouseInField :: (Number, Number, DOMRect) -> Maybe Mouse
  // The mouse position relative to the field's center, or null when outside it.
  const mouseInField = (clientX, clientY, rect) => {
    const x = clientX - rect.left - rect.width / 2;
    const y = clientY - rect.top - rect.height / 2;
    const inside = Math.abs(x) < rect.width / 2 && Math.abs(y) < rect.height / 2;
    return inside ? Object.freeze({ x, y }) : null;
  };

  // ---------- Effects ----------

  // sizeField :: HTMLCanvasElement -> Effect { ctx, w, h }
  const sizeField = (canvas) => {
    const ratio = window.devicePixelRatio || 1;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    return Object.freeze({ ctx, w, h });
  };

  // drawField :: ({ ctx, w, h }, [Particle], Number) -> Effect void
  const drawField = (field, particles, scroll) => {
    field.ctx.clearRect(0, 0, field.w, field.h);
    particles.forEach((p) => {
      field.ctx.beginPath();
      field.ctx.arc(p.x + p.translateX, drawY(p, scroll, field.h), p.size, 0, Math.PI * 2);
      field.ctx.fillStyle = `rgba(${CONFIG.color}, ${p.alpha})`;
      field.ctx.fill();
    });
  };

  // start :: HTMLCanvasElement -> Effect void
  // Runs the field as a machine. Its state is the settings, the field size,
  // the mouse position and this frame's particles; each frame and each mouse
  // move makes a new state from the old one, and nothing is changed in place.
  const start = (canvas) => {
    const M = window.AcmewerxMotion;
    const T = window.FlexTypes;
    const settingsFor = () => readSettings(canvas.dataset, canvas.clientWidth, canvas.clientHeight);

    // fresh :: () -> Effect State   a new field sized to the canvas as it is now
    const fresh = () => {
      const field = sizeField(canvas);
      const settings = settingsFor();
      return {
        settings,
        w: field.w,
        h: field.h,
        mouse: Object.freeze({ x: 0, y: 0 }),
        particles: createParticles(settings, field.w, field.h, Math.random)
      };
    };

    M.machine({
      initial: fresh(),
      sources: () => [
        M.nextFrame(() => Object.freeze({ type: 'frame', random: Math.random })),
        M.fromEvent(window, 'mousemove', (event) =>
          T.Maybe.fromNullable(mouseInField(event.clientX, event.clientY, canvas.getBoundingClientRect()))
            .map((position) => Object.freeze({ type: 'mouse', position }))),
        M.fromEvent(window, 'resize', () => T.Maybe.Just(Object.freeze({ type: 'resize' })))
      ],
      update: (message) => T.State.modify((state) => {
        if (message.type === 'frame') {
          return { ...state, particles: stepField(state.settings, state.mouse, state.w, state.h, message.random, state.particles) };
        }
        if (message.type === 'mouse') {
          return { ...state, mouse: message.position };
        }
        return fresh();
      }),
      render: (previous, next, message) => (message.type === 'frame'
        ? drawField({ ctx: canvas.getContext('2d'), w: next.w, h: next.h }, previous.particles, next.settings.sky ? window.scrollY : 0)
        : undefined)
    });
  };

  // addSky :: () -> Effect void
  // Adds the one site-wide canvas behind the page, unless the page already has it.
  const addSky = () => {
    if (document.querySelector('.c-sky')) {
      return;
    }
    const sky = document.createElement('div');
    sky.className = 'c-sky';
    sky.setAttribute('aria-hidden', 'true');
    const canvas = document.createElement('canvas');
    canvas.setAttribute('data-particles', '');
    canvas.setAttribute('data-particle-sky', 'true');
    sky.appendChild(canvas);
    document.body.prepend(sky);
  };

  // init :: () -> Effect void
  const init = () => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    addSky();
    document.querySelectorAll('canvas[data-particles]').forEach(start);
  };

  if (typeof window !== 'undefined') {
    window.AcmewerxParticles = Object.freeze({ init });
    document.addEventListener('DOMContentLoaded', init);
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = Object.freeze({
      readSettings,
      skyQuantity,
      wrap,
      drawY,
      createParticles,
      stepParticle,
      stepField,
      nextAlpha,
      edgeDistance,
      mouseInField
    });
  }
}());
