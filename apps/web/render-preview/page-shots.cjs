/**
 * Ported to `shoot.mjs` (RV-10): the delivery and rules sections on their own.
 *
 * The shot is the `page-sections` preset in `presets.mjs`, so there is one implementation to fix. This path
 * stays because RUN.md, docs/renders and the wiring backlog name it.
 *
 *   node render-preview/page-shots.cjs [--out DIR]
 */
require('./shoot-port.cjs')('page-sections')
