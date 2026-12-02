import { withRoute } from '@/lib/api'
import { pageScope } from '../../_collab'
import { orphanReport } from '../_reports'

/** GET /api/pages/graph/orphans?workspaceId=  pages with no links in or out. */
export const GET = withRoute(async (req: Request) => Response.json(orphanReport(pageScope(req))))
