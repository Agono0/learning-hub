/**
 * Ported to `shoot.mjs` (RV-10): /billing and /settings/billing in their states.
 *
 * The shot is the `billing-screen` preset in `presets.mjs`, so there is one implementation to fix. This path
 * stays because RUN.md, docs/renders and the wiring backlog name it.
 *
 *   node render-preview/shoot-billing-screen.cjs [--out DIR]
 */
require('./shoot-port.cjs')('billing-screen')
