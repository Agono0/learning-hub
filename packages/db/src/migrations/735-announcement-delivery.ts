import type { Migration } from './runner'

/**
 * 717, delivery of a course announcement (spec 20.19, LMS-194, LMS-196, LMS-198, LMS-199).
 *
 * Two new tables and two defaulted columns, nothing existing rewritten:
 *
 *   course_notification_levels         one row per (course, learner): 'all', 'important' or 'none'.
 *   course_announcement_deliveries     one row per (announcement, learner, send): the decision the
 *                                      notification center gave, its reason, whether a push was
 *                                      attempted and when it goes out. There is no column for an
 *                                      open or a read, on purpose (LMS-199).
 *   course_announcements.kind          'routine' by default, so every older row keeps its meaning.
 *   course_announcements.corrects_id   the announcement a correction refers to (LMS-196 rule 4).
 *
 * The number is provisional: the merger reassigns it from the shared counter if another lane took
 * 717 first. Additive and idempotent.
 */
export const announcementDeliveryMigration: Migration = {
  id: 735,
  name: 'announcement-delivery',
  up(ctx) {
    ctx.addColumn('course_announcements', 'kind', "TEXT NOT NULL DEFAULT 'routine'")
    ctx.addColumn('course_announcements', 'corrects_id', 'INTEGER')
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS course_notification_levels (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
        user_id TEXT NOT NULL,
        level TEXT NOT NULL,
        updated_at INTEGER NOT NULL
      );
      CREATE UNIQUE INDEX IF NOT EXISTS course_notification_levels_uq
        ON course_notification_levels (course_id, user_id);
      CREATE TABLE IF NOT EXISTS course_announcement_deliveries (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        announcement_id INTEGER NOT NULL REFERENCES course_announcements(id) ON DELETE CASCADE,
        user_id TEXT NOT NULL,
        send_no INTEGER NOT NULL DEFAULT 1,
        decision TEXT NOT NULL,
        reason TEXT NOT NULL,
        push INTEGER NOT NULL,
        deliver_at INTEGER,
        decided_at INTEGER NOT NULL
      );
      CREATE UNIQUE INDEX IF NOT EXISTS course_announcement_deliveries_uq
        ON course_announcement_deliveries (announcement_id, user_id, send_no);
      CREATE INDEX IF NOT EXISTS course_announcement_deliveries_decided_idx
        ON course_announcement_deliveries (decided_at);
    `)
  },
}
