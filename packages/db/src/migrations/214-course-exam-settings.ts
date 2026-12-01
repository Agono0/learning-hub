import type { Migration } from './runner'

/**
 * Slot 214 (lane L9 reserved block 211 to 216). The retake rules of a course's final exam
 * (LMS-224): an optional gap between attempts and an optional attempt limit. Both are null by
 * default, which means no gap and no limit. Attempts themselves stay in `course_exam_attempts`
 * and are never edited. Additive and idempotent.
 */
export const courseExamSettingsMigration: Migration = {
  id: 214,
  name: 'course-exam-settings',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS course_exam_settings (
        course_id INTEGER PRIMARY KEY NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
        cooldown_minutes INTEGER,
        max_attempts INTEGER,
        updated_at INTEGER NOT NULL,
        updated_by TEXT NOT NULL
      );
    `)
  },
}
