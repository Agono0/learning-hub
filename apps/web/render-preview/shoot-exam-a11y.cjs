/**
 * Ported to `shoot.mjs` (RV-10): the exam sitting screen and pre-start sheet in Arabic.
 *
 * The shot is the `exam-a11y` preset in `presets.mjs`, so there is one implementation to fix. This path
 * stays because RUN.md, docs/renders and the wiring backlog name it.
 *
 *   node render-preview/shoot-exam-a11y.cjs [--out DIR]
 */
require('./shoot-port.cjs')('exam-a11y')
