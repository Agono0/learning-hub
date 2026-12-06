/**
 * The writers behind the operator areas' stored facts (S6-AK).
 *
 * `GET /api/operator/areas` reads three workspace settings - `admin.backupRuns`,
 * `admin.lastDrillAt` and `retention.settings` - and until something writes them the areas can
 * only show the rules. These are the writers, one per job-completion or settings moment:
 *
 * - `recordBackupRunCompletion` is the backup-run job's completion hook: the finished run (its
 *   outcome and cause, never any content) is appended to the stored run list, capped so the list
 *   stays a recent window.
 * - `recordRestoreDrillCompletion` is the drill's completion hook: it stamps the day the drill
 *   ran, which is what the 90-day cadence nudge reads.
 * - `writeWorkspaceRetentionSettings` is the retention settings save: the periods are normalized
 *   by `core/retention/settings` first, and an incomplete or out-of-range answer is refused with
 *   the problems named - "keep forever" is a value, never the absence of one.
 *
 * Every write goes through `setWorkspaceSetting`, so the capability check and the audit entry
 * (old and new values) come with it. No migration: the facts live in the workspace settings
 * table the readers already use.
 */
import {
  getWorkspaceSettings,
  memberRowForActor,
  setWorkspaceSetting,
} from '@learning-hub/db/repos/workspace-admin'
import type { BackupRun } from '@learning-hub/core/admin/backups'
import {
  normalizeWorkspaceRetention,
  type RetentionProblem,
} from '@learning-hub/core/retention/settings'

/** The stored run list is a recent window, not a history: the screen needs the newest runs. */
const BACKUP_RUNS_KEPT = 50

/**
 * `setWorkspaceSetting` gates on the member row id; the hooks are called with the account actor
 * id (the principal). Resolve one to the other; a caller with no membership writes nothing.
 */
function memberIdFor(workspaceId: string, actorId: string): string {
  const member = memberRowForActor(workspaceId, actorId)
  if (!member) throw new Error(`no member for actor ${actorId} in workspace ${workspaceId}`)
  return member.id
}

export function recordBackupRunCompletion(input: {
  workspaceId: string
  actorId: string
  run: BackupRun
}): { kept: number } {
  const current = getWorkspaceSettings(input.workspaceId).find(
    (row) => row.key === 'admin.backupRuns',
  )?.value
  const runs = (Array.isArray(current) ? (current as BackupRun[]) : []).concat(input.run)
  const kept = runs.slice(-BACKUP_RUNS_KEPT)
  setWorkspaceSetting({
    workspaceId: input.workspaceId,
    actorId: memberIdFor(input.workspaceId, input.actorId),
    key: 'admin.backupRuns',
    value: kept,
  })
  return { kept: kept.length }
}

export function recordRestoreDrillCompletion(input: {
  workspaceId: string
  actorId: string
  at: string
}): void {
  setWorkspaceSetting({
    workspaceId: input.workspaceId,
    actorId: memberIdFor(input.workspaceId, input.actorId),
    key: 'admin.lastDrillAt',
    value: input.at,
  })
}

export type RetentionWriteResult = { ok: true } | { ok: false; problems: RetentionProblem[] }

export function writeWorkspaceRetentionSettings(input: {
  workspaceId: string
  actorId: string
  periods: Record<string, unknown>
}): RetentionWriteResult {
  const normalized = normalizeWorkspaceRetention(input.periods)
  if (!normalized.ok) {
    return { ok: false, problems: normalized.problems }
  }
  setWorkspaceSetting({
    workspaceId: input.workspaceId,
    actorId: memberIdFor(input.workspaceId, input.actorId),
    key: 'retention.settings',
    value: normalized.settings,
  })
  return { ok: true }
}
