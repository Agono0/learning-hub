/**
 * The runner for stored backup schedules (spec 04 PGS-341, PGS-342).
 *
 * A schedule is due when it is enabled, has a destination and its stored `nextRunAt` has passed.
 * The slot is claimed with a conditional update before the run starts: the write lands only if the
 * stored next run is still the one this runner read, so two processes cannot both run one slot, and
 * a run that dies leaves `lastRunAt` alone, which the health line reads as stale data rather than
 * as a backup.
 *
 * Called from two places, both of which land here: the timer the web server starts at boot
 * (`src/instrumentation.ts`) and `POST /api/backup/due` for an install whose cron drives it.
 */
import {
  claimBackupSlot,
  getBackupSchedule,
  listBackupSchedules,
} from '@learning-hub/db/repos/backup-schedule'
import { nextBackupRunAt } from '@learning-hub/core/pages/backup-plan'
import { runBackup } from './backup-run'

export interface DueBackupResult {
  workspaceId: string
  outcome: 'ran' | 'failed'
  dir?: string
  bytes?: number
  verify?: 'verified' | 'failed'
  error?: string
}

/** The workspaces whose stored schedule is due at `now`, optionally narrowed to one. */
export function dueBackupWorkspaces(now: number, only?: string): string[] {
  return listBackupSchedules()
    .filter((schedule) => only === undefined || schedule.workspaceId === only)
    .filter(
      (schedule) =>
        schedule.enabled &&
        schedule.destination !== '' &&
        schedule.nextRunAt !== null &&
        schedule.nextRunAt <= now,
    )
    .map((schedule) => schedule.workspaceId)
}

/** Run every due schedule. One workspace's failure does not stop the next one. */
export async function runDueBackups(
  opts: { now?: number; workspaceId?: string } = {},
): Promise<DueBackupResult[]> {
  const now = opts.now ?? Date.now()
  const results: DueBackupResult[] = []
  for (const workspaceId of dueBackupWorkspaces(now, opts.workspaceId)) {
    const schedule = getBackupSchedule(workspaceId)
    const dueAt = schedule.nextRunAt
    if (dueAt === null) continue
    // Claim the slot before the work starts; see the header for why it is not after.
    const claimed = claimBackupSlot(
      workspaceId,
      dueAt,
      nextBackupRunAt(schedule.frequency, schedule.hour, now),
    )
    if (!claimed) continue
    try {
      const run = await runBackup(workspaceId, schedule.destination, now)
      results.push({
        workspaceId,
        outcome: 'ran',
        dir: run.dir,
        bytes: run.bytes,
        verify: run.verdict,
      })
    } catch (e) {
      results.push({
        workspaceId,
        outcome: 'failed',
        error: e instanceof Error ? e.message : String(e),
      })
    }
  }
  return results
}
