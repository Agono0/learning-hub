/**
 * Backup and rollback (VTB-530). Before an update applies, the device snapshots the installed copy -
 * the creator's rows and the learner's rows together - so a failed update restores itself (rule 5),
 * the learner can go back for a while (rule 3), and study data outside the template is never part of
 * it (rule 2). Pure: a snapshot is a value, restoring returns a new stored copy, and pruning decides
 * what to drop without touching the disk.
 */
import type { StoredInstall } from './install-store'

/** Rule 3: rollback is offered for thirty days after an update. */
export const SNAPSHOT_RETENTION_DAYS = 30
export const SNAPSHOT_RETENTION_MS = SNAPSHOT_RETENTION_DAYS * 24 * 60 * 60 * 1000
/** Rule 3: the last three updates keep their snapshots. */
export const MAX_SNAPSHOTS = 3
/** Rule 6: a 10 MB package keeps at most 30 MB of snapshots, held as characters here. */
export const MAX_SNAPSHOT_CHARS = 30 * 1024 * 1024

export type SnapshotReason = 'pre-update' | 'manual' | 'pre-rollback'

export interface InstallSnapshot {
  id: string
  installId: string
  /** The version the copy was on when the snapshot was taken. */
  version: string
  /** The whole stored copy, creator rows and learner rows together, as JSON. */
  installJson: string
  createdAt: number
  reason: SnapshotReason
}

/** Rule 1: every update takes one before it writes anything. */
export function snapshotInstall(
  stored: StoredInstall,
  id: string,
  now: number,
  reason: SnapshotReason = 'pre-update',
): InstallSnapshot {
  return {
    id,
    installId: stored.id,
    version: stored.install.version,
    installJson: JSON.stringify(stored),
    createdAt: now,
    reason,
  }
}

export type RestoreResult =
  | { ok: true; stored: StoredInstall }
  | { ok: false; code: 'unreadable' | 'wrong-install'; message: string }

/**
 * Rule 2: restoring puts back exactly what the snapshot holds - both halves of the copy - and
 * nothing else. A snapshot for another install, or one whose payload no longer parses, is refused
 * rather than half-applied.
 */
export function restoreSnapshot(snapshot: InstallSnapshot, installId: string): RestoreResult {
  if (snapshot.installId !== installId) {
    return {
      ok: false,
      code: 'wrong-install',
      message: 'This snapshot belongs to a different installed copy',
    }
  }
  let parsed: unknown
  try {
    parsed = JSON.parse(snapshot.installJson)
  } catch {
    return { ok: false, code: 'unreadable', message: 'This snapshot cannot be read' }
  }
  const candidate = parsed as Partial<StoredInstall> | null
  if (
    !candidate ||
    typeof candidate !== 'object' ||
    !candidate.install ||
    candidate.id !== installId
  ) {
    return { ok: false, code: 'unreadable', message: 'This snapshot cannot be read' }
  }
  return { ok: true, stored: candidate as StoredInstall }
}

export type RollbackRefusal = 'no-snapshot' | 'too-old' | 'nothing-to-go-back-to'

export type RollbackPlan =
  | { allowed: true; snapshot: InstallSnapshot; pinnedVersion: string }
  | { allowed: false; code: RollbackRefusal; message: string }

/**
 * Rule 3 and rule 4: rollback is offered for the newest snapshot inside the window. After a rollback
 * the copy stays on the older version until the learner taps update again, so the plan names the
 * version it pins to.
 */
export function planRollback(
  snapshots: readonly InstallSnapshot[],
  installId: string,
  now: number,
): RollbackPlan {
  const mine = snapshots
    .filter((snapshot) => snapshot.installId === installId)
    .sort((a, b) => b.createdAt - a.createdAt)
  const newest = mine[0]
  if (!newest) {
    return { allowed: false, code: 'no-snapshot', message: 'There is no backup to go back to' }
  }
  if (now - newest.createdAt > SNAPSHOT_RETENTION_MS) {
    return {
      allowed: false,
      code: 'too-old',
      message: `Backups are kept for ${SNAPSHOT_RETENTION_DAYS} days`,
    }
  }
  return { allowed: true, snapshot: newest, pinnedVersion: newest.version }
}

/**
 * Rule 5: an update applies fully or not at all. The caller hands in the write, which either
 * returns the new copy or throws; a throw restores the snapshot and reports why.
 */
export function applyWithSnapshot(
  stored: StoredInstall,
  id: string,
  now: number,
  apply: (current: StoredInstall) => StoredInstall,
):
  | { ok: true; stored: StoredInstall; snapshot: InstallSnapshot }
  | { ok: false; stored: StoredInstall; snapshot: InstallSnapshot; message: string } {
  const snapshot = snapshotInstall(stored, id, now, 'pre-update')
  try {
    const next = apply(stored)
    return { ok: true, stored: next, snapshot }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'The update failed'
    return { ok: false, stored, snapshot, message }
  }
}

export interface PruneResult {
  kept: InstallSnapshot[]
  dropped: InstallSnapshot[]
  /** Why the drop happened, so the history can say a backup aged out rather than vanished. */
  droppedChars: number
}

/**
 * Rule 3 and rule 6: keep the newest few inside the window, and stop when the size cap is reached.
 * Newest first, so an old backup is never kept at the cost of a recent one.
 */
export function pruneSnapshots(
  snapshots: readonly InstallSnapshot[],
  now: number,
  options: { maxSnapshots?: number; maxChars?: number } = {},
): PruneResult {
  const maxSnapshots = options.maxSnapshots ?? MAX_SNAPSHOTS
  const maxChars = options.maxChars ?? MAX_SNAPSHOT_CHARS
  const sorted = [...snapshots].sort((a, b) => b.createdAt - a.createdAt)
  const kept: InstallSnapshot[] = []
  const dropped: InstallSnapshot[] = []
  let chars = 0
  for (const snapshot of sorted) {
    const expired = now - snapshot.createdAt > SNAPSHOT_RETENTION_MS
    const overCount = kept.length >= maxSnapshots
    const overSize = chars + snapshot.installJson.length > maxChars
    if (expired || overCount || overSize) {
      dropped.push(snapshot)
      continue
    }
    kept.push(snapshot)
    chars += snapshot.installJson.length
  }
  return { kept, dropped, droppedChars: dropped.reduce((sum, s) => sum + s.installJson.length, 0) }
}
