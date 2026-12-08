/**
 * GET /api/curriculum/classroom/guardian-preview?courseId=&learnerId=[&days=14][&sentence=] : the
 * short report a guardian would get for one period (LMS-055), shown to the teacher first. Nothing is
 * sent from here.
 *
 * The report holds what was completed, what is overdue with dates, the last graded item with its
 * mark, and the teacher's own sentence if there is one. It carries no ranking, no percentile, no
 * class average and no predicted grade. A sentence that does is refused with 422 rather than
 * trimmed, because the teacher wrote it and should see why. A period with no activity comes back as
 * a quiet notice. There is no guardian opt-in stored yet, so delivery is not offered.
 */
import {
  DEFAULT_PERIOD_DAYS,
  SENTENCE_MAX,
  buildReport,
  containsRanking,
  teacherSentence,
} from '@learning-hub/core/teaching/guardian-report'
import { ApiError, withRoute } from '@/lib/api'
import { classroomStaff, cohortSnapshot, readCourseId } from '@/server/classroom'
import { courseActor } from '@/server/curriculum-identity'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

const DAY_MS = 24 * 60 * 60 * 1000

export const GET = withRoute(async (req: Request) => {
  await courseActor(req, 'content.read')
  const courseId = readCourseId(req)
  await classroomStaff(req, courseId, 'post')
  const params = new URL(req.url).searchParams
  const learnerId = params.get('learnerId')?.trim()
  if (!learnerId) throw new ApiError(400, 'pass learnerId', undefined, 'missing_learner')
  const days = params.has('days') ? Number(params.get('days')) : DEFAULT_PERIOD_DAYS
  if (!Number.isInteger(days) || days < 1 || days > 90) {
    throw new ApiError(400, 'days must be a whole number from 1 to 90', undefined, 'bad_days')
  }
  const sentence = teacherSentence(params.get('sentence') ?? undefined)
  if (sentence !== undefined && containsRanking(sentence)) {
    throw new ApiError(
      422,
      'A guardian report carries no ranking, percentile, class average or predicted grade',
      undefined,
      'ranking_in_sentence',
    )
  }

  const now = Date.now()
  const periodStart = now - days * DAY_MS
  const snapshot = cohortSnapshot(courseId)
  const learner = snapshot.learners.find((l) => l.userId === learnerId)
  if (!learner)
    throw new ApiError(404, 'That learner is not in this course', undefined, 'not_enrolled')

  const submitted = [...learner.latest.values()]
  const completed = submitted.filter((s) => s.submittedAt >= periodStart).length
  const overdue = snapshot.assignments
    .filter((a) => a.dueAt !== null && a.dueAt < now && !learner.latest.has(a.id))
    .map((a) => ({ itemId: String(a.id), label: a.title, dueAt: a.dueAt as number }))
  const lastGraded = submitted
    .filter((s) => learner.marks.has(s.assignmentId))
    .sort((a, b) => b.submittedAt - a.submittedAt)[0]
  const assignment =
    lastGraded && snapshot.assignments.find((a) => a.id === lastGraded.assignmentId)
  const report = buildReport({
    periodStart,
    periodEnd: now,
    completed,
    overdue,
    lastGrade:
      lastGraded && assignment
        ? {
            itemId: String(assignment.id),
            label: assignment.title,
            mark: learner.marks.get(assignment.id) ?? 0,
            outOf: assignment.pointsMax ?? 0,
          }
        : null,
    teacherSentence: sentence,
  })
  return Response.json({ ok: true, courseId, learnerId, sentenceMax: SENTENCE_MAX, report })
})
