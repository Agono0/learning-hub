/**
 * The limit warnings the admin screen shows (WS-2, ALW-001 to ALW-003). Reads the numbers the
 * enforcement reads (the same meters and the same resolved limits as the health summary), asks
 * `core/admin/limit-warnings` for the state and the words, and remembers what the owner was told.
 * An unmeasured meter is skipped, never read as zero (USE-001 rule 5).
 */
import { AUTOMATION_RUNS_LIMIT_KEY } from '@learning-hub/db/repos/automation-quota'
import { readMeter, resolveWorkspaceEntitlements } from '@learning-hub/db/repos/plans-usage'
import * as limitWarningsRepo from '@learning-hub/db/repos/limit-warnings'
import { decideNotice, readLimit, type LimitWarning } from '@learning-hub/core/admin/limit-warnings'
import { METERS, windowFor } from '@learning-hub/core/usage'
import { automationRunsUsed } from '@/server/automation-usage'

export interface LimitWarningRow extends LimitWarning {
  /** True when this read is the one that tells the owner (once per continuous approach). */
  notify: boolean
}

export function readLimitWarnings(input: {
  workspaceId: string
  tz: string
  now: string
}): LimitWarningRow[] {
  const resolved = resolveWorkspaceEntitlements(input.now, { workspaceId: input.workspaceId })
  const limits = resolved.set.limits
  const ledger = limitWarningsRepo.readLedger(input.workspaceId)
  const rows: LimitWarningRow[] = []
  for (const spec of METERS) {
    const window = windowFor(
      { kind: spec.window, rollingDays: spec.rollingDays },
      input.tz,
      input.now,
    )
    const stored = readMeter({
      workspaceId: input.workspaceId,
      limitKey: spec.limitKey,
      windowStart: window.start,
    })
    // The automation run cap is counted by the engine from the run rows, not from the meter table
    // (#2890). A quota that cannot be read is null here, which is skipped like any unmeasured meter.
    const used =
      spec.limitKey === AUTOMATION_RUNS_LIMIT_KEY
        ? automationRunsUsed(input.workspaceId, input.now)
        : (stored?.value ?? null)
    if (used === null) continue
    const cap = limits[spec.limitKey]
    const warning = readLimit({
      limitKey: spec.limitKey,
      limitLabel: spec.limitKey,
      used,
      limit: typeof cap === 'number' && Number.isFinite(cap) ? cap : null,
      resetsEachPeriod: spec.window !== 'level',
    })
    const decision = decideNotice(warning, ledger.get(spec.limitKey))
    limitWarningsRepo.writeLedgerEntry(input.workspaceId, decision.nextLedger)
    rows.push({ ...warning, notify: decision.notify })
  }
  return rows
}
