import { withRoute } from '@/lib/api'
import { pageScope } from '../../_collab'
import { bridgeReport } from '../_reports'

/** GET /api/pages/graph/bridges?workspaceId=  pages whose removal splits the graph. */
export const GET = withRoute(async (req: Request) => Response.json(bridgeReport(pageScope(req))))
