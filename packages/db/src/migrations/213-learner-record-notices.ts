import type { Migration } from './runner'

/**
 * Slot 213 (lane L9 reserved block 211 to 216). The one warning before a learner's record window
 * ends (LMS-200 rule 7): one row per learner and course, written when the learner has seen it, so
 * the warning is shown until it is read and never again. Additive and idempotent.
 */
export const learnerRecordNoticesMigration: Migration = {
  id: 213,
  name: 'learner-record-notices',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS learner_record_notices (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
        user_id TEXT NOT NULL,
        access_ended_at INTEGER NOT NULL,
        warned_at INTEGER NOT NULL
      );
      CREATE UNIQUE INDEX IF NOT EXISTS learner_record_notices_course_user_idx
        ON learner_record_notices (course_id, user_id);
    `)
  },
}
