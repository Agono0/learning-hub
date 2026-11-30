/** GET /api/api-keys/scopes : the scope list with descriptions, the same one the create sheet uses (PAPI-003 rule 10). */
import { SCOPE_CATALOG } from '@learning-hub/core/publicapi'
import { withRoute } from '@/lib/api'

export const GET = withRoute(async () => Response.json({ scopes: SCOPE_CATALOG }))
