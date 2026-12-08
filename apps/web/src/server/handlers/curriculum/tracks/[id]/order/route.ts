/**
 * /api/curriculum/tracks/:id/order — a track's order against its courses' prerequisites
 * (spec LMS-212).
 *
 * Returns the track's courses in their stored order, the order a learner walks with
 * prerequisites first, and every prerequisite the stored order contradicts, each named so the
 * page can state the mismatch instead of hiding a course. Progress is not read here: it comes
 * from stored records per LMS-041. Access: requirePrincipal is the first call.
 */
import { eq } from 'drizzle-orm'
import { getDb } from '@learning-hub/db/client'
import { tracks } from '@learning-hub/db/schema/04-curriculum'
import { trackOrderView } from '@learning-hub/db/repos/course-dependencies'
import { ApiError, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { sourcesWorkspace } from '@/server/handlers/reading/_workspace'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

type Context = { params: Promise<{ id: string }> }

export const GET = withRoute(async (req: Request, ctx: Context) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const raw = (await ctx.params).id
  const trackId = Number(raw)
  if (!Number.isInteger(trackId) || trackId <= 0) {
    throw new ApiError(400, 'A track id is required', undefined, 'track_id_required')
  }
  // The track id comes from the path and `content.read` says nothing about which track it is
  // (#6433). The view names a track's courses, their prerequisite order and every contradiction, so
  // the row's workspace has to be the caller's before any of it is read. A track carries its own
  // workspace column, so this needs no second rule. Install content carries a null workspace and
  // belongs to every workspace on the install.
  const track = getDb()
    .select({ workspaceId: tracks.workspaceId })
    .from(tracks)
    .where(eq(tracks.id, trackId))
    .get()
  if (!track) throw new ApiError(404, 'No such track', undefined, 'track_not_found')
  const workspaceId = sourcesWorkspace(principal)
  if (track.workspaceId !== null && track.workspaceId !== workspaceId)
    throw new ApiError(
      403,
      'That track is not in this workspace',
      undefined,
      'track_not_in_workspace',
    )
  const view = trackOrderView(trackId)
  if (view === null) throw new ApiError(404, 'No such track', undefined, 'track_not_found')
  return Response.json({ ok: true, ...view })
})
