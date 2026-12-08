/**
 * POST /api/pages/[id]/renew  renew a page (spec 04.35 PGS-463 rules 3 and 4): the last reviewed day
 * becomes now and an outdated status clears. Only this action renews; an edit never does.
 */
import { renewPage } from '@learning-hub/db/repos/page-workflow'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../../route'
import { refusal, type IdContext } from '../../_workflow'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.edit',
} as const

export const POST = withRoute(async (req: Request, ctx: IdContext) => {
  const workspaceId = pageScope(req, 'content.edit')
  const principal = requirePrincipal(req, { workspaceId })
  const { id } = await ctx.params
  const result = renewPage({ workspaceId, pageId: id, actorId: principal.actorId })
  if (!result.ok) return refusal(result.problem, 404)
  return Response.json({ ok: true })
})
