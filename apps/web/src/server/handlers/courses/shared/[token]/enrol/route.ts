/**
 * POST /api/courses/shared/:token/enrol — enrols the caller through a shared link (spec 20 LMS-147).
 *
 * The learner is the caller from `requirePrincipal`, never a body field. The enrolment is the
 * catalogue's own row: same table, same shape, with `source: 'share'` on the event. Subscribing to the
 * sharer's channel is a separate action and is not done here, so `subscribedToUpdates` is always false
 * and the response says so rather than leaving a client to guess.
 */
import { z } from 'zod'
import { enrolThroughShareLink } from '@learning-hub/db/repos/course-share-links'
import { enrolInCourse } from '@learning-hub/db/repos/enrollments'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requireSessionOnly } from '@/server/handlers/api-keys/_session'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.read', 'study.state'],
} as const

const bodySchema = z.object({ inviteAccepted: z.boolean().optional() })

/** The body an absent or unreadable one stands in for: every field of the schema is optional. */
const EMPTY_BODY: z.infer<typeof bodySchema> = {}

const STATUS: Record<string, number> = {
  not_found: 404,
  invite_required: 403,
  account_required: 401,
  unknown_course: 404,
  not_published: 403,
  archived: 403,
  unstaffed: 403,
  already_enrolled: 409,
  already_requested: 409,
}

export const POST = withRoute(async (req: Request, ctx: { params: Promise<{ token: string }> }) => {
  const principal = await requirePrincipal(req, { capability: 'study.state' })
  requireSessionOnly(req, { capability: 'content.read', allowMember: true })
  const { token } = await ctx.params
  const body = await readJson(req, bodySchema).catch(() => EMPTY_BODY)
  const result = enrolThroughShareLink({
    token,
    learnerId: principal.actorId,
    inviteAccepted: body.inviteAccepted === true,
  })
  if (!result.ok) {
    throw new ApiError(
      STATUS[result.error.code] ?? 400,
      'That enrolment did not go through',
      undefined,
      result.error.code,
    )
  }
  // The link decides whether the caller may enrol; the row is the catalogue's own, with the share
  // source on the event. A course by approval answers `requested`, which the screen says out loud
  // instead of showing an enrolment the row does not have yet.
  const enrolled = enrolInCourse(
    { courseId: result.enrolment.courseId, userId: principal.actorId },
    Date.now(),
  )
  if (!enrolled.ok) {
    throw new ApiError(
      STATUS[enrolled.error.code] ?? 400,
      'That enrolment did not go through',
      undefined,
      enrolled.error.code,
    )
  }
  return Response.json({
    enrolled: enrolled.state === 'active',
    state: enrolled.state,
    courseId: result.enrolment.courseId,
    source: result.event.source,
    subscribedToUpdates: result.subscribedToUpdates,
  })
})
