/**
 * Ported to `shoot.mjs` (RV-10): the support panel.
 *
 * The shot is the `support` preset in `presets.mjs`, so there is one implementation to fix. This path
 * stays because RUN.md, docs/renders and the wiring backlog name it.
 *
 *   node render-preview/shoot-support.cjs [--out DIR]
 */
require('./shoot-port.cjs')('support')
