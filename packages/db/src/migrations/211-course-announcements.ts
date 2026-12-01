import type { Migration } from './runner'

/**
 * Slot 211 (lane L9 reserved block 211 to 216). Announcements to a whole course (LMS-192): one row
 * per message, with the recipient count it reached when it was posted. `withdrawn_at` hides it
 * from the course page and keeps the record. Additive and idempotent.
 */
export const courseAnnouncementsMigration: Migration = {
  id: 211,
  name: 'course-announcements',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS course_announcements (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
        author_id TEXT NOT NULL,
        title TEXT NOT NULL,
        body TEXT NOT NULL,
        posted_at INTEGER NOT NULL,
        recipients INTEGER NOT NULL,
        withdrawn_at INTEGER
      );
      CREATE INDEX IF NOT EXISTS course_announcements_course_idx
        ON course_announcements (course_id, posted_at);
    `)
  },
}
