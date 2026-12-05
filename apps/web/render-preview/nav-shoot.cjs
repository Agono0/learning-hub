/**
 * Ported to `shoot.mjs` (RV-10): the navigation rail, tab bar and sheet.
 *
 * The shot is the `nav` preset in `presets.mjs`, so there is one implementation to fix. This path
 * stays because RUN.md, docs/renders and the wiring backlog name it.
 *
 *   node render-preview/nav-shoot.cjs [--out DIR]
 */
require('./shoot-port.cjs')('nav')
