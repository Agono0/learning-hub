/**
 * Default preset for the graph view or the local graph (spec 05.22 KNW-363 rule 5).
 *
 * POST /api/graph/presets/[id]/default?workspaceId=  { kind: 'graph' | 'local', on: boolean }
 * One default per kind per owner and workspace: setting one clears the
 * others; { on: false } clears the kind's default.
 */
import { z } from 'zod'
import { setGraphPresetDefault } from '@learning-hub/db/repos/graph-presets'
import { readJson, withRoute } from '@/lib/api'
import { routeId, type IdContext } from '../../../../pages/_collab'
import { mapProblem, pageScope } from '../../../_shared'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

const bodySchema = z.object({ kind: z.enum(['graph', 'local']), on: z.boolean() }).strict()

export const POST = withRoute(async (req: Request, ctx: IdContext) => {
  const principal = requirePrincipal(req, { allowMember: true })
  const workspaceId = pageScope(req, 'content.read')
  const id = await routeId(ctx)
  const body = await readJson(req, bodySchema)
  try {
    const preset = setGraphPresetDefault(id, principal.actorId, workspaceId, body.kind, body.on)
    return Response.json({ preset })
  } catch (err) {
    mapProblem(err)
  }
})
