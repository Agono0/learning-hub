/**
 * GET /api/pages/[id]/related?workspaceId=  the related pages panel (spec 04.36 PGS-470 to PGS-475).
 *
 * Answers { sections, pageCount, empty }: pinned, linked from, links to, same tags and same-parent
 * rows, each page once, each row with a reason key and its variables (never page text), the first
 * section that holds a page winning. Hidden pairs are the signed-in person's own. A page the
 * workspace does not hold answers 404, so a refusal never confirms a page exists elsewhere.
 */
import { storedRelatedPanel } from '@learning-hub/db/repos/page-relations'
import { ApiError, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../../route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

type IdContext = { params: Promise<{ id: string }> }

export const GET = withRoute(async (req: Request, ctx: IdContext) => {
  const workspaceId = pageScope(req, 'content.read')
  const principal = requirePrincipal(req, { workspaceId })
  const { id } = await ctx.params
  const panel = storedRelatedPanel({ workspaceId, pageId: id, actorId: principal.actorId })
  if (!panel) throw new ApiError(404, 'Page not found')
  return Response.json(panel)
})
