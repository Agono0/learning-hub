import type { Migration } from './runner'

/**
 * 762, the slot a moved block came from.
 *
 * One nullable text column on `planned_blocks`, holding `date:startMinute` of the slot the learner
 * moved the block out of (#5598). Null for every row placed by the template, imported, or moved
 * before this migration, and those rows behave exactly as they did: a rebuild of the week deletes
 * the range and places the template again.
 *
 * Without it a moved block cannot be told apart from a template row, because `placeWeeklyPlan` is
 * pure and knows only the template and the free time. A rebuild then puts a second copy back in the
 * slot the learner moved the block out of. With it, the rebuild keeps the moved row and drops the
 * placement for the slot it names.
 *
 * Nullable with no default, additive only: no existing row is rewritten, and a database without the
 * table is left alone.
 */
export const plannedBlockMovedFromMigration: Migration = {
  id: 762,
  name: 'planned-block-moved-from',
  up(ctx) {
    ctx.addColumn('planned_blocks', 'moved_from', 'TEXT')
  },
}
