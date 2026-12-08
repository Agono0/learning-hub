import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../../_collab'
import { orphanReport } from '../_reports'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

/** GET /api/pages/graph/orphans?workspaceId=  pages with no links in or out. */
export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { allowMember: true })
  return Response.json(orphanReport(pageScope(req, 'content.read')))
})
