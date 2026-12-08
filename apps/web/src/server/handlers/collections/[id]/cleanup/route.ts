/**
 * /api/collections/[id]/cleanup (spec 05.39 KNW-521 rules 3 to 6): the owner's
 * manual cleanup of a list.
 *
 * POST -> { ok, removed, keptTrashed }: removes the items whose note no longer
 *         exists at all, keeps trashed notes listed so they can be restored,
 *         and reports both counts. Never runs on its own (rule 6).
 */
import * as collectionsRepo from '@learning-hub/db/repos/collections'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../../../pages/route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.edit',
} as const

type IdContext = { params: Promise<{ id: string }> }

export const POST = withRoute(async (req: Request, ctx: IdContext) => {
  const workspaceId = pageScope(req, 'content.edit')
  const principal = requirePrincipal(req, { workspaceId })
  const id = (await ctx.params).id
  const result = collectionsRepo.cleanupCollection({ workspaceId, ownerId: principal.actorId }, id)
  if (!result.ok) return Response.json({ ok: false, error: result.error }, { status: 404 })
  return Response.json({ ok: true, removed: result.removed, keptTrashed: result.keptTrashed })
})
