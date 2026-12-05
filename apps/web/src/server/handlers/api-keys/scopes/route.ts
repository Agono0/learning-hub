/** GET /api/api-keys/scopes : the scope list with descriptions, the same one the create sheet uses (PAPI-003 rule 10). */
import { SCOPE_CATALOG } from '@learning-hub/core/publicapi'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  return Response.json({ scopes: SCOPE_CATALOG })
})
