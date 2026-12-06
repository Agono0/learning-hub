/**
 * GET /api/links/stats?workspaceId=&pageId=  per-page link counts (spec 05 KNW-160 rule 1): distinct
 * in-degree and raw counts, outgoing links by target state, by type, and context coverage.
 */
import { storedPageLinkStats } from '@learning-hub/db/repos/link-analytics'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { guard, pageIdParam, pageScope } from '../_shared'

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { allowMember: true })
  const workspaceId = pageScope(req, 'content.read')
  const pageId = pageIdParam(req)
  return Response.json({ stats: guard(() => storedPageLinkStats(pageId, workspaceId)) })
})
