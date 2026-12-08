import type { Migration } from './runner'

/**
 * 763, the marker a moved block needs to survive a rebuild.
 *
 * `PATCH /api/planner/blocks/:id { date }` moves one `planned_blocks` row to another day. The app
 * rebuilds a range from the weekly template, and `replacePlannedBlocks` rebuilt it by deleting every
 * row in the range and inserting the template's - so the next rebuild deleted the moved row and put
 * the block back on the day the template wanted. The learner was told the block moved and a rebalance
 * the next day silently undid it.
 *
 * Three nullable columns are how a row says it was moved: the day and the start minute the template
 * placed it at, and when the move happened. `replacePlannedBlocks` keeps a row that carries them and
 * skips the template's copy of the slot it came from, so the block exists once, where the person put
 * it. A block nobody moved has all three null and behaves exactly as before.
 *
 * Additive and nullable, so no row is rewritten and no default is needed. Number 763: 761 and 762
 * were taken by other lanes when this was written.
 */
export const plannedBlockMovedMarkerMigration: Migration = {
  id: 763,
  name: 'planned-block-moved-marker',
  up(ctx) {
    if (!ctx.hasTable('planned_blocks')) return
    if (!ctx.hasColumn('planned_blocks', 'moved_from_date'))
      ctx.raw.exec('ALTER TABLE "planned_blocks" ADD COLUMN "moved_from_date" TEXT')
    if (!ctx.hasColumn('planned_blocks', 'moved_from_start_minute'))
      ctx.raw.exec('ALTER TABLE "planned_blocks" ADD COLUMN "moved_from_start_minute" INTEGER')
    if (!ctx.hasColumn('planned_blocks', 'moved_at'))
      ctx.raw.exec('ALTER TABLE "planned_blocks" ADD COLUMN "moved_at" TEXT')
  },
}
