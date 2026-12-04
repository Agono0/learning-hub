/**
 * Ported to `shoot.mjs` (RV-10): the contrast of two labels on the admin page.
 *
 * The shot is the `contrast` preset in `presets.mjs`, so there is one implementation to fix. This path
 * stays because RUN.md, docs/renders and the wiring backlog name it.
 *
 *   node render-preview/measure-contrast.cjs [--out DIR]
 */
require('./shoot-port.cjs')('contrast')
