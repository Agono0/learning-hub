/**
 * GET /api/capture/items/export?includePrivate=1
 *
 * The capture items as an export file (CAP-27 rule 3, CAP-35 rule 5): bodies untouched, provenance
 * in a metadata block, and items from a private window left out unless `includePrivate=1`.
 */
import { listInbox } from '@learning-hub/db/repos/capture-inbox'
import { buildItemsExport } from '@learning-hub/core/capture/items-export'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'capture.read' } as const

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'capture.read' })
  const includePrivate = new URL(req.url).searchParams.get('includePrivate') === '1'
  const built = buildItemsExport(listInbox(principal, {}), includePrivate)
  return Response.json(
    { exportedAt: new Date().toISOString(), ...built },
    { headers: { 'cache-control': 'no-store' } },
  )
})
