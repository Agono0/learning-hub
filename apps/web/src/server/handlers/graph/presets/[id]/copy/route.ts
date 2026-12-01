/**
 * Copy a shared preset into your own presets (spec 05.22 KNW-364 rule 2).
 *
 * POST /api/graph/presets/[id]/copy?workspaceId=
 * Only workspace-shared presets (or your own) can be copied; the copy is
 * personal, counts toward the 30 preset cap, and survives unsharing.
 */
import { copyGraphPreset } from '@learning-hub/db'
import { withRoute } from '@/lib/api'
import { routeId, type IdContext } from '../../../../pages/_collab'
import { GRAPH_ACTOR_ID, mapProblem, pageScope } from '../../../_shared'
import { requirePrincipal } from '@/lib/auth'

export const POST = withRoute(async (req: Request, ctx: IdContext) => {
  requirePrincipal(req)
  const workspaceId = pageScope(req)
  const id = await routeId(ctx)
  try {
    const preset = copyGraphPreset(id, GRAPH_ACTOR_ID, workspaceId)
    return Response.json({ preset }, { status: 201 })
  } catch (err) {
    mapProblem(err)
  }
})
