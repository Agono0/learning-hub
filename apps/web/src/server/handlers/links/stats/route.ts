/**
 * GET /api/links/stats?workspaceId=&pageId=  per-page link counts (spec 05 KNW-160 rule 1): distinct
 * in-degree and raw counts, outgoing links by target state, by type, and context coverage.
 */
import { storedPageLinkStats } from '@learning-hub/db/repos/link-analytics'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requirePageAccess } from '../../pages/_collab'
import { guard, pageIdParam, pageScope } from '../_shared'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true })
  const workspaceId = pageScope(req, 'content.read')
  const pageId = pageIdParam(req)
  // The page is named in the query, not in the path, so `pageScope` only proved the seat. These
  // counts are that page's own structure: a member with no seat on it gets the same 404 a missing
  // page answers with, rather than a summary of a page they cannot open.
  requirePageAccess(principal, workspaceId, pageId, 'content.read', 'read')
  return Response.json({ stats: guard(() => storedPageLinkStats(pageId, workspaceId)) })
})
