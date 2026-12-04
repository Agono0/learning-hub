/**
 * Ported to `shoot.mjs` (RV-10): the four diagnostics panels in both languages.
 *
 * The shot is the `diagnostics` preset in `presets.mjs`, so there is one implementation to fix. This path
 * stays because RUN.md, docs/renders and the wiring backlog name it.
 *
 *   node render-preview/shoot.cjs [--out DIR]
 */
require('./shoot-port.cjs')('diagnostics')
