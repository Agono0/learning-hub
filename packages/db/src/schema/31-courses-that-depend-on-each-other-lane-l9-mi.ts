/** Split from schema.ts — // ─── Courses that depend on each other (lane L9, migration 112) ────────────── */

import {
  sqliteTable as table,
  index,
  integer,
  primaryKey,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core'
import { courses } from './04-curriculum'

// ─── Courses that depend on each other (lane L9, migration 112) ──────────────

/** A course requires another course, completed or passed (LMS-208). */
export const coursePrerequisites = table(
  'course_prerequisites',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    courseId: integer('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    requiresCourseId: integer('requires_course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'restrict' }),
    condition: text('condition').$type<'completed' | 'passed'>().notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [
    uniqueIndex('course_prerequisites_pair_idx').on(t.courseId, t.requiresCourseId),
    index('course_prerequisites_requires_idx').on(t.requiresCourseId),
  ],
)
export type CoursePrerequisiteRow = typeof coursePrerequisites.$inferSelect

/** A learner who had access when a condition was raised keeps it, on record (LMS-209). */
export const coursePrerequisiteExceptions = table(
  'course_prerequisite_exceptions',
  {
    courseId: integer('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    userId: text('user_id').notNull(),
    grantedAt: integer('granted_at').notNull(),
    reason: text('reason').notNull(),
  },
  (t) => [primaryKey({ columns: [t.courseId, t.userId] })],
)

/** One row per notice kind per learner per course, so a notice is sent once (LMS-200, LMS-209). */
export const courseNoticesSent = table(
  'course_notices_sent',
  {
    courseId: integer('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    userId: text('user_id').notNull(),
    kind: text('kind').notNull(),
    sentAt: integer('sent_at').notNull(),
  },
  (t) => [primaryKey({ columns: [t.courseId, t.userId, t.kind] })],
)
