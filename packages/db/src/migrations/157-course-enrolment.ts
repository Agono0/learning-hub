import type { Migration } from './runner'

/**
 * Slot 157 belongs to lane L9 (block 150 to 157). Enrolment (LMS-083): the courses table had no
 * published or archived state and no enrolment rule, so those three columns land here, and
 * `enrollments` holds one row per learner per course with its state, the times that matter and the
 * last activity the learner's course list shows. No price column exists on purpose.
 */
export const courseEnrolmentMigration: Migration = {
  id: 157,
  name: 'course-enrolment',
  up(ctx) {
    const cols = ctx.raw.prepare(`PRAGMA table_info("courses")`).all() as Array<{ name: string }>
    const has = (name: string) => cols.some((c) => c.name === name)
    if (!has('enrollment_mode')) {
      ctx.raw.exec(`ALTER TABLE courses ADD COLUMN enrollment_mode TEXT NOT NULL DEFAULT 'open';`)
    }
    if (!has('published_at')) {
      ctx.raw.exec(`ALTER TABLE courses ADD COLUMN published_at INTEGER;`)
    }
    if (!has('archived_at')) {
      ctx.raw.exec(`ALTER TABLE courses ADD COLUMN archived_at INTEGER;`)
    }
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS enrollments (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
        user_id TEXT NOT NULL,
        state TEXT NOT NULL,
        enrolled_at INTEGER,
        requested_at INTEGER,
        left_at INTEGER,
        last_activity_at INTEGER
      );
      CREATE UNIQUE INDEX IF NOT EXISTS enrollments_course_user_idx ON enrollments(course_id, user_id);
      CREATE INDEX IF NOT EXISTS enrollments_user_idx ON enrollments(user_id);
    `)
  },
}
