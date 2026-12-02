import { withRoute } from '@/lib/api'
import { pageScope } from '../../_collab'
import { pairReport } from '../_reports'

/** GET /api/pages/graph/pairs?workspaceId=  pages in different topics that share neighbours. */
export const GET = withRoute(async (req: Request) => Response.json(pairReport(pageScope(req))))
