/**
 * Ported to `shoot.mjs` (RV-10): /settings/billing as a whole page.
 *
 * The shot is the `page` preset in `presets.mjs`, so there is one implementation to fix. This path
 * stays because RUN.md, docs/renders and the wiring backlog name it.
 *
 *   node render-preview/shoot-page.cjs [--out DIR]
 */
require('./shoot-port.cjs')('page')
