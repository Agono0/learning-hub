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
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const bodySchema = z.object({ inviteAccepted: z.boolean().optional() })

/** The body an absent or unreadable one stands in for: every field of the schema is optional. */
const EMPTY_BODY: z.infer<typeof bodySchema> = {}

const STATUS: Record<string, number> = {
  not_found: 404,
  invite_required: 403,
  account_required: 401,
}

export const POST = withRoute(async (req: Request, ctx: { params: Promise<{ token: string }> }) => {
  const principal = await requirePrincipal(req, { capability: 'content.edit' })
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
  return Response.json({
    enrolled: true,
    courseId: result.enrolment.courseId,
    source: result.event.source,
    subscribedToUpdates: result.subscribedToUpdates,
  })
})
