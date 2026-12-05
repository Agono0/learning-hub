/**
 * Ported to `shoot.mjs` (RV-10): the diagnostics capacity page.
 *
 * The shot is the `capacity` preset in `presets.mjs`, so there is one implementation to fix. This path
 * stays because RUN.md, docs/renders and the wiring backlog name it.
 *
 *   node render-preview/shoot-capacity.cjs [--out DIR]
 */
require('./shoot-port.cjs')('capacity')
