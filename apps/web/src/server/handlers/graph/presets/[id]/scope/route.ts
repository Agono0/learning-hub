/**
 * Share a preset (spec 05.22 KNW-364; route named in the spec).
 *
 * PATCH /api/graph/presets/[id]/scope?workspaceId=  { scope: 'personal' | 'workspace' }
 *
 * The PRESET's owner, not the workspace owner: `setGraphPresetScope` refuses a caller who did not
 * create the preset ("Only the owner can share a preset"), and that check is in the repository, not
 * here. This route admits any member with `content.read`, which is why the guarantee has to live
 * where the row is read. Sharing to the workspace makes a read-only copy for everyone; unsharing
 * keeps the copies others made. Every change is logged to the workspace audit log (rule 8).
 */
import { z } from 'zod'
import { setGraphPresetScope } from '@learning-hub/db/repos/graph-presets'
import { appendPageAudit } from '@learning-hub/db/repos/page-audit'
import { readJson, withRoute } from '@/lib/api'
import { routeId, type IdContext } from '../../../../pages/_collab'
import { mapProblem, pageScope } from '../../../_shared'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

const bodySchema = z.object({ scope: z.enum(['personal', 'workspace']) }).strict()

export const PATCH = withRoute(async (req: Request, ctx: IdContext) => {
  const principal = requirePrincipal(req, { allowMember: true })
  const workspaceId = pageScope(req, 'content.read')
  const id = await routeId(ctx)
  const body = await readJson(req, bodySchema)
  try {
    const preset = setGraphPresetScope(id, principal.actorId, workspaceId, body.scope)
    appendPageAudit({
      workspaceId,
      pageId: id,
      action: 'share',
      actorId: principal.actorId,
      detail: `graph preset "${preset.name}" scope -> ${preset.scope}`,
    })
    return Response.json({ preset })
  } catch (err) {
    mapProblem(err)
  }
})
