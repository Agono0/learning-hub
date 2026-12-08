/**
 * GET /api/links/health?workspaceId=  hubs, long link lists and pages with broken links (spec 05
 * KNW-161). The thresholds the labels use come back with the report so the report can state them.
 */
import { storedLinkHealth } from '@learning-hub/db/repos/link-analytics'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { guard, pageScope } from '../_shared'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { allowMember: true })
  const workspaceId = pageScope(req, 'content.read')
  return Response.json({ report: guard(() => storedLinkHealth(workspaceId)) })
})
