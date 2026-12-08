import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../../_collab'
import { brokenLinkReport } from '../_reports'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

/** GET /api/pages/graph/broken-links?workspaceId=  pages whose links point at nothing. */
export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { allowMember: true })
  return Response.json(brokenLinkReport(pageScope(req, 'content.read')))
})
