import { withRoute } from '@/lib/api'
import { pageScope } from '../../_collab'
import { brokenLinkReport } from '../_reports'

/** GET /api/pages/graph/broken-links?workspaceId=  pages whose links point at nothing. */
export const GET = withRoute(async (req: Request) =>
  Response.json(brokenLinkReport(pageScope(req))),
)
