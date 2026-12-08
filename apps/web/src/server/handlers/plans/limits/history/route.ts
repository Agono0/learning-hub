/**
 * GET /api/plans/limits/history — the versioned value history of the limit
 * table (LIM-001, spec 15.10). `?key=` narrows to one limit; without it the
 * response carries every versioned key. Values are sentinel-serialized so a
 * JSON round trip never turns "unlimited" into null (ENT-001 rule 7), and
 * each row names its effective dates so "what was the limit on this date"
 * has a plain answer (rule 9).
 */
import { closeOpenVersion, serializeVersion } from '@learning-hub/core/plans'
import { listLimitVersions, listVersionedLimitKeys } from '@learning-hub/db/repos/plan-lifecycle'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const key = new URL(req.url).searchParams.get('key')
  const keys = key ? [key] : listVersionedLimitKeys()
  const history = keys.map((limitKey) => ({
    limitKey,
    versions: closeOpenVersion(listLimitVersions(limitKey)).map(serializeVersion),
  }))
  return Response.json({ history })
})
