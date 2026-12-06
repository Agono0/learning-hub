import type { Migration } from './runner'

/**
 * 747 (allocated in docs/migrations/reserved.md), the pre-session phone protocol a focus session
 * began with.
 *
 * `/focus` renders five protocol toggles — phone away, notifications off, grayscale, water, one
 * task — and the start request carried none of them, so the checklist stored nothing and gated
 * nothing (#2311). One nullable JSON column, written at start and never updated, so a session row
 * can say what was true when it began.
 *
 * No backfill: rows from before this column have NULL, and nothing fills a row in from today's
 * ticks. Additive and idempotent (`addColumn` checks the table and the column). No index: the
 * column is only read with its own session, never searched.
 */
export const focusSessionProtocolMigration: Migration = {
  id: 747,
  name: 'focus-session-protocol',
  up(ctx) {
    ctx.addColumn('focus_sessions', 'protocol', 'TEXT')
  },
}
