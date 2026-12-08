/**
 * /api/curriculum/tracks/:id/order — a track's order against its courses' prerequisites
 * (spec LMS-212).
 *
 * Returns the track's courses in their stored order, the order a learner walks with
 * prerequisites first, and every prerequisite the stored order contradicts, each named so the
 * page can state the mismatch instead of hiding a course. Progress is not read here: it comes
 * from stored records per LMS-041. Access: requirePrincipal is the first call.
 */
import { trackOrderView } from '@learning-hub/db/repos/course-dependencies'
import { ApiError, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

type Context = { params: Promise<{ id: string }> }

export const GET = withRoute(async (req: Request, ctx: Context) => {
  requirePrincipal(req, { capability: 'content.read' })
  const raw = (await ctx.params).id
  const trackId = Number(raw)
  if (!Number.isInteger(trackId) || trackId <= 0) {
    throw new ApiError(400, 'A track id is required', undefined, 'track_id_required')
  }
  const view = trackOrderView(trackId)
  if (view === null) throw new ApiError(404, 'No such track', undefined, 'track_not_found')
  return Response.json({ ok: true, ...view })
})
