/**
 * Ported to `shoot.mjs` (RV-10): the tax panel.
 *
 * The shot is the `tax` preset in `presets.mjs`, so there is one implementation to fix. This path
 * stays because RUN.md, docs/renders and the wiring backlog name it.
 *
 *   node render-preview/shoot-tax.cjs [--out DIR]
 */
require('./shoot-port.cjs')('tax')
