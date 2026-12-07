/**
 * The monthly saved-search run quota a workspace's own plan allows (spec 09 COL-435, USE-001).
 *
 * The same shape as `automation-quota.ts`, on purpose: the workspace's own entitlement set (ENT-002,
 * never another workspace's), the same calendar-month window the usage screen shows, and the same rule
 * that a cap which cannot be read is never silently unlimited.
 */
import { windowFor } from '@learning-hub/core/usage'
import { resolveWorkspaceEntitlements } from './plans-usage'
import { countSavedSearchRunsSince } from './saved-search-runs'

export const SAVED_SEARCH_RUNS_LIMIT_KEY = 'saved_search_runs_monthly'

export interface SavedSearchRunQuota {
  /** The cap for the month, or null when the plan does not cap runs. */
  limit: number | null
  /** True when the limit table has no usable number for this key; the caller refuses the run. */
  unreadable: boolean
  /** Runs already served in this window. */
  used: number
  periodStart: string
  resetAt: string | null
}

export function workspaceSavedSearchRunQuota(
  workspaceId: string,
  now: number = Date.now(),
): SavedSearchRunQuota {
  const nowIso = new Date(now).toISOString()
  const window = windowFor({ kind: 'calendar-month' }, 'UTC', nowIso)
  const limits = resolveWorkspaceEntitlements(nowIso, { workspaceId }).set.limits
  const raw: number | undefined = limits[SAVED_SEARCH_RUNS_LIMIT_KEY]
  const unreadable =
    raw !== Infinity && (typeof raw !== 'number' || !Number.isFinite(raw) || raw < 0)
  const limit = raw === Infinity ? null : unreadable ? null : (raw as number)
  return {
    limit,
    unreadable,
    used: countSavedSearchRunsSince(workspaceId, Date.parse(window.start)),
    periodStart: window.start,
    resetAt: window.end,
  }
}
