/**
 * The moderator's side of a course discussion (spec 20.9, LMS-103).
 *
 * POST /api/curriculum/discussion/moderate
 *   remove          a teacher removes a question or an answer, with a reason code. The removal
 *                   leaves a placeholder, keeps no content, and unaccepts an accepted answer.
 *   resolve-report  a teacher closes a learner's report.
 *   decide-appeal   the course publisher answers the one appeal a removal allows.
 *
 * Every action needs a live roster row on THIS course (`discussionViewer`), and each one is refused
 * again by the repo against the row's own course - `remove()` through `discussionRemoveItem` for a
 * removal, `resolveReport` and `discussionDecideAppeal` for the other two - so a teacher of another
 * course cannot moderate here even if the body names this course id (#8245).
 */
import { z } from 'zod'
import {
  discussionDecideAppeal,
  discussionRemoveItem,
  resolveReport,
} from '@learning-hub/db/repos/discussion-moderation'
import { REASONS } from '@learning-hub/core/discussion'
import { readJson, withRoute } from '@/lib/api'
import { discussionViewer } from '@/server/curriculum-discussion'

export const access = { public: false, scope: 'actor', capability: 'courses.staff' } as const

const bodySchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('remove'),
    courseId: z.number().int().positive(),
    itemId: z.string().min(1),
    itemKind: z.enum(['question', 'answer']),
    reason: z.enum(REASONS),
  }),
  z.object({
    action: z.literal('resolve-report'),
    courseId: z.number().int().positive(),
    reportId: z.string().min(1),
  }),
  z.object({
    action: z.literal('decide-appeal'),
    courseId: z.number().int().positive(),
    appealId: z.string().min(1),
  }),
])

const STATUS: Record<string, number> = {
  'not-a-teacher-of-this-course': 403,
  'unknown-reason': 400,
  'not-found': 404,
  'wrong-course': 409,
  'already-removed': 409,
  'already-answered': 409,
}

const fail = (code: string) =>
  Response.json({ ok: false, error: code }, { status: STATUS[code] ?? 400 })

export const POST = withRoute(async (req: Request) => {
  // #7803: the course decides, and it decided one line below already. The install-wide capability
  // in front of it refused a teacher on this course's roster who does not hold it, while
  // `viewer.teacher` is the answer the route wants. `discussionViewer` resolves the caller through
  // `courseActor`, so an anonymous caller is still refused there.
  const body = await readJson(req, bodySchema)
  const viewer = await discussionViewer(req, body.courseId)
  if (!viewer.teacher) return fail('not-a-teacher-of-this-course')

  switch (body.action) {
    case 'remove': {
      const res = discussionRemoveItem({
        itemId: body.itemId,
        itemKind: body.itemKind,
        courseId: body.courseId,
        reason: body.reason,
        actorId: viewer.actorId,
        teacherCourseIds: viewer.teacherCourseIds,
      })
      if (!res.ok) return fail(res.refused)
      return Response.json({ ok: true, reason: res.removal.reason, at: res.removal.at })
    }
    case 'resolve-report': {
      const res = resolveReport({
        reportId: body.reportId,
        courseId: body.courseId,
        actorId: viewer.actorId,
      })
      if (!res.ok) return fail(res.refused)
      return Response.json({ ok: true })
    }
    case 'decide-appeal': {
      // The appeal goes to the course publisher (LMS-103 rule 4), so this one also wants the staff
      // capability: a co-teacher answers learners, the publisher answers the appeal about them.
      if (!viewer.staff) return fail('not-a-teacher-of-this-course')
      const res = discussionDecideAppeal({
        appealId: body.appealId,
        courseId: body.courseId,
        actorId: viewer.actorId,
      })
      if (!res.ok) return fail(res.refused)
      return Response.json({ ok: true })
    }
  }
})
