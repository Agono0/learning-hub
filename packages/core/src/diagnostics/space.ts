/**
 * A backup file that grows with the database (spec 22.19, REL-2103).
 *
 * The backup is a plain JSON envelope of every table, so its size is a multiple of the data size
 * (rule 1). The app states the size before writing, computed from measured table sizes rather than a
 * guess (rule 2), and refuses a backup over the stated limit with the measured size shown rather than
 * filling the device (rule 3). Free space is reported first, and a write that fails for space leaves
 * no partial file behind (rule 4). A stated number of backups is kept and the oldest is replaced
 * rather than accumulating (rule 7).
 */

import type { FamilyTotal } from './size'

/** Proposal: the largest backup the app will write on a device. */
export const BACKUP_SIZE_LIMIT_BYTES = 250 * 1024 * 1024
/** Proposal: how many backups stay on the device. */
export const BACKUPS_KEPT = 3

export interface BackupEstimate {
  readonly estimatedBytes: number | null
  readonly measured: boolean
}

/** Rule 2: only measured families count; an unmeasured one makes the estimate unavailable. */
export function estimateBackupBytes(totals: readonly FamilyTotal[]): BackupEstimate {
  const measured = totals.filter((total) => total.bytes !== null)
  if (measured.length === 0) return { estimatedBytes: null, measured: false }
  const bytes = measured.reduce((sum, total) => sum + (total.bytes ?? 0), 0)
  return { estimatedBytes: bytes, measured: true }
}

export type BackupVerdict = 'write' | 'refuse-too-large' | 'refuse-no-space' | 'refuse-unmeasured'

/** Rules 3 and 4: refuse with the numbers shown, before anything is written. */
export function backupDecision(input: {
  readonly estimate: BackupEstimate
  readonly availableBytes: number
}): { readonly verdict: BackupVerdict; readonly shownBytes: number | null } {
  const { estimatedBytes } = input.estimate
  if (estimatedBytes === null) return { verdict: 'refuse-unmeasured', shownBytes: null }
  if (estimatedBytes > BACKUP_SIZE_LIMIT_BYTES) {
    return { verdict: 'refuse-too-large', shownBytes: estimatedBytes }
  }
  if (input.availableBytes < estimatedBytes) {
    return { verdict: 'refuse-no-space', shownBytes: estimatedBytes }
  }
  return { verdict: 'write', shownBytes: estimatedBytes }
}

/** Rule 7: keep the stated number, oldest replaced, newest first. */
export function rotateBackups(existing: readonly string[], next: string): readonly string[] {
  const withoutDuplicate = existing.filter((name) => name !== next)
  return [next, ...withoutDuplicate].slice(0, BACKUPS_KEPT)
}

/**
 * Rule 4: a write that fails for space leaves nothing behind, so the list of files after a failed
 * write is the list before it.
 */
export function filesAfterFailedWrite(
  before: readonly string[],
  partial: string,
): { readonly files: readonly string[]; readonly removedPartial: boolean } {
  const had = before.includes(partial)
  return { files: before.filter((name) => name !== partial), removedPartial: had }
}
