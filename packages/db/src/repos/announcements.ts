/**
 * Course announcements (spec LMS-192, LMS-193). The rules live in `@learning-hub/core/courses`;
 * this file counts the enrolled learners now, writes the row and reads the live list.
 */
import { and, desc, eq } from 'drizzle-orm'
import {
  validateAnnouncement,
  type AnnouncementError,
  type CourseMember,
} from '@learning-hub/core/courses'
import { getDb, type LearningHubDB } from '../client'
import { courseAnnouncements, courses, enrollments } from '../schema'

export interface AnnouncementView {
  id: number
  courseId: number
  authorId: string
  title: string
  body: string
  postedAt: number
  /** How many learners it reached when it was posted. */
  recipients: number
}

export type AnnouncementFailure =
  AnnouncementError | { code: 'unknown_course' } | { code: 'not_found' }

/** Learners enrolled now. One who left, or only asked to join, is not counted (LMS-192 rule 5). */
export function announcementRecipients(courseId: number, db: LearningHubDB = getDb()): number {
  return db
    .select({ id: enrollments.id })
    .from(enrollments)
    .where(and(eq(enrollments.courseId, courseId), eq(enrollments.state, 'active')))
    .all().length
}

function toView(row: typeof courseAnnouncements.$inferSelect): AnnouncementView {
  return {
    id: row.id,
    courseId: row.courseId,
    authorId: row.authorId,
    title: row.title,
    body: row.body,
    postedAt: row.postedAt,
    recipients: row.recipients,
  }
}

export function postAnnouncement(
  input: { courseId: number; authorId: string; title: string; body: string },
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
): { ok: true; announcement: AnnouncementView } | { ok: false; error: AnnouncementFailure } {
  const course = db
    .select({ id: courses.id })
    .from(courses)
    .where(eq(courses.id, input.courseId))
    .all()[0]
  if (!course) return { ok: false, error: { code: 'unknown_course' } }
  // The route has already proved the author holds the course staff capability, so the author is
  // a teacher here. Members come from current enrolments: one who left is never counted.
  const members: CourseMember[] = db
    .select({ userId: enrollments.userId, state: enrollments.state })
    .from(enrollments)
    .where(eq(enrollments.courseId, input.courseId))
    .all()
    .map((e) => ({
      userId: e.userId,
      role: 'learner' as const,
      enrolled: e.state === 'active',
      withdrawn: e.state === 'left',
    }))
  const checked = validateAnnouncement(
    { title: input.title, body: input.body },
    { userId: input.authorId, role: 'teacher', enrolled: false, withdrawn: false },
    members,
  )
  if (!checked.ok) return { ok: false, error: checked.error }
  const row = db
    .insert(courseAnnouncements)
    .values({
      courseId: input.courseId,
      authorId: input.authorId,
      title: input.title.trim(),
      body: input.body,
      postedAt: now,
      recipients: checked.recipients.length,
    })
    .returning()
    .all()[0]!
  return { ok: true, announcement: toView(row) }
}

/** The live announcements on a course, newest first. A withdrawn one is not listed. */
export function listAnnouncements(
  courseId: number,
  db: LearningHubDB = getDb(),
): AnnouncementView[] {
  return db
    .select()
    .from(courseAnnouncements)
    .where(eq(courseAnnouncements.courseId, courseId))
    .orderBy(desc(courseAnnouncements.postedAt), desc(courseAnnouncements.id))
    .all()
    .filter((row) => row.withdrawnAt === null)
    .map(toView)
}

export function withdrawAnnouncement(
  id: number,
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
): { ok: true } | { ok: false; error: AnnouncementFailure } {
  const row = db.select().from(courseAnnouncements).where(eq(courseAnnouncements.id, id)).all()[0]
  if (!row || row.withdrawnAt !== null) return { ok: false, error: { code: 'not_found' } }
  db.update(courseAnnouncements)
    .set({ withdrawnAt: now })
    .where(eq(courseAnnouncements.id, id))
    .run()
  return { ok: true }
}
