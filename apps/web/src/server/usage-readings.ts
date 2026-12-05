/**
 * Current usage readings (bundle 9 slice 9f): the one place the plan
 * lifecycle handlers read "what is the workspace using right now", so the
 * over-limit state, the downgrade preview and the warning banners all see
 * the same USE-001 counts the usage screen shows (LMT-001 rule 2).
 */
import { METERS, windowFor } from '@learning-hub/core/usage'
import { readMeter } from '@learning-hub/db/repos/plans-usage'

/** Current measured value per metered limit key, in the named timezone's window. */
export function currentUsageByLimit(tz: string, now: string): Record<string, number> {
  const usage: Record<string, number> = {}
  for (const spec of METERS) {
    const window = windowFor({ kind: spec.window, rollingDays: spec.rollingDays }, tz, now)
    const stored = readMeter({ limitKey: spec.limitKey, windowStart: window.start })
    // An unmeasured meter is skipped, not read as zero (USE-001 rule 5).
    if (stored) usage[spec.limitKey] = stored.value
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
