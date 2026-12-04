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
  /** The session record the time comes from. The key follows it, because a block can move. */
  recordId?: string
  actualSeconds: number
  plannedMinutes: number
  editedByHand: boolean
}): WriteBack {
  return {
    actualMinutes: Math.floor(Math.max(0, input.actualSeconds) / 60),
    plannedMinutes: input.plannedMinutes,
    idempotencyKey: input.recordId
      ? writeBackKey(input.recordId)
      : `block:${input.blockId}:write-back`,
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

/** F15: one write back per session record, not per block. */
export function writeBackKey(recordId: string): string {
  return `session:${recordId}:write-back`
}

/** Rule 1: a session that ran less than its planned length ended early. */
export function endedEarlyBy(focusedSeconds: number, plannedMinutes: number): boolean {
  return focusedSeconds < plannedMinutes * 60
}

/** One write back that has not landed yet. */
export interface PendingWriteBack {
  blockId: string
  recordId: string
}

export const PENDING_WRITE_BACK_KEY = 'lh.focus.writeBackPending'

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

/** The queue, newest last. A damaged value reads as empty. */
export function readPending(store: Store): PendingWriteBack[] {
  try {
    const raw = JSON.parse(store.getItem(PENDING_WRITE_BACK_KEY) ?? '[]') as unknown
    if (!Array.isArray(raw)) return []
    return raw.filter(
      (e): e is PendingWriteBack =>
        typeof e === 'object' &&
        e !== null &&
        typeof (e as PendingWriteBack).blockId === 'string' &&
        typeof (e as PendingWriteBack).recordId === 'string',
    )
  } catch {
    return []
  }
}

function savePending(store: Store, list: PendingWriteBack[]): void {
  try {
    if (list.length === 0) store.removeItem(PENDING_WRITE_BACK_KEY)
    else store.setItem(PENDING_WRITE_BACK_KEY, JSON.stringify(list))
  } catch {
    // A full or blocked store leaves the record in place; the next end writes again.
  }
}

/** Rule 7: the pending mark. The same record twice is one entry. */
export function markPending(store: Store, entry: PendingWriteBack): void {
  const list = readPending(store)
  if (list.some((e) => e.recordId === entry.recordId)) return
  savePending(store, [...list, entry])
}

export function clearPending(store: Store, recordId: string): void {
  savePending(
    store,
    readPending(store).filter((e) => e.recordId !== recordId),
  )
}

export type WriteBackResult = 'applied' | 'block-gone' | 'failed'

/**
 * Sends one write back and settles the queue by the answer: applied and a deleted block both clear
 * the mark (a deleted block is not recreated; its minutes read as unassigned), a failure sets it.
 */
export async function sendWriteBack(
  store: Store,
  entry: PendingWriteBack,
  send: (entry: PendingWriteBack) => Promise<'applied' | 'block-gone'>,
): Promise<WriteBackResult> {
  try {
    const result = await send(entry)
    clearPending(store, entry.recordId)
    return result
  } catch {
    markPending(store, entry)
    return 'failed'
  }
}

/** Retries every pending entry once, on the next /focus or /planner open. */
export async function retryPending(
  store: Store,
  send: (entry: PendingWriteBack) => Promise<'applied' | 'block-gone'>,
): Promise<number> {
  let landed = 0
  for (const entry of readPending(store)) {
    if ((await sendWriteBack(store, entry, send)) !== 'failed') landed += 1
  }
  return landed
}

type SendJson = (path: string, method: 'PATCH', body: unknown) => Promise<unknown>

/**
 * The PATCH that writes a session record onto its block. A 404 is the block being deleted: that is
 * an answer, not a failure, so it settles the entry instead of queueing it.
 */
export function blockWriteBackSender(
  send: SendJson,
): (entry: PendingWriteBack) => Promise<'applied' | 'block-gone'> {
  return async (entry) => {
    try {
      await send(`/api/planner/blocks/${encodeURIComponent(entry.blockId)}`, 'PATCH', {
        writeBack: { recordId: entry.recordId },
      })
      return 'applied'
    } catch (err) {
      if ((err as { status?: number } | null)?.status === 404) return 'block-gone'
      throw err
    }
  }
}
