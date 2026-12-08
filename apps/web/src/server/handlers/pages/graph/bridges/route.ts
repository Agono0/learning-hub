import { withRoute } from '@/lib/api'
import { pageScope } from '../../_collab'
import { cachedGraphCompute } from '../_compute'
import { bridgeReport } from '../_reports'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

/**
 * GET /api/pages/graph/bridges?workspaceId=  pages whose removal splits the graph.
 * Served from the compute cache while the stored graph is unchanged (KNW-209).
 */
export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { allowMember: true })
  const workspaceId = pageScope(req, 'content.read')
  const { payload, cached } = cachedGraphCompute(workspaceId, 'bridges', 'workspace', () =>
    bridgeReport(workspaceId),
  )
  return Response.json({ ...payload, cached })
})
