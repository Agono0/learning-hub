/**
 * One export of everything the signed-in learner has (spec LMS-203, LMS-204). The learner is the
 * only input: the id comes from the session, and nothing here takes another person's id. Every
 * course the learner is enrolled in is read through `getCourseRecord`, which already holds back
 * feedback a teacher has not released and keeps a submission a teacher removed from the course
 * view. A course whose record window is over is listed without its work. Other people's
 * submissions are never selected, because every read is filtered by the learner's own id.
 */
import { eq } from 'drizzle-orm'
import { exportFileName, renderLearnerExport, type ExportCourse } from '@learning-hub/core/courses'
import { getDb, type LearningHubDB } from '../client'
import { courses, enrollments } from '../schema'
import { getCourseRecord } from './learner-record'

export interface LearnerExportResult {
  fileName: string
  markdown: string
  counts: { courses: number; submissions: number; certificates: number; expiredCourses: number }
}

export function exportLearnerRecord(
  userId: string,
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
): LearnerExportResult {
  const rows = db
    .select({ e: enrollments, title: courses.title })
    .from(enrollments)
    .innerJoin(courses, eq(enrollments.courseId, courses.id))
    .where(eq(enrollments.userId, userId))
    .all()
    .sort((a, b) => a.title.localeCompare(b.title) || a.e.courseId - b.e.courseId)
  const list: ExportCourse[] = []
  for (const { e, title } of rows) {
    const rec = getCourseRecord(e.courseId, userId, now, undefined, db)
    const expired = rec?.retention.phase === 'expired'
    list.push({
      courseTitle: title,
      enrolment: e.state,
      expired,
      submissions: expired || !rec ? [] : rec.submissions,
      certificate: expired || !rec ? null : rec.certificate,
    })
  }
  return {
    fileName: exportFileName(now),
    markdown: renderLearnerExport({ generatedAt: now, courses: list }),
    counts: {
      courses: list.length,
      submissions: list.reduce((n, c) => n + c.submissions.length, 0),
      certificates: list.filter((c) => c.certificate).length,
      expiredCourses: list.filter((c) => c.expired).length,
    },
  }
}
