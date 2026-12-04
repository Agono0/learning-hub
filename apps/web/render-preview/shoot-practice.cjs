/**
 * Ported to `shoot.mjs` (RV-10): /practice in the states #1318 ships.
 *
 * The shot is the `practice` preset in `presets.mjs`, so there is one implementation to fix. This path
 * stays because RUN.md, docs/renders and the wiring backlog name it.
 *
 *   node render-preview/shoot-practice.cjs [--out DIR]
 */
require('./shoot-port.cjs')('practice')
