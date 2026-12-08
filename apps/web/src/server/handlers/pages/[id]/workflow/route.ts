/**
 * GET /api/pages/[id]/workflow?workspaceId=  a page's status, review, freshness and verification
 * in one read (spec 04.35 PGS-460 to PGS-464), for the signed-in person. A page the workspace does
 * not hold answers 404.
 */
import { getPageWorkflow } from '@learning-hub/db/repos/page-workflow'
import { ApiError, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../../route'
import type { IdContext } from '../../_workflow'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

export const GET = withRoute(async (req: Request, ctx: IdContext) => {
  const workspaceId = pageScope(req, 'content.read')
  const principal = requirePrincipal(req, { workspaceId })
  const { id } = await ctx.params
  const workflow = getPageWorkflow({ workspaceId, pageId: id, actorId: principal.actorId })
  if (!workflow) throw new ApiError(404, 'Page not found')
  return Response.json(workflow)
})
