/**
 * GET /api/automations/usage?workspaceId= : what a workspace's automations have used this month
 * (AUE-009 rules 4 to 9).
 *
 * One answer for three screens: the Overview banner (used over limit, the reset date, the runs the
 * quota refused), the Rules list (runs this month per rule) and the enable switch (how many rules
 * are on against the plan's count cap). Every number is read from the same place the engine
 * enforces it: the cap and window from `workspaceRunQuota`, the count from `countRunsSince`, the
 * drops from `dropsInPeriod`, the per-rule split from the same run rows, the count cap from the
 * entitlement set. Nothing is cached here and nothing is recomputed from a second source.
 *
 * A read only: it writes no notice. "Told once per period" is the banner itself, which is derived
 * from the drop rows and so appears once per workspace per period by construction.
 *
 * Access (PRM-080, deny by default): a workspace member.
 */
import { z } from 'zod'
import {
  AUTOMATIONS_ENABLED_LIMIT_KEY,
  enableCapFromLimit,
  enabledCount,
} from '@learning-hub/core/plans/automation-limit'
import { workspaceRunQuota } from '@learning-hub/db/repos/automation-quota'
import { runsPerRuleSince } from '@learning-hub/db/repos/automation-usage'
import { resolveWorkspaceEntitlements } from '@learning-hub/db/repos/plans-usage'
import * as automationsRepo from '@learning-hub/db/repos/automations'
import { readQuery, withRoute } from '@/lib/api'
import { withAccess } from '@/server/route-access'
import { requireKeyHolds, requirePrincipal, requireSeat } from '@/lib/auth'

export const access = { public: false, scope: 'workspace-member' } as const

const querySchema = z.object({ workspaceId: z.string().trim().min(1).max(200) })

export const GET = withRoute(withAccess(access, async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'automation.read')
  const { workspaceId } = readQuery(req, querySchema)
  requireSeat(principal, workspaceId)
  const now = Date.now()
  const quota = workspaceRunQuota(workspaceId, now)
  const since = Date.parse(quota.periodStart)
  const drops = automationsRepo.dropsInPeriod(workspaceId, quota.periodStart)
  const rules = automationsRepo.listRules(workspaceId)
  const cap = enableCapFromLimit(
    resolveWorkspaceEntitlements(new Date(now).toISOString(), { workspaceId }).set.limits[
      AUTOMATIONS_ENABLED_LIMIT_KEY
    ],
  )
  return Response.json({
    limit: quota.limit,
    unreadable: quota.unreadable === true,
    used: automationsRepo.countRunsSince(workspaceId, since),
    periodStart: quota.periodStart,
    resetAt: quota.resetAt,
    drops: drops.map((d) => ({
      ruleId: d.ruleId,
      runKey: d.runKey,
      code: d.code,
      at: d.createdAt,
    })),
    perRule: runsPerRuleSince(workspaceId, since),
    enabled: {
      count: enabledCount(rules),
      cap: cap.unreadable ? null : cap.cap,
      unreadable: cap.unreadable,
    },
  })
}))
