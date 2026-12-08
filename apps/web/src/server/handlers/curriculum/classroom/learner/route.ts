/**
 * GET /api/curriculum/classroom/learner?courseId=&learnerId= : what a teacher may see about one
 * learner in their own course (LMS-053).
 *
 * The answer is cut by `forTeacher`, so it carries progress, submissions, grades, exam attempts and
 * attendance for this course and nothing else: no journal, notes, decks, review history outside the
 * course or time outside course lessons. `mayReadLearner` refuses a learner who is not in this
 * course, a teacher who does not teach it, and a learner who left (their grades stay in the record,
 * they leave the list). The line a learner reads about the same scope is returned with it.
 */
import { VISIBILITY_LINE, forTeacher, mayReadLearner } from '@learning-hub/core/teaching/access'
import { listCourseEnrolments } from '@learning-hub/db/repos/enrollments'
import { ApiError, withRoute } from '@/lib/api'
import { classroomStaff, cohortSnapshot, readCourseId } from '@/server/classroom'
import { courseActor } from '@/server/curriculum-identity'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

export const GET = withRoute(async (req: Request) => {
  await courseActor(req, 'content.read')
  const courseId = readCourseId(req)
  const { actor } = await classroomStaff(req, courseId, 'draft-grade')
  const learnerId = new URL(req.url).searchParams.get('learnerId')?.trim()
  if (!learnerId) throw new ApiError(400, 'pass learnerId', undefined, 'missing_learner')

  const enrolment = listCourseEnrolments(courseId).find((e) => e.userId === learnerId)
  const verdict = mayReadLearner({
    scope: { teacherId: actor.actorId, cohortIds: [String(courseId)] },
    cohortId: String(courseId),
    learnerCohortId: enrolment ? String(courseId) : '',
    withdrawn: enrolment?.state === 'left',
  })
  if (!verdict.ok) {
    throw new ApiError(403, 'You cannot read this learner here', undefined, verdict.refused)
  }

  const snapshot = cohortSnapshot(courseId)
  const learner = snapshot.learners.find((l) => l.userId === learnerId)
  const record = {
    submissions: [...(learner?.latest.values() ?? [])].map((s) => ({
      assignmentId: s.assignmentId,
      title: s.assignmentTitle,
      submittedAt: s.submittedAt,
      version: s.versionNo,
      late: s.late,
      graded: s.graded,
    })),
    grades: [...(learner?.marks.entries() ?? [])].map(([assignmentId, points]) => ({
      assignmentId,
      points,
    })),
  }
  return Response.json({
    ok: true,
    courseId,
    learnerId,
    record: forTeacher(record),
    visibility: VISIBILITY_LINE,
  })
})
