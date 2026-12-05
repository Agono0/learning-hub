/**
 * Ported to `shoot.mjs` (RV-10): the admin console settings page.
 *
 * The shot is the `admin` preset in `presets.mjs`, so there is one implementation to fix. This path
 * stays because RUN.md, docs/renders and the wiring backlog name it.
 *
 *   node render-preview/shoot-admin.cjs [--out DIR]
 */
require('./shoot-port.cjs')('admin')
