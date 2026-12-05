/**
 * Ported to `shoot.mjs` (RV-10): the three layering screens.
 *
 * The shot is the `layering` preset in `presets.mjs`, so there is one implementation to fix. This path
 * stays because RUN.md, docs/renders and the wiring backlog name it.
 *
 *   node render-preview/shoot-layering.cjs [--out DIR]
 */
require('./shoot-port.cjs')('layering')
