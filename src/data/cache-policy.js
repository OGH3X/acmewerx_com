/* FlexNet JSX — cache policy (data).
   One source for every caching rule: the service worker reads it in the browser; the Cloudflare
   Pages headers (deploy/_headers) and the ?v= URLs stamped by tools/stamp.sh follow it.
   Release path: GitHub -> Cloudflare Pages (build command: sh tools/stamp.sh && cp deploy/_headers _headers).
   Rules are tried in order; the first whose pattern matches a path wins. Paths are written from the site root. */
(() => {
  const CachePolicy = Object.freeze({
    name: 'acmewerx',

    // Strategies: network-first | cache-first | stale-while-revalidate. maxAge is in seconds.
    rules: Object.freeze([
      Object.freeze({ id: 'worker', pattern: '^/?service-worker\\.js$', strategy: 'network-first', maxAge: 0, immutable: false, versioned: false }),
      Object.freeze({ id: 'config', pattern: '^/?src/data/site-config\\.js$', strategy: 'network-first', maxAge: 300, immutable: false, versioned: false }),
      Object.freeze({ id: 'html', pattern: '(^/?$|/$|\\.html$)', strategy: 'stale-while-revalidate', maxAge: 3600, immutable: false, versioned: false }),
      Object.freeze({ id: 'code', pattern: '\\.(js|css)$', strategy: 'cache-first', maxAge: 31536000, immutable: true, versioned: true }),
      Object.freeze({ id: 'images', pattern: '\\.(png|jpe?g|webp|svg|ico)$', strategy: 'cache-first', maxAge: 2592000, immutable: false, versioned: false }),
      Object.freeze({ id: 'fonts', pattern: '\\.(woff2?)$', strategy: 'cache-first', maxAge: 31536000, immutable: true, versioned: false })
    ]),

    // Files the service worker stores at install. Code files get ?v=<version> added, as in the pages.
    precache: Object.freeze([
      './',
      'about-us/',
      'ai-help/',
      'client-login/',
      'join-the-team/',
      'privacy-policy/',
      'reset-password/',
      'services/',
      'sign-up/',
      'terms-of-use/',
      'index.html',
      'about-us/index.html',
      'ai-help/index.html',
      'client-login/index.html',
      'join-the-team/index.html',
      'privacy-policy/index.html',
      'reset-password/index.html',
      'services/index.html',
      'sign-up/index.html',
      'terms-of-use/index.html',
      'favicon.ico',
      'public/assets/styles/site-about.css',
      'public/assets/styles/site-account.css',
      'public/assets/styles/site-base.css',
      'public/assets/styles/site-legal.css',
      'public/assets/styles/site-motion.css',
      'public/assets/styles/site-theme-dark.css',
      'src/core/form-core.js',
      'src/core/layout/layout-core.js',
      'src/core/layout/renderFooter.js',
      'src/core/layout/renderHeader.js',
      'src/core/motion-core.js',
      'src/core/types.js',
      'src/data/site-config.js',
      'src/utilities/ai-help.js',
      'src/utilities/build-sequence.js',
      'src/utilities/client-login.js',
      'src/utilities/count-up.js',
      'src/utilities/parallax.js',
      'src/utilities/particles.js',
      'src/utilities/reset-password.js',
      'src/utilities/reveal.js',
      'src/utilities/service-worker.js',
      'src/utilities/sign-up.js',
      'src/utilities/smooth-scroll.js',
      'src/data/cache-policy.js',
      'public/assets/fonts/inter-latin-400-normal.woff2',
      'public/assets/fonts/inter-latin-500-normal.woff2',
      'public/assets/fonts/inter-latin-700-normal.woff2',
      'public/assets/fonts/inter-latin-800-normal.woff2'
    ]),

    // Headers on every response. Cloudflare provides ETag and Brotli/gzip compression.
    server: Object.freeze({ etag: true, vary: 'Accept-Encoding', compression: Object.freeze(['br', 'gzip']) }),

    // CDN purge (.github/workflows/cdn-purge.yml). Credentials are GitHub secrets, never this file.
    cdn: Object.freeze({
      provider: 'cloudflare',
      origin: 'https://acmewerx.com',
      zoneEnv: 'CLOUDFLARE_ZONE_ID',
      tokenEnv: 'CLOUDFLARE_API_TOKEN'
    }),

    // Open pages re-check the live config this often (ms) and reload when its version changes.
    configCheckMs: 300000
  });

  if (typeof self !== 'undefined') { self.AcmewerxCachePolicy = CachePolicy; }
  if (typeof module !== 'undefined' && module.exports) { module.exports = CachePolicy; }
})();
