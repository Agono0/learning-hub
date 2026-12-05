/**
 * 628, a focus session names the plan block it ran on, and a block remembers how it went (spec 08, F13).
 *
 * `focus_session_records.block_id` points at the block a session was started from. The block keeps
 * its own outcome: `status` (null reads as planned), `partial_seconds` (time banked by an early end)
 * and `actual_seconds` (time actually focused). None of them has a foreign key: a block is replaced
 * by day key and start minute, so a record must keep its link after the block row is gone.
 *
 * Additive and idempotent.
 */
import type { Migration } from './runner'

export const focusBlockLinkMigration: Migration = {
  id: 628,
  name: 'focus-block-link',
  up(ctx) {
    ctx.addColumn('focus_session_records', 'block_id', 'TEXT')
    ctx.addColumn('planned_blocks', 'status', 'TEXT')
    ctx.addColumn('planned_blocks', 'partial_seconds', 'INTEGER')
    ctx.addColumn('planned_blocks', 'actual_seconds', 'INTEGER')
  },
}
