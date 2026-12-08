/**
 * GET /api/pages/reviews?workspaceId=  the Reviews view (spec 04.35 PGS-462 rules 3 and 5): the open
 * reviews the signed-in person asked for or still has to answer, overdue ones first. Closed
 * reviews are not listed.
 */
import { listMyReviews } from '@learning-hub/db/repos/page-workflow'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope } from '../route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

export const GET = withRoute(async (req: Request) => {
  const workspaceId = pageScope(req, 'content.read')
  const principal = requirePrincipal(req, { workspaceId })
  return Response.json({ reviews: listMyReviews({ workspaceId, userId: principal.actorId }) })
})
