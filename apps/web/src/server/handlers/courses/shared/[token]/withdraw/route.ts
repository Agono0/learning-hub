/**
 * POST /api/courses/shared/:token/withdraw — the sharer takes the link back (spec 20 LMS-147).
 *
 * Only the person who made the link can withdraw it. Withdrawing sets a date and keeps the row: the
 * learners who enrolled through it keep their enrolment and their progress, and the record of where they
 * came from stays readable.
 */
import { withdrawShareLink } from '@learning-hub/db/repos/course-share-links'
import { ApiError, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'content.edit' } as const

export const POST = withRoute(async (req: Request, ctx: { params: Promise<{ token: string }> }) => {
  const principal = await requirePrincipal(req, { capability: 'content.edit' })
  const { token } = await ctx.params
  const result = withdrawShareLink(token, principal.actorId)
  if (!result.ok) {
    throw new ApiError(
      result.error.code === 'not_found' ? 404 : 403,
      'That link cannot be withdrawn',
      undefined,
      result.error.code,
    )
  }
  return Response.json({ withdrawn: true })
})
