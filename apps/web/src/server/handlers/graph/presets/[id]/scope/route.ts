/**
 * Share a preset (spec 05.22 KNW-364; route named in the spec).
 *
 * PATCH /api/graph/presets/[id]/scope?workspaceId=  { scope: 'personal' | 'workspace' }
 *
 * Owner-only. Sharing to the workspace makes a read-only copy for everyone;
 * unsharing keeps the copies others made. Every change is logged to the
 * workspace audit log (rule 8).
 */
import { z } from 'zod'
import { appendPageAudit, setGraphPresetScope } from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'
import { routeId, type IdContext } from '../../../../pages/_collab'
import { GRAPH_ACTOR_ID, mapProblem, pageScope } from '../../../_shared'
import { requirePrincipal } from '@/lib/auth'

const bodySchema = z.object({ scope: z.enum(['personal', 'workspace']) }).strict()

export const PATCH = withRoute(async (req: Request, ctx: IdContext) => {
  requirePrincipal(req)
  const workspaceId = pageScope(req)
  const id = await routeId(ctx)
  const body = await readJson(req, bodySchema)
  try {
    const preset = setGraphPresetScope(id, GRAPH_ACTOR_ID, body.scope)
    appendPageAudit({
      workspaceId,
      pageId: id,
      action: 'share',
      actorId: GRAPH_ACTOR_ID,
      detail: `graph preset "${preset.name}" scope -> ${preset.scope}`,
    })
    return Response.json({ preset })
  } catch (err) {
    mapProblem(err)
  }
})
