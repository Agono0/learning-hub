/** GET /api/api-keys/scopes : the scope list with descriptions, the same one the create sheet uses (PAPI-003 rule 10). */
import { SCOPE_CATALOG } from '@learning-hub/core/publicapi'
import { withRoute } from '@/lib/api'
import { requireSessionPrincipal } from '../_session'

export const access = { public: false, scope: 'actor' } as const

export const GET = withRoute(async (req: Request) => {
  requireSessionPrincipal(req)
  return Response.json({ scopes: SCOPE_CATALOG })
})
