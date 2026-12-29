#!/bin/sh
# FlexNet JSX — release stamp (shell; no Node).
# Cloudflare Pages runs this as the build command on every push from GitHub:
#   Build command: sh tools/stamp.sh && cp deploy/_headers _headers    Build output directory: /
# Reads the version from src/data/site-config.js, then:
#   - adds ?v=<version> to every script and style link in every page (index.html and */index.html;
#     immutable, one-year cache in _headers) except site-config.js, which stays unversioned so it
#     can change without a code release
#   - writes the version into service-worker.js, which gives the new release its own cache
set -eu
V=$(sed -n "s/.*version: '\([^']*\)'.*/\1/p" src/data/site-config.js | head -n 1)
[ -n "$V" ] || { echo "No version found in src/data/site-config.js" >&2; exit 1; }
for P in index.html */index.html; do
  sed -i -E "s#(src|href)=\"((\.\./)?(src|public/assets/styles)/[^\"?]+\.(js|css))(\?v=[^\"]*)?\"#\1=\"\2?v=$V\"#g" "$P"
  sed -i "s#src/data/site-config.js?v=$V#src/data/site-config.js#" "$P"
done
sed -i "s/const VERSION = '[^']*';/const VERSION = '$V';/" service-worker.js
grep -q "const VERSION = '$V';" service-worker.js || { echo "service-worker.js was not stamped" >&2; exit 1; }
echo "Stamped $V"
