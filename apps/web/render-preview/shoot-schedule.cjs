/**
 * Ported to `shoot.mjs` (RV-10): /schedule and its overdue "Move to today" pill.
 *
 * The shot is the `schedule` preset in `presets.mjs`, so there is one implementation to fix. This path
 * stays because RUN.md, docs/renders and the wiring backlog name it.
 *
 *   node render-preview/shoot-schedule.cjs [--out DIR]
 */
require('./shoot-port.cjs')('schedule')
