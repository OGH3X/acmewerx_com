# ACMEWERX webAPP

This folder is the ACMEWERX website, acmewerx.com, version 1.2.13, built in FlexNet JSX (Functional JavaScript). It is a static site of ten pages: there is no server code and no Node.js. It loads nothing from outside services, and its fonts are served from `public/assets/fonts`. The header, the phone menu and the footer of every page are built from `src/data/site-config.js`.

The release path is GitHub to Cloudflare Pages. The caching rules live in one place, `src/data/cache-policy.js`, and `deploy/_headers`, `service-worker.js` and `tools/stamp.sh` follow it.

## What is in this folder

| Path | What it does |
|:-|:-|
| `index.html` and each page folder | The ten pages, each in its own folder as `index.html`. The folders are `about-us`, `services`, `join-the-team`, `ai-help`, `client-login`, `sign-up`, `reset-password`, `privacy-policy` and `terms-of-use`. |
| `favicon.ico` | The site icon. |
| `service-worker.js` | Caches the site in the browser by the rules in `cache-policy.js`. Each version gets its own cache, `acmewerx-<version>`, and older caches are deleted. It must stay at the site root so it can serve every page. |
| `src/data/site-config.js` | The site's configuration: pages, navigation, footer, contacts, the AI Help settings and the `version`. |
| `src/data/cache-policy.js` | Every caching rule, the files stored at install, the CDN origin (`https://acmewerx.com`) and how often open pages check for a new version (every 5 minutes). |
| `src/core`, `src/utilities` | The site's code. `src/utilities/service-worker.js` registers the service worker and watches the live config's version. |
| `public/assets` | Images, styles and the self-hosted fonts with their licence file. |
| `deploy/_headers` | Cloudflare Pages cache headers, matching `cache-policy.js`. |
| `tools/stamp.sh` | The build step. It reads the version, stamps `?v=<version>` on the script and style links in every page and writes the version into `service-worker.js`. |
| `.github/workflows/cdn-purge.yml` | A GitHub Action, run by hand, that clears Cloudflare's cache. |
| `docs/ai-help-api.md` | The contract for the AI Help service. |

## Putting the site into production

1. Create a GitHub repository and put the contents of this folder at its root, so that `index.html` and `tools/stamp.sh` sit at the top level.
2. In Cloudflare, create a Pages project connected to that repository and set:
   - Production branch: the repository's main branch.
   - Build command: `sh tools/stamp.sh && cp deploy/_headers _headers`
   - Build output directory: `/`
   
   Cloudflare Pages reads `_headers` only from the root of the build output, so the build command copies `deploy/_headers` there.
3. Add the custom domain `acmewerx.com` to the Pages project. This is the origin set in `cache-policy.js` and in `cdn-purge.yml`. The service worker only works over https.
4. In the GitHub repository settings, add two Actions secrets for the CDN purge workflow:
   - `CLOUDFLARE_ZONE_ID`: the zone of the domain.
   - `CLOUDFLARE_API_TOKEN`: a token with the Zone > Cache Purge permission.
   
   They are never put in any file.
5. Push to the main branch. Cloudflare runs the build command and deploys. The build log ends with `Stamped <version>`.

## Releasing a change

Change what is needed, bump `version` in `src/data/site-config.js`, and push. The build stamps the new version on every script and style link in every page and gives the service worker a new cache. Pages that are already open check `site-config.js` every 5 minutes and reload when its version has changed. Every change needs a version bump, including a change to `site-config.js` alone. If a new page or code file is added, add it to the `precache` list in `cache-policy.js`; a new page also needs its two rules in `deploy/_headers`.

Cloudflare Pages clears its own cache on every deploy. To clear it outside a deploy, run the CDN purge workflow from the repository's Actions tab with scope `global`, `section` or `route`.

## AI Help

AI Help answers through the Claude connection of the claude.ai artifact. On the live site it answers through an ACMEWERX AI Help service.

`docs/ai-help-api.md` in this folder is the service contract. ACMEWERX-INC/Design Documents/ai-help-production-ttp.md is the procedure for taking AI Help live, including verification, rollback and its stop rule.

Until the service is live, leave `aiHelp.endpoint` in `src/data/site-config.js` empty. Setting it to the service's base address switches AI Help to the service, and blanking it takes AI Help offline at once.

## Checking a deployment

Open each page of the live site in a browser and confirm the following:

- The page loads with no console errors.
- The header, phone menu and footer appear.
- No request goes to any address but the site's own.
- The fonts load.
- The service worker is active, its cache is named `acmewerx-<version>`, and `self.AcmewerxCachePolicy` is present.
- With the network switched off, a reload still shows the page.

## Rolling back

Revert the commit in GitHub and push. Bump `version` in the revert as well, so that browsers holding the newer copy are moved back.
