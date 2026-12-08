/**
 * Delete a saved graph filter (spec 05.22 KNW-360 data). Owner-only.
 *
 * DELETE /api/graph/filters/[id]?workspaceId=
 */
import { deleteGraphFilter } from '@learning-hub/db/repos/graph-presets'
import { withRoute } from '@/lib/api'
import { routeId, type IdContext } from '../../../pages/_collab'
import { mapProblem, pageScope } from '../../_shared'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

export const DELETE = withRoute(async (req: Request, ctx: IdContext) => {
  const principal = requirePrincipal(req, { allowMember: true })
  pageScope(req, 'content.read')
  const id = await routeId(ctx)
  try {
    deleteGraphFilter(id, principal.actorId)
    return new Response(null, { status: 204 })
  } catch (err) {
    mapProblem(err)
  }
})
