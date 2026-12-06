/** Split from schema.ts — course announcement delivery (spec 20, LMS-194 to LMS-199, migration 719) */

import { sqliteTable as table, index, integer, text, uniqueIndex } from 'drizzle-orm/sqlite-core'

import { courses } from './04-curriculum'
import { courseAnnouncements } from './48-community-library-items-lane-l9-migration-15'

/**
 * A learner's notification level for one course (LMS-198): 'all', 'important' or 'none'. It covers
 * announcements only, never discussion replies. No teacher query reads this table (rule 6).
 */
export const courseNotificationLevels = table(
  'course_notification_levels',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    courseId: integer('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    userId: text('user_id').notNull(),
    level: text('level').notNull(),
    updatedAt: integer('updated_at').notNull(),
  },
  (t) => [uniqueIndex('course_notification_levels_uq').on(t.courseId, t.userId)],
)

/**
 * What was decided about notifying one learner of one announcement (LMS-194, LMS-199). It records
 * the decision and its reason, never an open or a read: no column here says a learner saw anything.
 * `send_no` is 1 for the first send and counts a re-send as its own action.
 */
export const courseAnnouncementDeliveries = table(
  'course_announcement_deliveries',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    announcementId: integer('announcement_id')
      .notNull()
      .references(() => courseAnnouncements.id, { onDelete: 'cascade' }),
    userId: text('user_id').notNull(),
    sendNo: integer('send_no').notNull().default(1),
    /** A notification-center DeliveryDecision. */
    decision: text('decision').notNull(),
    reason: text('reason').notNull(),
    push: integer('push', { mode: 'boolean' }).notNull(),
    /** When the push goes out; null when it is never pushed. */
    deliverAt: integer('deliver_at'),
    decidedAt: integer('decided_at').notNull(),
  },
  (t) => [
    uniqueIndex('course_announcement_deliveries_uq').on(t.announcementId, t.userId, t.sendNo),
    index('course_announcement_deliveries_decided_idx').on(t.decidedAt),
  ],
)
