/**
 * Offline merge notice (COL-007).
 *
 * Computes the one notice that tells a person their offline edits were combined with edits from
 * another device or person. Pure: the host supplies the two op lists, the conflicts it could not
 * merge and the blocks the local user actually edited. The notice never blocks editing; it is a
 * banner with counts and two actions.
 */

export interface MergeOp {
  blockId: string
  authorId: string
  kind: 'insert' | 'delete' | 'update'
}

export interface MergeConflict {
  blockId: string
  localValue: string
  remoteValue: string
}

export interface MergeSummaryInput {
  /** Local operations the server had not acknowledged when the connection returned. */
  localOps: readonly MergeOp[]
  /** Operations the server reported from other clients while the local user was offline. */
  remoteOps: readonly MergeOp[]
  /** Conflicts the merge could not resolve automatically. */
  conflicts: readonly MergeConflict[]
  /** Blocks the local user edited before going offline. Used for rule 7 suppression. */
  localUserTouchedBlocks: ReadonlySet<string>
  /** The page version a previous dismissal referred to. */
  dismissedVersion?: string
  /** The page version this merge produced. */
  currentVersion: string
  /** The page is in focus mode; the notice queues until focus mode ends (rule 8). */
  focusMode?: boolean
}

export interface MergeSummary {
  /** Whether the banner should be on screen now. */
  show: boolean
  /** `info` for a clean merge, `warning` when conflicts remain. */
  variant: 'info' | 'warning'
  /** Local plus remote operations combined. */
  mergedOps: number
  /** Distinct blocks either side touched. */
  touchedBlocks: number
  /** Conflicts that could not be merged automatically. */
  conflicts: number
  /** Distinct block ids with a conflict, for the warning copy. */
  conflictingBlocks: string[]
  /** The merge only touched blocks the local user never edited, so the banner stays hidden. */
  suppressed: boolean
  /** The banner is waiting for focus mode to end. */
  queued: boolean
  /** The page version this summary describes. */
  version: string
}

function uniqueBlocks(ops: readonly MergeOp[], conflicts: readonly MergeConflict[]): Set<string> {
  const blocks = new Set<string>()
  for (const op of ops) blocks.add(op.blockId)
  for (const conflict of conflicts) blocks.add(conflict.blockId)
  return blocks
}

/**
 * Build the notice. A merge with no local ops, or no remote ops, is not a merge the person needs to
 * hear about. A merge that only touched blocks the local user never edited is suppressed but still
 * counted for the activity log (rule 7).
 */
export function summarizeMerge(input: MergeSummaryInput): MergeSummary {
  const mergedOps = input.localOps.length + input.remoteOps.length
  const blocks = uniqueBlocks(input.localOps, input.conflicts)
  const remoteBlocks = uniqueBlocks(input.remoteOps, input.conflicts)
  for (const blockId of remoteBlocks) blocks.add(blockId)

  const conflictingBlocks = [...new Set(input.conflicts.map((c) => c.blockId))]
  const variant: 'info' | 'warning' = conflictingBlocks.length > 0 ? 'warning' : 'info'
  const hasBothSides = input.localOps.length > 0 && input.remoteOps.length > 0

  let suppressed = false
  if (hasBothSides && blocks.size > 0) {
    suppressed = ![...blocks].some((blockId) => input.localUserTouchedBlocks.has(blockId))
  }

  const queued = input.focusMode === true
  const dismissed = input.dismissedVersion === input.currentVersion
  const show = hasBothSides && !suppressed && !queued && !dismissed

  return {
    show,
    variant,
    mergedOps,
    touchedBlocks: blocks.size,
    conflicts: input.conflicts.length,
    conflictingBlocks,
    suppressed,
    queued,
    version: input.currentVersion,
  }
}

/**
 * A dismissal records the page version it referred to, so the same merge never raises the notice
 * again after a reload (rule 5). Returns the value the host should store.
 */
export function dismissMergeNotice(summary: MergeSummary): string | undefined {
  return summary.show || summary.queued ? summary.version : undefined
}
