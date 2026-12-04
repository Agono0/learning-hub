/**
 * Ported to `shoot.mjs` (RV-10): /reading/book/<id> on a running dev server.
 *
 * The shot is the `reader` preset in `presets.mjs`, so there is one implementation to fix. This path
 * stays because RUN.md, docs/renders and the wiring backlog name it.
 *
 *   node render-preview/shoot-reader.cjs [--out DIR]
 */
require('./shoot-port.cjs')('reader')
