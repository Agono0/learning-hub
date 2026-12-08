/**
 * Copy a shared preset into your own presets (spec 05.22 KNW-364 rule 2).
 *
 * POST /api/graph/presets/[id]/copy?workspaceId=
 * Only workspace-shared presets (or your own) can be copied; the copy is
 * personal, counts toward the 30 preset cap, and survives unsharing.
 */
import { copyGraphPreset } from '@learning-hub/db/repos/graph-presets'
import { withRoute } from '@/lib/api'
import { routeId, type IdContext } from '../../../../pages/_collab'
import { mapProblem, pageScope } from '../../../_shared'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

export const POST = withRoute(async (req: Request, ctx: IdContext) => {
  const principal = requirePrincipal(req, { allowMember: true })
  const workspaceId = pageScope(req, 'content.read')
  const id = await routeId(ctx)
  try {
    const preset = copyGraphPreset(id, principal.actorId, workspaceId)
    return Response.json({ preset }, { status: 201 })
  } catch (err) {
    mapProblem(err)
  }
})
