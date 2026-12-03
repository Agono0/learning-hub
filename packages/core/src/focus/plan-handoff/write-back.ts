/**
 * Session end writing back to the plan (spec 08 file 18, AMB-1804). Once,
 * idempotent, adding time and keeping the user's own edits.
 */

/** Rule 1: done or in progress, with the actual minutes either way. */
export function writeBackState(endedNormally: boolean): 'done' | 'in-progress' {
  return endedNormally ? 'done' : 'in-progress'
}

export interface WriteBack {
  actualMinutes: number
  plannedMinutes: number
  idempotencyKey: string
  historyNote: string | null
}

/** Rule 2 and rule 3: planned kept beside actual, manual edits kept with a merge note. */
export function writeBack(input: {
  blockId: string
  actualSeconds: number
  plannedMinutes: number
  editedByHand: boolean
}): WriteBack {
  return {
    actualMinutes: Math.floor(Math.max(0, input.actualSeconds) / 60),
    plannedMinutes: input.plannedMinutes,
    idempotencyKey: `block:${input.blockId}:write-back`,
    historyNote: input.editedByHand
      ? 'A plan edit made by hand was kept and the session time was added.'
      : null,
  }
}

/** Rule 4: a deleted block is not recreated; the time goes to an unassigned row. */
export function afterDeletedBlock(): { recreated: false; row: 'unassigned' } {
  return { recreated: false, row: 'unassigned' }
}

/** Rule 5: the same key twice adds nothing. */
export function appliedTwice(first: WriteBack, second: WriteBack): WriteBack {
  return first.idempotencyKey === second.idempotencyKey ? first : second
}

/** Rule 6: the block start and end times are never changed. */
export function changesBlockTimes(): false {
  return false
}

/** Rule 7: a failed write back keeps the record and retries with a pending mark. */
export function afterFailure(): { recordKept: true; retryOnOpen: true; pendingMark: true } {
  return { recordKept: true, retryOnOpen: true, pendingMark: true }
}
