/**
 * Current usage readings (bundle 9 slice 9f): the one place the plan
 * lifecycle handlers read "what is the workspace using right now", so the
 * over-limit state, the downgrade preview and the warning banners all see
 * the same USE-001 counts the usage screen shows (LMT-001 rule 2).
 */
import { METERS, windowFor } from '@learning-hub/core/usage'
import { AUTOMATION_RUNS_LIMIT_KEY } from '@learning-hub/db/repos/automation-quota'
import { LOCAL_WORKSPACE_ID, readMeter } from '@learning-hub/db/repos/plans-usage'
import { automationRunsUsed } from '@/server/automation-usage'

/** Current measured value per metered limit key, in the named timezone's window. */
export function currentUsageByLimit(tz: string, now: string): Record<string, number> {
  const usage: Record<string, number> = {}
  for (const spec of METERS) {
    const window = windowFor({ kind: spec.window, rollingDays: spec.rollingDays }, tz, now)
    const stored = readMeter({ limitKey: spec.limitKey, windowStart: window.start })
    // The automation run cap is counted by the engine from the run rows, not from the meter table
    // (#2890). A quota that cannot be read is null here, which is skipped like any unmeasured meter.
    const used =
      spec.limitKey === AUTOMATION_RUNS_LIMIT_KEY
        ? automationRunsUsed(LOCAL_WORKSPACE_ID, now)
        : (stored?.value ?? null)
    // An unmeasured meter is skipped, not read as zero (USE-001 rule 5).
    if (used !== null) usage[spec.limitKey] = used
  }
  return usage
}

/** The current cycle (window start) per metered limit, for warning rows. */
export function currentCycleByLimit(tz: string, now: string): Record<string, string> {
  const cycles: Record<string, string> = {}
  for (const spec of METERS) {
    const window = windowFor({ kind: spec.window, rollingDays: spec.rollingDays }, tz, now)
    cycles[spec.limitKey] = window.start
  }
  return cycles
}
