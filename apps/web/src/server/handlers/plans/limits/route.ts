/**
 * GET /api/plans/limits — the typed limit table (ENT-001, spec 15.2).
 *
 * The app and the server read the same table (rule 3): this route serves the
 * table itself, values serialized with the named `unlimited` sentinel so a
 * JSON round trip cannot turn Infinity into null (rule 7), plus the table
 * version every audit row names (rule 9) and the retired keys that still
 * resolve (rule 4).
 */
import {
  LIMITS,
  LIMIT_TABLE_VERSION,
  RETIRED_LIMITS,
  serializeLimitValue,
} from '@learning-hub/core/plans'
import { listLimitChanges } from '@learning-hub/db/repos/plans-usage'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  return Response.json({
    version: LIMIT_TABLE_VERSION,
    limits: LIMITS.map((limit) => ({
      key: limit.key,
      unit: limit.unit,
      free: serializeLimitValue(limit.free),
      paid: serializeLimitValue(limit.paid),
      hard: limit.hard,
      behavior: limit.behavior,
      hosted: limit.hosted,
      nearPercent: limit.nearPercent ?? null,
      status: limit.status,
      note: limit.note,
    })),
    retired: RETIRED_LIMITS,
    changes: listLimitChanges(),
  })
})
