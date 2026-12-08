/**
 * GET /api/links/stats/vault?workspaceId=&refresh=1  the vault link report (spec 05 KNW-160 rules
 * 3, 5 and 6): states, types, degree distribution, orphans, and the time it was computed with a
 * stale marker once the index was written after it. `refresh=1` recomputes.
 */
import { storedVaultLinkStats } from '@learning-hub/db/repos/link-analytics'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { guard, pageScope } from '../../_shared'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { allowMember: true })
  const workspaceId = pageScope(req, 'content.read')
  const refresh = new URL(req.url).searchParams.get('refresh') === '1'
  return Response.json(guard(() => storedVaultLinkStats(workspaceId, { refresh })))
})
