/** /api/admin/export-bundles/:id/download : the zip. An expired bundle answers 410. */
import { z } from 'zod'
import * as exportBundlesRepo from '@learning-hub/db/repos/export-bundles'
import { readQuery, withRoute } from '@/lib/api'
import { assertMemberClaim, requirePrincipal } from '@/lib/auth'
import { l7Guard } from '../../../../l7-errors'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'audit.read',
} as const

type Ctx = { params: Promise<{ id: string }> }
const idPart = z.string().trim().min(1).max(200)
const querySchema = z.object({ workspaceId: idPart, actorId: idPart })

export const GET = withRoute(async (req: Request, ctx: Ctx) => {
  requirePrincipal(req)
  const { id } = await ctx.params
  const { workspaceId, actorId } = readQuery(req, querySchema)
  // Identity comes from the verified session, never the payload: the client-sent actorId is only a
  // claim, and it names a workspace MEMBER row (the id the repo checks), so the session must be the
  // actor that row is linked to; the principal must also belong to this workspace.
  const principal = requirePrincipal(req)
  requirePrincipal(req, { workspaceId: workspaceId })
  // The bytes are the export itself, so the download asks for `audit.read` like the rest of the
  // surface (#4870). Asked for before the bundle is looked up, so a refusal cannot report whether an
  // id exists.
  requirePrincipal(req, { capability: 'audit.read', workspaceId: workspaceId })
  assertMemberClaim(principal, workspaceId, actorId)
  const { bytes, row } = l7Guard(() => exportBundlesRepo.getBundleBytes(workspaceId, actorId, id))
  return new Response(bytes as BodyInit, {
    headers: {
      'content-type': 'application/zip',
      'content-disposition': `attachment; filename="export-${row.id}.zip"`,
      'cache-control': 'no-store',
    },
  })
})
