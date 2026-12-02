import type { Migration } from './runner'

/**
 * Slot 441 (lane L12 reserved block 441 to 448). A pass mark a course sets for itself (LMS-027,
 * LMS-225): one row per course that overrides the mark in its spec, and an audit row for every
 * change with the value before and after. Additive and idempotent. A course with no row keeps the
 * mark in its spec, so nothing existing changes meaning.
 */
export const coursePassMarksMigration: Migration = {
  id: 441,
  name: 'course-pass-marks',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS course_pass_marks (
        course_id INTEGER PRIMARY KEY NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
        pass_mark REAL NOT NULL,
        updated_at INTEGER NOT NULL,
        updated_by TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS course_pass_mark_audit (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
        before_mark REAL,
        after_mark REAL,
        at INTEGER NOT NULL,
        actor_id TEXT NOT NULL,
        certificates_below INTEGER NOT NULL DEFAULT 0
      );
      CREATE INDEX IF NOT EXISTS course_pass_mark_audit_course_idx
        ON course_pass_mark_audit (course_id, at);
    `)
  },
}
