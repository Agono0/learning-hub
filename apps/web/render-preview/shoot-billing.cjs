/**
 * Ported to `shoot.mjs` (RV-10): the billing settings panel.
 *
 * The shot is the `billing` preset in `presets.mjs`, so there is one implementation to fix. This path
 * stays because RUN.md, docs/renders and the wiring backlog name it.
 *
 *   node render-preview/shoot-billing.cjs [--out DIR]
 */
require('./shoot-port.cjs')('billing')
