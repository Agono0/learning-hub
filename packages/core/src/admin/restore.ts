/**
 * Restoring a workspace to a snapshot (WRS-002 and WRS-003, spec 15.22).
 *
 * A restore is the most destructive ordinary action in the product, so it shows its
 * blast radius in numbers, asks for the workspace name typed out, runs in one
 * transaction, and leaves a permanent record.
 *
 * The rules this module holds:
 *
 * - Before any restore the screen states the snapshot's timestamp and the counts of
 *   what will change: created, edited and deleted since (WRS-002 rule 1).
 * - The restore requires the workspace name typed out, and a wrong name restores
 *   nothing (rule 2).
 * - It runs in one transaction, so a failed restore leaves the workspace exactly as
 *   it was and says so (rule 3), with the workspace read-only behind a stated
 *   banner while it runs (rule 4).
 * - After it, a permanent audit row records who, to which snapshot, and the before
 *   and after counts, and members see a one-line banner (rule 5).
 * - Newer snapshots survive a restore (rule 6), and nothing outside the content
 *   tables is touched (WRS-003).
 */

export const RESTORE_READ_ONLY_BANNER =
  'The workspace is read-only while a restore runs. Writes resume when it finishes.'

export const RESTORE_OUT_OF_SCOPE =
  'A restore never touches billing, members, settings or exports. It replaces content tables only.'

export interface BlastRadius {
  snapshotAt: string
  createdSince: number
  editedSince: number
  deletedSince: number
  summary: string[]
}

/** WRS-002 rule 1: the cost of the rollback, in numbers, before anything happens. */
export function blastRadius(input: {
  snapshotAt: string
  createdSince: number
  editedSince: number
  deletedSince: number
}): BlastRadius {
  return {
    snapshotAt: input.snapshotAt,
    createdSince: input.createdSince,
    editedSince: input.editedSince,
    deletedSince: input.deletedSince,
    summary: [
      `Restoring the snapshot from ${input.snapshotAt} will undo:`,
      `${input.createdSince} items created since then will be removed.`,
      `${input.editedSince} items edited since then will go back to their earlier state.`,
      `${input.deletedSince} items deleted since then will come back.`,
      RESTORE_OUT_OF_SCOPE,
    ],
  }
}

export type RestoreResult =
  | {
      ok: true
      restoredTo: string
      audit: {
        action: 'workspace.restored'
        actorId: string
        snapshotAt: string
        before: number
        after: number
      }
      memberBanner: string
      readOnlyDuringRun: true
    }
  | { ok: false; reason: string; workspaceUnchanged: boolean }

/** WRS-002 rules 2 to 6: typed confirmation, one transaction, permanent record. */
export function restoreWorkspace(input: {
  actorId: string
  workspaceName: string
  typedName: string
  snapshotAt: string
  beforeCount: number
  transactionSucceeded: boolean
  afterCount: number
}): RestoreResult {
  if (input.typedName !== input.workspaceName) {
    return {
      ok: false,
      reason: 'the workspace name was not typed exactly, so nothing was restored',
      workspaceUnchanged: true,
    }
  }
  if (!input.transactionSucceeded) {
    return {
      ok: false,
      reason: 'the restore did not complete, and the workspace is exactly as it was',
      workspaceUnchanged: true,
    }
  }
  return {
    ok: true,
    restoredTo: input.snapshotAt,
    readOnlyDuringRun: true,
    audit: {
      action: 'workspace.restored',
      actorId: input.actorId,
      snapshotAt: input.snapshotAt,
      before: input.beforeCount,
      after: input.afterCount,
    },
    memberBanner: `${input.actorId} restored this workspace to the snapshot from ${input.snapshotAt}.`,
  }
}

/** WRS-002 rule 6: rolling back and forward again stays possible while newer snapshots exist. */
export function snapshotsAfterRestore(
  snapshots: readonly { id: string; takenAt: string }[],
  restoredTo: string,
): { kept: number; note: string } {
  const newer = snapshots.filter((s) => s.takenAt > restoredTo)
  return {
    kept: snapshots.length,
    note:
      newer.length > 0
        ? `${newer.length} newer snapshots are still kept, so you can roll forward again.`
        : 'No newer snapshots exist, so this restore cannot be rolled forward.',
  }
}
