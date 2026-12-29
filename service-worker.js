/*
 * ACMEWERX service worker
 * Lives at the site root so it can serve every page under it.
 * Registered by src/utilities/service-worker.js.
 *
 * Every rule comes from src/data/cache-policy.js; this file only carries them out.
 * VERSION matches the version in src/data/site-config.js and is written here by
 * tools/stamp.sh. A new version gets a new cache, and the old caches are deleted
 * on activate.
 *
 * Requests to other sites, form posts and AI Help go straight to the network and
 * are never cached.
 *
 * Functional pattern: the policy is chosen by pure functions; the cache and
 * network calls are the effects, at the bottom.
 */

'use strict';

const VERSION = '1.2.13';
importScripts(`src/data/cache-policy.js?v=${VERSION}`);
const POLICY = self.AcmewerxCachePolicy;
const CACHE = `${POLICY.name}-${VERSION}`;

// ---------- Pure functions ----------

// ruleFor :: Policy -> String -> Rule   (first matching rule; unknown paths go to the network)
const ruleFor = (policy) => (path) => policy.rules.find((r) => new RegExp(r.pattern).test(path)) || null;

// stamp :: (Policy, String) -> String -> String   (versioned files carry ?v=<version>)
const stamp = (policy, version) => (path) => {
  const rule = ruleFor(policy)(path);
  return rule && rule.versioned ? `${path}?v=${version}` : path;
};

// pathOf :: URL -> String   (path written from the service worker's folder, the site root)
const pathOf = (url) => url.pathname.slice(new URL('./', self.location).pathname.length);

const PRECACHE = Object.freeze(POLICY.precache.map(stamp(POLICY, VERSION)));

// ---------- Effects ----------

// store :: (Request, Response) -> Promise Response
// Keeps a copy of a good response and hands the response on.
const store = (request, response) => (response && response.ok
  ? caches.open(CACHE).then((cache) => cache.put(request, response.clone())).then(() => response)
  : Promise.resolve(response));

const cacheFirst = (request) => caches.match(request)
  .then((cached) => cached || fetch(request).then((response) => store(request, response)));

const networkFirst = (request) => fetch(request, { cache: 'no-store' })
  .then((response) => store(request, response))
  .catch(() => caches.match(request));

const staleWhileRevalidate = (request) => caches.match(request).then((cached) => {
  const fresh = fetch(request).then((response) => store(request, response)).catch(() => cached);
  return cached || fresh;
});

const strategies = Object.freeze({ 'cache-first': cacheFirst, 'network-first': networkFirst, 'stale-while-revalidate': staleWhileRevalidate });

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

// Drop every ACMEWERX cache that is not this release's.
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys()
    .then((names) => Promise.all(names.filter((name) => name.startsWith('acmewerx-') && name !== CACHE).map((name) => caches.delete(name))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
  const rule = event.request.mode === 'navigate' ? ruleFor(POLICY)('index.html') : ruleFor(POLICY)(pathOf(url));
  if (rule) event.respondWith(strategies[rule.strategy](event.request));
});
