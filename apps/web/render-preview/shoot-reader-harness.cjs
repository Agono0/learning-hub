/**
 * Ported to `shoot.mjs` (RV-10): the reader harness in both flows.
 *
 * The shot is the `reader-harness` preset in `presets.mjs`, so there is one implementation to fix. This path
 * stays because RUN.md, docs/renders and the wiring backlog name it.
 *
 *   node render-preview/shoot-reader-harness.cjs [--out DIR]
 */
require('./shoot-port.cjs')('reader-harness')
