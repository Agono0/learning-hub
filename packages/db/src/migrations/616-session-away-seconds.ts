import type { Migration } from './runner'

/**
 * 616, break time past the cap on a focus session record (spec 08 AMB-2504 rule 4: break time is
 * capped at 40 percent of session time in records, and the excess is recorded as away time).
 *
 *   focus_session_records.away_seconds  seconds of break beyond the cap, or null when the break stayed
 *                                       inside it. Rows written before this migration read as null:
 *                                       nothing is guessed for a session that was already recorded.
 *
 * Additive and nullable. Number 616: 615 (vault shred proof chain) is the highest on origin/main.
 */
export const sessionAwaySecondsMigration: Migration = {
  id: 616,
  name: 'session-away-seconds',
  up(ctx) {
    ctx.addColumn('focus_session_records', 'away_seconds', 'INTEGER')
  },
}
