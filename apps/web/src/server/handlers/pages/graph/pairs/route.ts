import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../../_collab'
import { pairReport } from '../_reports'

/** GET /api/pages/graph/pairs?workspaceId=  pages in different topics that share neighbours. */
export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { allowMember: true })
  return Response.json(pairReport(pageScope(req, 'content.read')))
})
