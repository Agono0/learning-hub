/**
 * The monthly automation run quota a workspace's own plan allows (AUE-009 rule 5, spec 14.5).
 *
 * The engine cannot read a plan, so it asks its caller for this through `DispatchOptions.runQuota`.
 * This is the resolver production callers pass: the workspace's own entitlement set (ENT-002, never
 * another workspace's) read on the same limit table the usage screen reads, and the same
 * calendar-month window that screen shows, so a drop and a reading never disagree about the period.
 */
import { windowFor } from '@learning-hub/core/usage'
import type { RunQuota } from '../automation-engine'
import { resolveWorkspaceEntitlements } from './plans-usage'

export const AUTOMATION_RUNS_LIMIT_KEY = 'automation_runs_monthly'

/**
 * The cap and window for one workspace. `limit` is null only when the plan does not cap runs
 * (an unlimited entry, or a limit table that no longer has the key): a cap that cannot be read is
 * never silently unlimited, because an unresolved quota must not read as permission.
 */
export function workspaceRunQuota(workspaceId: string, now: number = Date.now()): RunQuota {
  const nowIso = new Date(now).toISOString()
  const window = windowFor({ kind: 'calendar-month' }, 'UTC', nowIso)
  const limits = resolveWorkspaceEntitlements(nowIso, { workspaceId }).set.limits
  const raw = limits[AUTOMATION_RUNS_LIMIT_KEY]
  const limit = raw === undefined || !Number.isFinite(raw) ? null : raw
  return { limit, periodStart: window.start, resetAt: window.end }
}
