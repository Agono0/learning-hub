import type { Migration } from './runner'

/**
 * 746 (allocated in docs/migrations/reserved.md; the head this revives carried 727, which main took for xp-dedupe), the break length a
 * study session was run at.
 *
 * `study_sessions` stored `planned_minutes` and dropped the break length the start request carried,
 * so a finished row could not say what rhythm it was run at, and changing the setting later changed
 * what every past session appeared to have been. One nullable integer, `break_minutes`, is written at
 * start and never updated.
 *
 * No backfill. Rows from before this column have NULL, and so does a session that offered no break
 * (the block was too short); the two cannot be told apart, and nothing fills a row in from today's
 * setting. Still device-local (sync.ts SKIP_TABLES, as noted in 325), so there is no sync shape to
 * change. Additive and idempotent.
 */
export const studySessionBreakMinutesMigration: Migration = {
  id: 746,
  name: 'study-session-break-minutes',
  up(ctx) {
    ctx.addColumn('study_sessions', 'break_minutes', 'INTEGER')
  },
}
