/**
 * What a learner keeps after a course (spec LMS-200, LMS-201). One read for the signed-in learner's
 * own record in one course: their submissions (including ones a teacher removed from the course
 * view), the feedback released to them, the history of any regrade, their certificate, and where the
 * retention window stands. The learner is always the caller; no function takes another person's id
 * from a request.
 */
import { and, asc, desc, eq, inArray, isNull, or } from 'drizzle-orm'
import {
  DEFAULT_RETENTION,
  markAttribution,
  retentionState,
  teachingLine,
  type RecordEndReason,
  type RetentionConfig,
  type RetentionState,
} from '@learning-hub/core/courses'
import { getDb, type LearningHubDB } from '../client'
import { listTeachingRoster } from './course-teachers'
import type { ContentScope } from './content-scope'
import {
  assignments,
  certificates,
  courses,
  enrollments,
  feedback,
  gradeChanges,
  learnerRecordNotices,
  submissions,
} from '../schema'

export interface RecordSubmission {
  id: number
  assignmentTitle: string
  reference: string
  versionNo: number
  submittedAt: number
  text: string | null
  files: { name: string; bytes: number }[]
  /** A teacher removed it from the course view. The learner's copy stays. */
  removedFromCourse: boolean
  feedback: {
    total: number | null
    overallNote: string
    releasedAt: number
    /**
     * Who gave it, by name, even after that teacher left the course (LMS-205 rule 3). Null only for
     * a mark released before the releasing account was recorded, where no name can be recovered.
     */
    givenBy: { teacherId: string; name: string } | null
  } | null
  corrections: { previousTotal: number; newTotal: number; reason: string; at: number }[]
}

export interface CourseRecord {
  courseId: number
  courseTitle: string
  enrolled: boolean
  accessEndedAt: number | null
  endReason: RecordEndReason | null
  retention: RetentionState
  windowDays: number
  /** The warning is due and the learner has not yet read it. */
  warningDue: boolean
  submissions: RecordSubmission[]
  certificate: { code: string; issuedAt: string } | null
  /** No teacher is left. The learner still reads this record; only new enrolments pause. */
  unstaffed: boolean
}

/** When course access ended for this learner, and why: the earliest of leaving, retiring, ending. */
function accessEnd(
  enrolment: { leftAt: number | null } | undefined,
  course: { retiredAt: number | null; endsAt: number | null },
  now: number,
): { at: number; reason: RecordEndReason } | null {
  const candidates: { at: number; reason: RecordEndReason }[] = []
  if (enrolment?.leftAt) candidates.push({ at: enrolment.leftAt, reason: 'withdrawn' })
  if (course.retiredAt) candidates.push({ at: course.retiredAt, reason: 'course_retired' })
  if (course.endsAt && course.endsAt <= now) {
    candidates.push({ at: course.endsAt, reason: 'course_ended' })
  }
  candidates.sort((a, b) => a.at - b.at)
  return candidates[0] ?? null
}

export function getCourseRecord(
  courseId: number,
  userId: string,
  now: number = Date.now(),
  config: RetentionConfig = DEFAULT_RETENTION,
  db: LearningHubDB = getDb(),
  scope?: ContentScope,
): CourseRecord | null {
  // The row this returns is the caller's own, so the catalogue's draft rule does not belong here: a
  // learner keeps their record when a course is unpublished. What the row needs is the workspace
  // half, so another named workspace's course id answers unknown_course (#7089).
  const course = db
    .select()
    .from(courses)
    .where(
      and(
        eq(courses.id, courseId),
        scope
          ? or(isNull(courses.workspaceId), eq(courses.workspaceId, scope.workspaceId))
          : undefined,
      ),
    )
    .all()[0]
  if (!course) return null
  const enrolment = db
    .select()
    .from(enrollments)
    .where(and(eq(enrollments.courseId, courseId), eq(enrollments.userId, userId)))
    .all()[0]
  const subs = db
    .select({ s: submissions, title: assignments.title })
    .from(submissions)
    .innerJoin(assignments, eq(submissions.assignmentId, assignments.id))
    .where(and(eq(assignments.courseId, courseId), eq(submissions.userId, userId)))
    .orderBy(asc(submissions.submittedAt))
    .all()
  const ids = subs.map((r) => r.s.id)
  const fb = ids.length
    ? db.select().from(feedback).where(inArray(feedback.submissionId, ids)).all()
    : []
  const changes = ids.length
    ? db
        .select()
        .from(gradeChanges)
        .where(inArray(gradeChanges.submissionId, ids))
        .orderBy(desc(gradeChanges.createdAt))
        .all()
    : []
  const cert =
    enrolment && enrolment.state !== 'requested'
      ? db
          .select()
          .from(certificates)
          .where(and(eq(certificates.courseId, courseId), eq(certificates.userId, userId)))
          .all()[0]
      : undefined
  const roster = listTeachingRoster(courseId, db)
  const ended = accessEnd(enrolment, course, now)
  const notice = db
    .select()
    .from(learnerRecordNotices)
    .where(
      and(eq(learnerRecordNotices.courseId, courseId), eq(learnerRecordNotices.userId, userId)),
    )
    .all()[0]
  const retention = retentionState(
    {
      accessEndedAt: ended?.at ?? null,
      reason: ended?.reason,
      warnedAt: notice?.warnedAt ?? null,
      now,
    },
    config,
  )
  return {
    courseId,
    courseTitle: course.title,
    enrolled: Boolean(enrolment),
    accessEndedAt: ended?.at ?? null,
    endReason: ended?.reason ?? null,
    retention,
    windowDays: config.windowDays,
    warningDue: retention.phase === 'readable' && retention.warnNow,
    submissions: subs.map(({ s, title }) => {
      const f = fb.find((x) => x.submissionId === s.id)
      return {
        id: s.id,
        assignmentTitle: title,
        reference: s.reference,
        versionNo: s.versionNo,
        submittedAt: s.submittedAt,
        text: s.text,
        files: s.files,
        removedFromCourse: s.deletedAt !== null,
        // Feedback the teacher has not released stays hidden, even in the learner's own record.
        feedback:
          f && f.releasedAt !== null
            ? {
                total: f.total,
                overallNote: f.overallNote,
                releasedAt: f.releasedAt,
                givenBy: f.releasedBy ? markAttribution(roster, f.releasedBy, null) : null,
              }
            : null,
        corrections:
          f && f.releasedAt !== null
            ? changes
                .filter((c) => c.submissionId === s.id)
                .map((c) => ({
                  previousTotal: c.previousTotal,
                  newTotal: c.newTotal,
                  reason: c.reason,
                  at: c.createdAt,
                }))
            : [],
      }
    }),
    certificate: cert ? { code: cert.code, issuedAt: cert.issuedAt } : null,
    unstaffed: teachingLine(roster).unstaffed,
  }
}

/** The learner has read the warning. It is stored once and not shown again. */
export function acknowledgeWarning(
  courseId: number,
  userId: string,
  now: number = Date.now(),
  config: RetentionConfig = DEFAULT_RETENTION,
  db: LearningHubDB = getDb(),
): { ok: true } | { ok: false; error: 'nothing_to_acknowledge' | 'unknown_course' } {
  const record = getCourseRecord(courseId, userId, now, config, db)
  if (!record) return { ok: false, error: 'unknown_course' }
  if (!record.warningDue || record.accessEndedAt === null) {
    return { ok: false, error: 'nothing_to_acknowledge' }
  }
  db.insert(learnerRecordNotices)
    .values({ courseId, userId, accessEndedAt: record.accessEndedAt, warnedAt: now })
    .onConflictDoNothing()
    .run()
  return { ok: true }
}
