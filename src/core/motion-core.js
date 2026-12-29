/*
 * ACMEWERX motion core
 * Shared helpers for the site's scroll, motion and page modules.
 *
 * Functional pattern:
 *   - The "Pure functions" block takes values and returns a value. Nothing
 *     outside the function is read or changed.
 *   - No value ever changes. A page that has to remember something over time
 *     (a scroll target, the current step) runs a machine: each event turns the
 *     current state into a new, frozen state through a State transition, the
 *     page is drawn from it, and the machine starts again with the new state.
 *     The old state is never touched; it is simply no longer used.
 *   - The "Effects" block holds the only code that touches the browser.
 */

(function () {
  'use strict';

  const T = window.FlexTypes;

  // ---------- Pure functions ----------

  // clamp :: (Number, Number, Number) -> Number
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  // lerp :: (Number, Number, Number) -> Number
  // Moves from a toward b by the fraction t.
  const lerp = (a, b, t) => a + (b - a) * t;

  // easeOutCubic :: Number -> Number
  const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

  // easeInOutCubic :: Number -> Number
  const easeInOutCubic = (t) =>
    t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  // segment :: (Number, Number, Number) -> Number
  // Maps an overall progress p (0..1) to the local progress of one of `count`
  // equal segments. segment(0.5, 1, 3) is the second third's own 0..1 progress.
  const segment = (p, index, count) => clamp(p * count - index, 0, 1);

  // trackProgress :: (Number, Number, Number) -> Number
  // How far a tall track has scrolled past the top of the viewport, 0..1.
  // top is the track's top relative to the viewport, height its height.
  const trackProgress = (top, height, viewportHeight) =>
    clamp(-top / Math.max(1, height - viewportHeight), 0, 1);

  // ---------- Effects: sources a machine listens to ----------
  // A source is { subscribe :: (emit, AbortSignal) -> Effect void }.
  // It calls emit(message) when something happens, until the signal aborts.

  // fromEvent :: (EventTarget, String, Event -> Maybe msg, Object?) -> Source
  // toMessage returns a Maybe: Nothing means "ignore this event".
  // options.prevent, when given, decides whether to cancel the browser's own action.
  const fromEvent = (target, type, toMessage, options) => Object.freeze({
    subscribe: (emit, signal) => target.addEventListener(type, (event) => {
      // Read the event before cancelling it: cancelling changes event.defaultPrevented.
      const message = toMessage(event);
      if (options && options.prevent && options.prevent(event)) {
        event.preventDefault();
      }
      message.fold(() => undefined, emit);
    }, { signal, passive: !(options && options.prevent) })
  });

  // nextFrame :: (Number -> msg) -> Source
  // Emits once, on the next animation frame, with the frame's time.
  const nextFrame = (toMessage) => Object.freeze({
    subscribe: (emit, signal) => window.requestAnimationFrame((time) => {
      if (!signal.aborted) {
        emit(toMessage(time));
      }
    })
  });

  // fromTask :: (Task e a, (Either e a) -> msg) -> Source
  // Emits once when the task finishes, with its result as an Either.
  const fromTask = (task, toMessage) => Object.freeze({
    subscribe: (emit, signal) => task.fork(
      (error) => (signal.aborted ? undefined : emit(toMessage(T.Either.Left(error)))),
      (value) => (signal.aborted ? undefined : emit(toMessage(T.Either.Right(value))))
    )
  });

  // ---------- Effects: the machine ----------

  // machine :: { initial :: s,
  //              sources :: s -> [Source],
  //              update  :: msg -> State s null,
  //              render  :: (s, s, msg) -> Effect void } -> Effect void
  // Listens to the sources the current state asks for. The first message ends
  // that round: the State transition makes the next state, render draws it,
  // and a new round starts from the next state with its own sources.
  const machine = (spec) => {
    const round = (state) => {
      const controller = new AbortController();
      const emit = (message) => {
        if (controller.signal.aborted) {
          return;
        }
        controller.abort();
        const next = Object.freeze(spec.update(message).exec(state));
        spec.render(state, next, message);
        round(next);
      };
      spec.sources(state).forEach((source) => source.subscribe(emit, controller.signal));
    };
    round(Object.freeze(spec.initial));
  };

  // frameThrottle :: ([[EventTarget, String]], () -> Effect void) -> Effect void
  // Runs `work` at most once per animation frame while the events keep firing
  // (scroll fires far more often than the screen redraws).
  const frameThrottle = (events, work) => machine({
    initial: { pending: true },
    sources: (state) => (state.pending
      ? [nextFrame(() => 'frame')]
      : events.map(([target, type]) => fromEvent(target, type, () => T.Maybe.Just('event')))),
    update: (message) => T.State.put({ pending: message === 'event' }),
    render: (previous, next, message) => (message === 'frame' ? work() : undefined)
  });

  // prefersReducedMotion :: () -> Boolean
  const prefersReducedMotion = () =>
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const AcmewerxMotion = Object.freeze({
    clamp,
    lerp,
    easeOutCubic,
    easeInOutCubic,
    segment,
    trackProgress,
    fromEvent,
    nextFrame,
    fromTask,
    machine,
    frameThrottle,
    prefersReducedMotion
  });

  if (typeof window !== 'undefined') {
    window.AcmewerxMotion = AcmewerxMotion;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = AcmewerxMotion;
  }
}());
