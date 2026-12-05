/**
 * A backup that still holds deleted data (spec 22.17, REL-1906).
 *
 * A backup taken before a deletion still holds that data until it expires, and the deletion run does
 * not reach into backups (rule 1). The window is stated in days and the sentence is generated from
 * the configuration rather than typed, so the statement cannot drift from the setting (rule 2). A
 * restore from a backup that predates a deletion re-applies the deletion registry on the restored
 * data before the restore counts as complete (rule 3), and a restore that cannot re-apply it is
 * refused with the accounts named (rule 4). The run records which backup generation was current, so
 * a restore can be checked against it (rule 5).
 */

/** The window the app states when the configuration names none. */
export const DEFAULT_BACKUP_WINDOW_DAYS = 30

/** Rule 2: the sentence is built from the number, never typed beside it. */
export function backupStatement(windowDays: number): string {
  if (!Number.isInteger(windowDays) || windowDays <= 0) {
    throw new Error(`a backup window must be a positive number of days, got ${windowDays}`)
  }
  return `Backups are not edited by a deletion. A backup taken before it expires after ${windowDays} days.`
}

export interface CompletedDeletion {
  readonly accountRef: string
  readonly completedAt: string
  /** Rule 5: the backup generation that was current when the run finished. */
  readonly backupGeneration: string
}

export interface RestoreInput {
  /** The generation of the backup being restored. */
  readonly backupGeneration: string
  /** Every completed deletion this install recorded. */
  readonly completed: readonly CompletedDeletion[]
  /** Accounts present in the backup, with the same irreversible ref the audit row carries. */
  readonly restoredAccounts: readonly string[]
  /** The registry the restore can re-apply, and the one the audit rows were written with. */
  readonly supportedRegistryVersion: string
  readonly registryVersion: string
}

export interface RestorePlan {
  /** Rule 3: accounts whose deletion has to be re-applied before the restore is complete. */
  readonly reapply: readonly string[]
  /** Rule 4: the restore is refused, and these are the accounts it would have brought back. */
  readonly refused: readonly string[]
  readonly refusal?: string
}

/**
 * Rule 3 and 4: a restore that can re-apply the registry lists the accounts to re-apply. A restore
 * that cannot re-apply it is refused as a whole and names every account it would have resurrected,
 * because a partial refusal would leave some of them readable and some not.
 */
export function restorePlan(input: RestoreInput): RestorePlan {
  const completedRefs = new Set(input.completed.map((entry) => entry.accountRef))
  const resurrected = input.restoredAccounts.filter((ref) => completedRefs.has(ref))
  if (resurrected.length === 0) return { reapply: [], refused: [] }
  if (input.registryVersion !== input.supportedRegistryVersion) {
    return {
      reapply: [],
      refused: resurrected,
      refusal: `The restore was refused: this build can re-apply registry ${input.supportedRegistryVersion}, and these deletions were recorded with ${input.registryVersion}. Accounts affected: ${resurrected.length}.`,
    }
  }
  return { reapply: resurrected, refused: [] }
}

/** Rule 5: the generation a run records, so a later restore can be checked against it. */
export function currentBackupGeneration(generations: readonly string[], now: string): string {
  if (generations.length === 0) return 'none'
  const usable = generations.filter((generation) => generation <= now).sort()
  return usable[usable.length - 1] ?? 'none'
}

/** Rule 6: the window is the only exception, and this release states there is no legal hold. */
export function noLegalHoldStatement(windowDays: number): string {
  return `No backup is kept beyond those ${windowDays} days for the purpose of keeping deleted data, and this release has no legal-hold exception.`
}
