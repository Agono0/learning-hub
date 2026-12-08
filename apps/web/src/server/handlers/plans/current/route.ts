/**
 * GET /api/plans/current — the resolved entitlement set (ENT-002, spec 15.2).
 *
 * Returns the set every check reads (never a plan name, rule 2), the source
 * of the resolution (fresh / cached / grace / fallback-free) so the UI can
 * say how current it is, and the active grants and restrictions with their
 * reasons for the admin panel (rules 6 and 7).
 */
import { resolveWorkspaceEntitlements } from '@learning-hub/db/repos/plans-usage'
import { RESOLVE_CACHE_WINDOW_SECONDS } from '@learning-hub/core/plans'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const now = new Date().toISOString()
  const resolved = resolveWorkspaceEntitlements(now)
  return Response.json({
    plan: resolved.set.plan,
    limits: resolved.set.limits,
    features: resolved.set.features,
    restricted: resolved.set.restricted,
    warnings: resolved.set.warnings,
    source: resolved.source,
    resolvedAt: resolved.inputs.resolvedAt,
    cacheWindowSeconds: RESOLVE_CACHE_WINDOW_SECONDS,
    grants: resolved.inputs.grants,
    restrictions: resolved.inputs.restrictions,
    hadTrial: resolved.inputs.hadTrial,
  })
})
