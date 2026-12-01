import type { Migration } from './runner'

/**
 * Slot 179 (lane L9 block 166 to 185). The notice a learner gets when a course is retired, and the
 * cancellation of a notice that is dropped with a stated reason (LMS-180, LMS-181).
 */
export const courseAccessNoticesMigration: Migration = {
  id: 179,
  name: 'course-access-notices',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS course_access_notices (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
        user_id TEXT NOT NULL,
        kind TEXT NOT NULL,
        reason TEXT NOT NULL DEFAULT '',
        created_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS course_access_notices_course_idx
        ON course_access_notices(course_id, user_id);
    `)
  },
}
