import type { Migration } from './runner'

/**
 * Slot 442 (lane L12 reserved block 441 to 448). The teaching roster a course keeps (LMS-056 roles,
 * LMS-205 a record that survives the teacher leaving): one row per teacher, kept after they leave,
 * and one audit row for every add and removal. Additive and idempotent. No existing table changes,
 * so a course with no rows keeps exactly the behaviour it had.
 */
export const courseTeachersMigration: Migration = {
  id: 442,
  name: 'course-teachers',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS course_teachers (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
        teacher_id TEXT NOT NULL,
        teacher_name TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'co_teacher',
        added_at INTEGER NOT NULL,
        added_by TEXT NOT NULL,
        removed_at INTEGER,
        removed_by TEXT,
        removed_reason TEXT
      );
      CREATE INDEX IF NOT EXISTS course_teachers_course_idx
        ON course_teachers (course_id, removed_at);
      CREATE INDEX IF NOT EXISTS course_teachers_teacher_idx
        ON course_teachers (teacher_id);
      CREATE TABLE IF NOT EXISTS course_teacher_audit (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
        teacher_id TEXT NOT NULL,
        action TEXT NOT NULL,
        role TEXT NOT NULL,
        at INTEGER NOT NULL,
        actor_id TEXT NOT NULL,
        reason TEXT
      );
      CREATE INDEX IF NOT EXISTS course_teacher_audit_course_idx
        ON course_teacher_audit (course_id, at);
    `)
  },
}
