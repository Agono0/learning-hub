/**
 * GET /api/plans/over-limit — the computed over-limit state with the ways
 * out (DGL-001, DGL-003; spec 15.15).
 *
 * The state is computed per request from the same limit table and meter
 * counts the refusals use (rule 1); only the entered/cleared events are
 * stored. The response carries the stated clear window (DGL-003 rule 4) so
 * the banner can say how long a fix takes to show, and the latest recorded
 * event so a support question has an answer (rule 5).
 *
 * The local app has one workspace; the hosted route shape
 * (`/api/workspaces/:id/over-limit`) lands with membership.
 */
import {
  OVER_LIMIT_CLEAR_WINDOW_SECONDS,
  computeOverLimitAreas,
  waysOut,
} from '@learning-hub/core/entitlements'
import { latestOverLimitEvent } from '@learning-hub/db/repos/plan-lifecycle'
import { resolveWorkspaceEntitlements } from '@learning-hub/db/repos/plans-usage'
import { currentUsageByLimit } from '@/server/usage-readings'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const now = new Date().toISOString()
  const resolved = resolveWorkspaceEntitlements(now)
  const usage = currentUsageByLimit('UTC', now)
  const areas = computeOverLimitAreas(resolved.set, usage)
  const latest = latestOverLimitEvent()
  return Response.json({
    overLimit: areas.length > 0,
    areas,
    // Archiving notes does not free hosted storage; the banner says which (rule 3).
    waysOut: areas.map((area) => ({
      limitKey: area.limitKey,
      ways: waysOut(area, { archiveCounts: false }),
    })),
    clearWindowSeconds: OVER_LIMIT_CLEAR_WINDOW_SECONDS,
    retentionNote:
      'Retention keeps running on its own schedule while the workspace is over its limit.',
    latestEvent: latest ?? null,
    generatedAt: now,
  })
})
