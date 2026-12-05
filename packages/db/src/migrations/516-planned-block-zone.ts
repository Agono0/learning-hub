/**
 * 516, a planned block that says which zone it was made in (spec 19, PLN-275).
 *
 * The day key on a block was already the learner's calendar day, but nothing recorded which
 * zone produced it or what the device's own offset was, so two devices could disagree about a
 * day with no way to tell why. `planning_zone` makes the record self-describing and
 * `device_offset_minutes` is the diagnostic value beside it: it is never used to compute a day,
 * which is the whole point of storing it.
 *
 * Additive and idempotent.
 */
import type { Migration } from './runner'

export const plannedBlockZoneMigration: Migration = {
  id: 516,
  name: 'planned-block-zone',
  up(ctx) {
    ctx.addColumn('planned_blocks', 'planning_zone', 'TEXT')
    ctx.addColumn('planned_blocks', 'device_offset_minutes', 'INTEGER')
  },
}
