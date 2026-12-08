/** /api/admin/export-bundles/:id : PATCH pins or unpins a bundle (at most 3 pinned). */
import { z } from 'zod'
import * as exportBundlesRepo from '@learning-hub/db/repos/export-bundles'
import { readJson, withRoute } from '@/lib/api'
import { assertMemberClaim, requirePrincipal } from '@/lib/auth'
import { l7Guard } from '../../../l7-errors'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'audit.read',
} as const

type Ctx = { params: Promise<{ id: string }> }
const idPart = z.string().trim().min(1).max(200)
const patchSchema = z.object({ workspaceId: idPart, actorId: idPart, pinned: z.boolean() })

export const PATCH = withRoute(async (req: Request, ctx: Ctx) => {
  requirePrincipal(req)
  const { id } = await ctx.params
  const b = await readJson(req, patchSchema)
  // Identity comes from the verified session, never the payload: the client-sent actorId is only a
  // claim, and it names a workspace MEMBER row (the id the repo checks), so the session must be the
  // actor that row is linked to; the principal must also belong to this workspace.
  const principal = requirePrincipal(req)
  requirePrincipal(req, { workspaceId: b.workspaceId })
  // Pinning decides which bundles survive the retention sweep, so it asks for the same `audit.read`
  // the rest of the export surface asks for (#4870).
  requirePrincipal(req, { capability: 'audit.read', workspaceId: b.workspaceId })
  assertMemberClaim(principal, b.workspaceId, b.actorId)
  const bundle = l7Guard(() => exportBundlesRepo.setPinned(b.workspaceId, b.actorId, id, b.pinned))
  return Response.json({ bundle })
})
