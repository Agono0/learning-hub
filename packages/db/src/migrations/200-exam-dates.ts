import type { Migration } from './runner'

/**
 * 200, exam dates as first-class records (lane L8, spec 24/06 ARE-080).
 *
 * Extends the existing `exam_dates` table: an optional clock and zone, a link
 * to an exam profile, the workspace that shared the date, notes, a plan weight
 * and the archived marker for a passed date. Every column is additive with a
 * default, so pre-existing rows read as untimed, unzoned, unlinked dates.
 */
export const examDatesMigration: Migration = {
  id: 200,
  name: 'exam-dates',
  up(ctx) {
    ctx.addColumn('exam_dates', 'time', 'TEXT')
    ctx.addColumn('exam_dates', 'zone_id', 'TEXT')
    ctx.addColumn('exam_dates', 'profile_id', 'INTEGER')
    ctx.addColumn('exam_dates', 'workspace_id', 'TEXT')
    ctx.addColumn('exam_dates', 'notes', "TEXT NOT NULL DEFAULT ''")
    ctx.addColumn('exam_dates', 'weight', 'INTEGER NOT NULL DEFAULT 1')
    ctx.addColumn('exam_dates', 'archived_at', 'TEXT')
    ctx.createIndex('exam_dates_archived_idx', 'exam_dates', ['archived_at'])
    ctx.createIndex('exam_dates_profile_idx', 'exam_dates', ['profile_id'])
  },
}
