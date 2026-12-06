/**
 * The automation run meter, as the engine counts it (#2890).
 *
 * The automations engine enforces the monthly run cap from the run rows themselves
 * (`countRunsSince`), and nothing writes the `automation_runs_monthly` meter row, so every reader
 * that wants that meter's value asks here instead of `readMeter`. The figure is the one the engine
 * refuses a run on, so a reading and a refusal never disagree about the same limit.
 *
 * A quota that cannot be read answers null, and every reader treats null as "not measured" rather
 * than as zero (USE-001 rule 5).
 */
import { workspaceRunQuota } from '@learning-hub/db/repos/automation-quota'
import { LOCAL_WORKSPACE_ID } from '@learning-hub/db/repos/plans-usage'
import * as automationsRepo from '@learning-hub/db/repos/automations'

export function automationRunsUsed(
  workspaceId: string = LOCAL_WORKSPACE_ID,
  now: string = new Date().toISOString(),
): number | null {
  const quota = workspaceRunQuota(workspaceId, Date.parse(now))
  if (quota.unreadable) return null
  return automationsRepo.countRunsSince(workspaceId, Date.parse(quota.periodStart))
}
