import type { Migration } from './runner'

/**
 * Slot 175 (lane L9 block 166 to 185). Extensions and accommodations (LMS-168, LMS-169): the reason
 * code, note and withdrawal time on the existing per-learner due time, one extra-time factor per
 * learner per course, and the course's own end date, which an extension may not pass.
 */
export const assignmentExtensionsMigration: Migration = {
  id: 175,
  name: 'assignment-extensions',
  up(ctx) {
    ctx.addColumn('courses', 'ends_at', 'INTEGER')
    // The extensions table already holds one due time per learner per assignment; it gains the
    // reason code, the internal note and the withdrawal time rather than a second table.
    ctx.addColumn('extensions', 'reason_code', 'TEXT')
    ctx.addColumn('extensions', 'note', "TEXT NOT NULL DEFAULT ''")
    ctx.addColumn('extensions', 'withdrawn_at', 'INTEGER')
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS accommodations (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
        user_id TEXT NOT NULL,
        kind TEXT NOT NULL,
        factor_value INTEGER NOT NULL,
        reason_code TEXT NOT NULL,
        note TEXT NOT NULL DEFAULT '',
        granted_by TEXT NOT NULL,
        granted_at INTEGER NOT NULL,
        withdrawn_at INTEGER,
        hidden_by_learner INTEGER NOT NULL DEFAULT 0
      );
      CREATE INDEX IF NOT EXISTS accommodations_course_idx ON accommodations(course_id, user_id);
    `)
  },
}
