# ACMEWERX FlexNet JSX

Browser-native ACMEWERX site rebuilt on the FlexNet JSX runtime.

## Run

```bash
bash start.sh
```

Open `http://localhost:8089/`.

## Structure

`index.html`
SPA entry point.

`src/core/site-config.js`
Immutable route, brand, and footer configuration.

`src/core/loader.js`
App bootstrap for shell rendering, routing, and runtime re-initialization.

`src/utilities/router.js`
Hash-based FlexNet router.

`public/views/*`
Migrated ACMEWERX page content as route views.

`public/assets/*`
Preserved ACMEWERX images, styles, vendor scripts, and SPA-safe runtime code.

## Notes

- No Node build step is required to run the site.
- The repo now runs only from the root FlexNet entrypoint.
- The old standalone HTML pages, Node package files, and Alpine-based legacy runtime have been removed.
