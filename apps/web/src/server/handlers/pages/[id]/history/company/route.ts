import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../../../route'
import { pageCompany } from '../../../_history-company'
import { historyAction } from '../route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

/**
 * GET /api/pages/:id/history/company?workspaceId= - who else is on the page right now, so the
 * restore dialog can offer to wait or to tell them (HIS-021 rule 7). Empty `choices` means the
 * restorer is alone and the restore needs no prompt.
 */
export const GET = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const principal = requirePrincipal(req, {
    workspaceId: new URL(req.url).searchParams.get('workspaceId') ?? undefined,
  })
  const { id } = await ctx.params
  return historyAction(() => {
    pageScope(req, 'content.read')
    return Response.json(pageCompany(id, principal.actorId), {
      headers: { 'cache-control': 'no-store' },
    })
  })
})
