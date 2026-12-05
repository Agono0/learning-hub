/**
 * Ported to `shoot.mjs` (RV-10): /p/<token> as a stranger sees it.
 *
 * The shot is the `public-reader` preset in `presets.mjs`, so there is one implementation to fix. This path
 * stays because RUN.md, docs/renders and the wiring backlog name it.
 *
 *   node render-preview/shoot-public-reader.cjs [--out DIR]
 */
require('./shoot-port.cjs')('public-reader')
