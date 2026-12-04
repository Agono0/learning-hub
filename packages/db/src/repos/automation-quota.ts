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
 * The cap and window for one workspace. `limit` is null only when the plan says runs are not capped
 * (the unlimited sentinel, Infinity in a resolved set). A limit table that has no
 * `automation_runs_monthly` key, or a value that is not a number, comes back `unreadable` and the
 * engine refuses the run: a cap that cannot be read is never silently unlimited.
 */
export function workspaceRunQuota(workspaceId: string, now: number = Date.now()): RunQuota {
  const nowIso = new Date(now).toISOString()
  const window = windowFor({ kind: 'calendar-month' }, 'UTC', nowIso)
  const limits = resolveWorkspaceEntitlements(nowIso, { workspaceId }).set.limits
  return quotaFromLimit(limits[AUTOMATION_RUNS_LIMIT_KEY], window.start, window.end)
}

/** The decision on its own, so a test can hand it a limit table that lost the key. */
export function quotaFromLimit(
  raw: number | undefined,
  periodStart: string,
  resetAt: string | null,
): RunQuota {
  if (raw === Infinity) return { limit: null, periodStart, resetAt }
  if (typeof raw !== 'number' || !Number.isFinite(raw) || raw < 0)
    return { limit: null, unreadable: true, periodStart, resetAt }
  return { limit: raw, periodStart, resetAt }
}
