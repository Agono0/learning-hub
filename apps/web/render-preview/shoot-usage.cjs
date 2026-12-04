/**
 * Ported to `shoot.mjs` (RV-10): the billing usage section.
 *
 * The shot is the `usage` preset in `presets.mjs`, so there is one implementation to fix. This path
 * stays because RUN.md, docs/renders and the wiring backlog name it.
 *
 *   node render-preview/shoot-usage.cjs [--out DIR]
 */
require('./shoot-port.cjs')('usage')
