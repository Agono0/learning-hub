/**
 * The signed-in learner's own certificates, across courses (spec LMS-229, LMS-231). The learner is
 * the only input. A certificate is listed only for a course the learner is enrolled in (a pending
 * request does not count), so nobody sees a certificate for a course they never joined, and the
 * list never carries another person's data.
 */
import { and, eq, ne } from 'drizzle-orm'
import { displayState, type CertificateDisplayState } from '@learning-hub/core/courses'
import { getDb, type LearningHubDB } from '../client'
import { certificates, courses, enrollments } from '../schema'

export interface MyCertificate {
  courseId: number
  courseTitle: string
  code: string
  state: CertificateDisplayState
  issuedAt: string
  expiresAt: string | null
}

export function listMyCertificates(
  userId: string,
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
): MyCertificate[] {
  return db
    .select({ c: certificates, title: courses.title })
    .from(certificates)
    .innerJoin(courses, eq(certificates.courseId, courses.id))
    .innerJoin(
      enrollments,
      and(
        eq(enrollments.courseId, certificates.courseId),
        eq(enrollments.userId, userId),
        ne(enrollments.state, 'requested'),
      ),
    )
    .where(eq(certificates.userId, userId))
    .all()
    .map(({ c, title }) => ({
      courseId: c.courseId,
      courseTitle: title,
      code: c.code,
      state: displayState(c.state, c.expiresAt, now),
      issuedAt: c.reissuedAt ?? c.issuedAt,
      expiresAt: c.expiresAt,
    }))
    .sort((a, b) => b.issuedAt.localeCompare(a.issuedAt) || a.courseId - b.courseId)
}
