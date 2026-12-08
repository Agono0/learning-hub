/**
 * GET /api/curriculum/classroom/queue?courseId=[&after=<submissionId>] : the marking queue a teacher
 * works through one submission at a time (LMS-051).
 *
 * The queue is the course's ungraded latest submissions, due date first and then submission time,
 * so the oldest work is marked first. `remaining` is what is left to mark, `next` is the first item
 * still to mark, and `after=<id>` answers "what comes after the one I just saved". A learner is
 * shown by account id here; the teacher's screen adds the display name it already holds.
 */
import {
  buildQueue,
  nextAfterSave,
  type QueueItem,
} from '@learning-hub/core/teaching/marking-queue'
import { ApiError, withRoute } from '@/lib/api'
import { classroomStaff, cohortSnapshot, readCourseId } from '@/server/classroom'
import { courseActor } from '@/server/curriculum-identity'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

export const GET = withRoute(async (req: Request) => {
  await courseActor(req, 'content.read')
  const courseId = readCourseId(req)
  const { actor } = await classroomStaff(req, courseId, 'draft-grade')
  const afterRaw = new URL(req.url).searchParams.get('after')
  const reviewOthers = new URL(req.url).searchParams.get('reviewOthers') === '1'

  const snapshot = cohortSnapshot(courseId)
  const dueOf = new Map(snapshot.assignments.map((a) => [a.id, a.dueAt]))
  const items: QueueItem[] = snapshot.learners.flatMap((learner) =>
    [...learner.latest.values()]
      .filter((sub) => !sub.graded)
      .map((sub) => ({
        submissionId: String(sub.id),
        assignmentId: String(sub.assignmentId),
        learnerName: learner.userId,
        attempt: sub.versionNo,
        dueAt: dueOf.get(sub.assignmentId) ?? sub.submittedAt,
        submittedAt: sub.submittedAt,
      })),
  )

  const queue = buildQueue({ items, teacherId: actor.actorId, reviewOthers })
  if (afterRaw !== null && !/^\d+$/.test(afterRaw)) {
    throw new ApiError(400, 'after must be a submission id', undefined, 'bad_after')
  }
  const next =
    afterRaw !== null
      ? nextAfterSave(queue.entries, afterRaw)
      : (queue.entries.find((e) => !e.skipped && !e.item.gradedBy) ?? null)
  return Response.json({
    ok: true,
    courseId,
    remaining: queue.remaining,
    next: next?.item ?? null,
    entries: queue.entries.map((e) => ({ ...e.item, skipped: e.skipped })),
  })
})
