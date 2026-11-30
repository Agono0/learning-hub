import type { Migration } from './runner'

/**
 * Slot 112 belongs to lane L9 (courses and social, block 112 to 117). Numbers follow merge order,
 * so rebase onto the next free number only if the integrator says so. Adds the cross-course
 * prerequisite table (LMS-208), the recorded exceptions for learners who had access when a
 * condition was raised (LMS-209), and the once-only notice log (LMS-200, LMS-209). Nothing
 * existing is modified and every step is idempotent.
 */
export const courseDependenciesMigration: Migration = {
  id: 112,
  name: 'course-dependencies',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS course_prerequisites (id INTEGER PRIMARY KEY AUTOINCREMENT, course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE, requires_course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE RESTRICT, condition TEXT NOT NULL CHECK (condition IN ('completed', 'passed')), created_at INTEGER NOT NULL, CHECK (course_id <> requires_course_id));
      CREATE TABLE IF NOT EXISTS course_prerequisite_exceptions (course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE, user_id TEXT NOT NULL, granted_at INTEGER NOT NULL, reason TEXT NOT NULL, PRIMARY KEY (course_id, user_id));
      CREATE TABLE IF NOT EXISTS course_notices_sent (course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE, user_id TEXT NOT NULL, kind TEXT NOT NULL, sent_at INTEGER NOT NULL, PRIMARY KEY (course_id, user_id, kind));
    `)
    ctx.createIndex(
      'course_prerequisites_pair_idx',
      'course_prerequisites',
      ['course_id', 'requires_course_id'],
      { unique: true },
    )
    ctx.createIndex('course_prerequisites_requires_idx', 'course_prerequisites', [
      'requires_course_id',
    ])
  },
}
