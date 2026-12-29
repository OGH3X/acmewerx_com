/*
 * ACMEWERX service worker registration
 * Registers the site's service worker (/service-worker.js at the site root),
 * which caches pages and files so repeat visits load from the browser.
 *
 * The worker file sits at the root because a service worker can only serve
 * pages at or below its own folder. Its address is worked out from this
 * script's own address, so it is found the same way on every page and host.
 * Where service workers are not available, nothing happens.
 *
 * It also watches the live site-config.js: on the interval set in
 * src/data/cache-policy.js (configCheckMs), it fetches the config and reloads
 * the page when the config's version has changed, so open pages move to a new
 * release.
 */

(function () {
  'use strict';

  const T = window.FlexTypes;

  // ---------- Pure functions ----------

  // workerAddress :: String -> { script :: String, scope :: String }
  // This file is src/utilities/service-worker.js; the root is two folders up.
  const workerAddress = (thisScript) => Object.freeze({
    script: new URL('../../service-worker.js', thisScript).href,
    scope: new URL('../../', thisScript).href
  });

  // configAddress :: String -> String
  // This file is src/utilities/service-worker.js; the config is src/data/site-config.js.
  const configAddress = (thisScript) => new URL('../data/site-config.js', thisScript).href;

  // versionIn :: String -> Maybe String   (the version written in site-config.js)
  const versionIn = (text) => T.Maybe.fromNullable((text.match(/version:\s*'([^']+)'/) || [])[1]);

  // changed :: (String, String) -> Boolean
  const changed = (current, text) => versionIn(text).map((v) => v !== current).getOrElse(false);

  // ---------- Effects ----------

  // register :: { script, scope } -> Task void
  const register = (address) => T.Task.fromPromise(() =>
    window.navigator.serviceWorker.register(address.script, { scope: address.scope }));

  // A page served from a file, or a browser without service workers, skips this.
  const supported = 'serviceWorker' in window.navigator && /^https?:$/.test(window.location.protocol);

  // watchConfigVersion :: (String, String, Number) -> void
  // Checks the live config every `every` ms and reloads the page when its version has changed.
  const watchConfigVersion = (address, current, every) => {
    const check = () => T.Task.fromPromise(() => window.fetch(address, { cache: 'no-store' })
      .then((r) => (r.ok ? r.text() : '')))
      .fork(() => window.setTimeout(check, every),
        (text) => (changed(current, text) ? window.location.reload() : window.setTimeout(check, every)));
    window.setTimeout(check, every);
  };

  const script = T.Maybe.fromNullable(supported ? document.currentScript : null);

  script
    .map((s) => workerAddress(s.src))
    .map((address) => window.addEventListener('load', () =>
      register(address).fork(() => undefined, () => undefined)));

  script
    .chain((s) => T.Maybe.fromNullable(window.AcmewerxCachePolicy).chain((policy) =>
      T.Maybe.fromNullable(window.AcmewerxSiteConfig).map((config) =>
        Object.freeze({ address: configAddress(s.src), current: config.version, every: policy.configCheckMs }))))
    .map((w) => watchConfigVersion(w.address, w.current, w.every));

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = Object.freeze({ workerAddress, configAddress, versionIn, changed });
  }
}());
