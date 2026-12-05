/**
 * Backup and rollback (VTB-530). Before an update applies, the device snapshots the installed copy:
 * the creator-owned release and the learner-owned rows of that template, together, so a rollback
 * restores both exactly (rule 1). Study data outside the template is never in a snapshot and an
 * update or a rollback never reaches it (rule 2).
 *
 * Snapshots are kept for the last three updates and at most 30 days (rule 3, proposal), and their
 * total stays within three times the package size (rule 6, proposal). After a rollback the copy is
 * pinned to the older version until the learner updates again (rule 4).
 */
import type { InstalledTemplate } from './merge'

export const SNAPSHOT_KEEP = 3
export const SNAPSHOT_DAYS = 30
export const SNAPSHOT_DAY_MS = 24 * 60 * 60 * 1000
/** Rule 6: a 10 MB package keeps at most 30 MB of snapshots, so three times its size. */
export const SNAPSHOT_SIZE_FACTOR = 3

export interface InstallSnapshot {
  id: string
  installId: string
  /** The version the copy was at when the snapshot was taken. */
  version: string
  at: number
  /** The whole installed copy: creator release and learner rows in one value. */
  install: InstalledTemplate
}

const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T

/** Rule 1: snapshot both halves of the copy. */
export function takeSnapshot(input: {
  installId: string
  install: InstalledTemplate
  at: number
  id: string
}): InstallSnapshot {
  return {
    id: input.id,
    installId: input.installId,
    version: input.install.version,
    at: input.at,
    install: clone(input.install),
  }
}

/** Rule 2: what a rollback puts back, as a copy the caller may mutate freely. */
export function restoreSnapshot(snapshot: InstallSnapshot): InstalledTemplate {
  return clone(snapshot.install)
}

/** Rule 3: rollback is offered for 30 days after the update. */
export function canRollback(snapshot: InstallSnapshot, now: number): boolean {
  return now - snapshot.at <= SNAPSHOT_DAYS * SNAPSHOT_DAY_MS
}

/** The size of one snapshot's stored JSON, which is what retention counts (rule 6). */
export function snapshotBytes(snapshot: InstallSnapshot): number {
  return JSON.stringify(snapshot).length
}

/**
 * Rule 3 and 6: newest first, keep at most three, drop anything older than 30 days, and stop
 * adding once the stored snapshots reach three times the package size. `packageBytes` is the size
 * of the installed copy itself; when it is unknown the size cap is not applied.
 */
export function pruneSnapshots(
  snapshots: readonly InstallSnapshot[],
  now: number,
  packageBytes?: number,
): InstallSnapshot[] {
  const kept = snapshots
    .filter((s) => canRollback(s, now))
    .sort((a, b) => b.at - a.at)
    .slice(0, SNAPSHOT_KEEP)
  if (packageBytes === undefined || packageBytes <= 0) return kept
  const cap = packageBytes * SNAPSHOT_SIZE_FACTOR
  const out: InstallSnapshot[] = []
  let used = 0
  for (const s of kept) {
    const bytes = snapshotBytes(s)
    if (used + bytes > cap) continue
    used += bytes
    out.push(s)
  }
  return out
}

/**
 * Rule 4: after a rollback the copy stays at the older version. The pin is the version the learner
 * rolled back to; a pending release equal to it is skipped until the learner updates again.
 */
export interface InstallPin {
  version: string
  at: number
}

export function pinAfterRollback(snapshot: InstallSnapshot, at: number): InstallPin {
  return { version: snapshot.version, at }
}

export function isPinnedTo(pin: InstallPin | null | undefined, version: string): boolean {
  return pin !== null && pin !== undefined && pin.version === version
}
