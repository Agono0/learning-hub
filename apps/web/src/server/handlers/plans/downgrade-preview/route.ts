/**
 * GET /api/plans/downgrade-preview?to=<plan> — the sheet an owner sees before
 * a downgrade (DGL-002, spec 15.15): each constrained area with current
 * usage, the new limit and the difference, in a stated order, plus what
 * stops and what stays.
 *
 * The preview is computed from current usage at the moment it is shown
 * (rule 6); `generatedAt` lets the confirm step detect moved usage and show
 * the sheet again. The confirm itself is the billing path's (BIL-002) and
 * does not exist yet, so this is a GET: it changes nothing.
 *
 * Timing: with no billing periods in the tree, `effective` states the local
 * truth — the change applies within the resolve cache window — rather than
 * inventing a period end.
 */
import { buildDowngradePreview } from '@learning-hub/core/entitlements'
import { PLAN_IDS, RESOLVE_CACHE_WINDOW_SECONDS, type PlanId } from '@learning-hub/core/plans'
import { resolveWorkspaceEntitlements } from '@learning-hub/db/repos/plans-usage'
import { currentUsageByLimit } from '@/server/usage-readings'
import { ApiError, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const to = new URL(req.url).searchParams.get('to')
  if (!to || !(PLAN_IDS as readonly string[]).includes(to)) {
    throw new ApiError(400, `pass ?to=${PLAN_IDS.join('|')}`)
  }
  const now = new Date().toISOString()
  const resolved = resolveWorkspaceEntitlements(now)
  const preview = buildDowngradePreview({
    fromPlan: resolved.set.plan,
    toPlan: to as PlanId,
    usageByLimit: currentUsageByLimit('UTC', now),
    effective: {
      at: new Date(Date.parse(now) + RESOLVE_CACHE_WINDOW_SECONDS * 1000).toISOString(),
      periodLabel: 'takes effect within the plan cache window',
    },
    now,
  })
  return Response.json(preview)
})
