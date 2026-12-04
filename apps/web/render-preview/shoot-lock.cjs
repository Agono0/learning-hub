/**
 * Ported to `shoot.mjs` (RV-10): the app lock screen.
 *
 * The shot is the `lock` preset in `presets.mjs`, so there is one implementation to fix. This path
 * stays because RUN.md, docs/renders and the wiring backlog name it.
 *
 *   node render-preview/shoot-lock.cjs [--out DIR]
 */
require('./shoot-port.cjs')('lock')
