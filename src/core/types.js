/*
 * FlexNet JSX types
 * The five types every ACMEWERX script uses to keep its functions pure.
 *
 *   Maybe   Just(x) | Nothing            a value that may be missing (a DOM lookup)
 *   Either  Right(x) | Left(e)           a result that may be an error (validation, a request)
 *   Task    (reject, resolve) -> void    work that finishes later (fetch); nothing runs until fork
 *   Reader  (env -> a)                   a value that needs an environment (the site configuration)
 *   State   (s -> [a, s])                a change of state described as data: the old state goes in,
 *                                        a result and the next state come out, nothing is changed
 *
 * Every value these functions return is frozen. No value is ever changed after it is made.
 */

(function () {
  'use strict';

  // ---------- Maybe ----------

  // Just :: a -> Maybe a
  const Just = (value) => Object.freeze({
    isJust: true,
    map: (f) => Just(f(value)),
    chain: (f) => f(value),
    getOrElse: () => value,
    fold: (onNothing, onJust) => onJust(value)
  });

  // Nothing :: () -> Maybe a
  const Nothing = () => Object.freeze({
    isJust: false,
    map: () => Nothing(),
    chain: () => Nothing(),
    getOrElse: (fallback) => fallback,
    fold: (onNothing) => onNothing()
  });

  // fromNullable :: a? -> Maybe a
  const fromNullable = (value) => (value === null || value === undefined ? Nothing() : Just(value));

  const Maybe = Object.freeze({ Just, Nothing, fromNullable });

  // ---------- Either ----------
  // ok, value and error are readable fields as well, so a result can be
  // checked with result.ok or folded with result.fold.

  // Right :: a -> Either e a
  const Right = (value) => Object.freeze({
    ok: true,
    value,
    map: (f) => Right(f(value)),
    chain: (f) => f(value),
    fold: (onLeft, onRight) => onRight(value)
  });

  // Left :: e -> Either e a
  const Left = (error) => Object.freeze({
    ok: false,
    error,
    map: () => Left(error),
    chain: () => Left(error),
    fold: (onLeft) => onLeft(error)
  });

  const Either = Object.freeze({ Right, Left });

  // ---------- Task ----------

  // Task :: ((e -> void, a -> void) -> void) -> Task e a
  const Task = (computation) => Object.freeze({
    fork: (reject, resolve) => computation(reject, resolve),
    map: (f) => Task((reject, resolve) => computation(reject, (value) => resolve(f(value)))),
    chain: (f) => Task((reject, resolve) =>
      computation(reject, (value) => f(value).fork(reject, resolve))),
    // toPromise :: () -> Promise a   (for code that awaits)
    toPromise: () => new Promise((resolve, reject) => computation(reject, resolve))
  });

  // Task.of :: a -> Task e a
  const taskOf = (value) => Task((reject, resolve) => resolve(value));

  // Task.fromPromise :: (() -> Promise a) -> Task e a
  // The promise is only created when the task is forked.
  const fromPromise = (makePromise) => Task((reject, resolve) => {
    makePromise().then(resolve, reject);
  });

  const TaskType = Object.freeze({ of: taskOf, fromPromise, make: Task });

  // ---------- Reader ----------

  // Reader :: (env -> a) -> Reader env a
  const Reader = (run) => Object.freeze({
    run,
    map: (f) => Reader((env) => f(run(env))),
    chain: (f) => Reader((env) => f(run(env)).run(env))
  });

  // Reader.ask :: Reader env env
  const ask = Reader((env) => env);

  const ReaderType = Object.freeze({ of: (value) => Reader(() => value), ask, make: Reader });

  // ---------- State (StateT over the identity) ----------

  // State :: (s -> [a, s]) -> State s a
  const State = (run) => Object.freeze({
    run,
    map: (f) => State((s) => {
      const [value, next] = run(s);
      return [f(value), next];
    }),
    chain: (f) => State((s) => {
      const [value, next] = run(s);
      return f(value).run(next);
    }),
    // exec :: s -> s   the next state alone
    exec: (s) => run(s)[1]
  });

  const StateType = Object.freeze({
    of: (value) => State((s) => [value, s]),
    get: State((s) => [s, s]),
    // put :: s -> State s null
    put: (next) => State(() => [null, Object.freeze(next)]),
    // modify :: (s -> s) -> State s null
    modify: (f) => State((s) => [null, Object.freeze(f(s))]),
    make: State
  });

  const FlexTypes = Object.freeze({
    Maybe,
    Either,
    Task: TaskType,
    Reader: ReaderType,
    State: StateType
  });

  if (typeof window !== 'undefined') {
    window.FlexTypes = FlexTypes;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = FlexTypes;
  }
}());
