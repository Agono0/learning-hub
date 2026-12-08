/**
 * GET /api/curriculum/classroom/overview?courseId= : the class overview a teacher opens first
 * (LMS-050). Bands, the attention list, open assignments, and how many learners are left out.
 *
 * The bands are progress against the course's own due dates (a learner has done as many
 * published assignments as have fallen due, or more), never a comparison between learners, so the
 * response has no rank, no grade sort and no podium. A cohort under five hides the bands. The
 * caller must be staff of the course - the install owner, a teacher on its roster, or a live staff
 * grant on it - and a key must also carry the course-staff capability, which `classroomStaff` asks.
 */
import {
  SMALL_COHORT,
  overview,
  sortLearners,
  type LearnerProgress,
} from '@learning-hub/core/teaching'
import { withRoute } from '@/lib/api'
import { classroomStaff, cohortSnapshot, readCourseId } from '@/server/classroom'
import { courseActor } from '@/server/curriculum-identity'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

export const GET = withRoute(async (req: Request) => {
  await courseActor(req, 'content.read')
  const courseId = readCourseId(req)
  await classroomStaff(req, courseId, 'draft-grade')
  const now = Date.now()
  const snapshot = cohortSnapshot(courseId)
  const due = snapshot.assignments.filter((a) => a.dueAt !== null && a.dueAt <= now)
  const maxOf = new Map(snapshot.assignments.map((a) => [a.id, a.pointsMax ?? 0]))

  const learners: (LearnerProgress & { name: string })[] = snapshot.learners.map((learner) => {
    const submitted = [...learner.latest.values()].sort((a, b) => a.submittedAt - b.submittedAt)
    const graded = submitted.filter((s) => learner.marks.has(s.assignmentId))
    const recentMarks = graded.slice(-2).flatMap((s) => {
      const max = maxOf.get(s.assignmentId) ?? 0
      const points = learner.marks.get(s.assignmentId)
      return max > 0 && points !== undefined ? [points / max] : []
    })
    return {
      learnerId: learner.userId,
      name: learner.userId,
      done: submitted.length,
      total: snapshot.assignments.length,
      expected: due.length,
      lastActiveAt: submitted.at(-1)?.submittedAt ?? learner.enrolledAt ?? 0,
      recentMarks,
    }
  })

  const result = overview({
    learners,
    openAssignments: snapshot.assignments.filter((a) => a.dueAt === null || a.dueAt > now).length,
    now,
  })
  return Response.json({
    ok: true,
    courseId,
    overview: result,
    smallCohort: SMALL_COHORT,
    // Sorted by name, one of the two orders the module offers; there is no grade order to ask for.
    learners: sortLearners(learners, 'name').map((l) => ({ learnerId: l.learnerId })),
  })
})
