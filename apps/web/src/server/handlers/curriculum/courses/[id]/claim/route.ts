/**
 * POST /api/curriculum/courses/:id/claim — record this account as the course's owner (#3991).
 *
 * A course made before `owner_actor_id` existed records no owner, and nothing in this tree can say
 * who made it. Until someone claims it, it pauses nobody's deletion and appears in nobody's
 * holdings. Whoever can edit it can claim it, and that is the whole gate: the same two questions the
 * delete asks (`requireCourseStanding`, then `isCourseStaff`), because claiming a course you cannot
 * edit would hand you the pause over somebody else's learners.
 *
 * A course that already names an owner answers 409 rather than being reassigned. The body carries no
 * actor field: the owner is the verified principal, never a name in the request.
 */
import { claimCourseOwner } from '@learning-hub/db/repos/curriculum'
import { ApiError, withRoute } from '@/lib/api'
import { notFound, routeId, type IdContext } from '../../../_shared'
import { courseActor } from '@/server/curriculum-identity'
import { requireCourseStanding } from '@/server/course-scope'
import { isCourseStaff } from '@/server/classroom'
import { writeScope } from '@/server/write-scope'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.read'],
} as const

export const POST = withRoute(async (req: Request, ctx: IdContext) => {
  const id = await routeId(ctx)
  if (!id) return notFound('course')
  const actor = await courseActor(req, 'content.read')
  requireCourseStanding(actor, id)
  if (!isCourseStaff(actor, id)) {
    throw new ApiError(403, 'Only course staff can do that', undefined, 'staff_only')
  }
  const result = claimCourseOwner(writeScope(actor.principal), id, actor.actorId)
  if (result.ok) return Response.json({ ok: true, courseId: result.courseId })
  if (result.error === 'not_found') return notFound('course')
  return Response.json(
    { ok: false, error: 'This course already records an owner.', code: 'already_owned' },
    { status: 409 },
  )
})
