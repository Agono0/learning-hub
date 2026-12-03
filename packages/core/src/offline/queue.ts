/**
 * The offline write queue (ODN-004).
 *
 * A write made while the connection is not online is kept, ordered and shown, never dropped and never
 * applied twice. This module is the queue itself: pure functions over an immutable array, so a caller
 * can hold it in memory, persist it, or replay it in a test without a clock, a network or a database.
 *
 * The rules it keeps: order is the order the reader acted; a second edit to the same field of the same
 * item collapses into the last one instead of stacking, and keeps the first write's own id so a retry
 * after reconnect cannot create a second record; a write the server refuses is kept with its reason
 * rather than thrown away; and a write older than thirty days is reported once and still kept.
 *
 * What it does not do: it never sends anything, never decides that a connection is back (that is
 * `@learning-hub/core/platform-network/network`), and never chooses an idempotency key (that is
 * `idempotencyKey` in the same module, over the caller's own random bytes).
 */

/** A write waiting for the connection, or one the server refused. */
export interface QueuedWrite {
  /** Stable id for this queued write; a collapse keeps the first one. */
  id: string
  /** What kind of change it is, such as `page.rename` or `card.grade`. */
  kind: string
  /** The item it changes, so two writes to one item can be found together. */
  itemId: string
  /** The field it changes, when the change is to one field. Collapsing needs this. */
  field?: string
  /** The change itself, already serialized by the caller. */
  payload: unknown
  /** When the reader made it, in milliseconds. */
  createdAtMs: number
  /** How many times a flush has tried it. */
  attempts: number
  state: 'pending' | 'failed'
  /** Why the server refused it, kept beside it rather than replacing it. */
  reason?: string
  /** Sent with the write so a retry cannot duplicate it. */
  idempotencyKey: string
}

/** A write as the caller hands it over, before the queue gives it a place. */
export type NewWrite = Omit<QueuedWrite, 'attempts' | 'state' | 'reason'>

/** How long a queued write may sit before the reader is told about it once (rule 7). */
export const STALE_WRITE_DAYS = 30

const MS_PER_DAY = 86_400_000

/**
 * Adds a write to the end of the queue (rule 1), or collapses it into an earlier one.
 *
 * A pending write to the same item and the same field is replaced in place: the earlier position is
 * kept, so order still follows the reader's actions, and the earlier id and idempotency key are kept,
 * so the server sees one write rather than two (rules 1, 3 and 4). A write with no field never
 * collapses, because two different changes to one item are not the same change.
 */
export function enqueueWrite(queue: readonly QueuedWrite[], write: NewWrite): QueuedWrite[] {
  if (write.field) {
    const index = queue.findIndex(
      (queued) =>
        queued.state === 'pending' &&
        queued.itemId === write.itemId &&
        queued.field === write.field,
    )
    if (index >= 0) {
      const existing = queue[index]!
      const collapsed: QueuedWrite = {
        ...existing,
        kind: write.kind,
        payload: write.payload,
        createdAtMs: write.createdAtMs,
      }
      return queue.map((queued, i) => (i === index ? collapsed : queued))
    }
  }
  return [...queue, { ...write, attempts: 0, state: 'pending' }]
}

/** The writes a flush should try, oldest first. A failed write waits for the reader, not the flush. */
export function pendingWrites(queue: readonly QueuedWrite[]): QueuedWrite[] {
  return queue.filter((write) => write.state === 'pending')
}

/** Records one attempt at a write, so a later decision can back off. */
export function recordAttempt(queue: readonly QueuedWrite[], id: string): QueuedWrite[] {
  return queue.map((write) =>
    write.id === id ? { ...write, attempts: write.attempts + 1 } : write,
  )
}

/**
 * Marks a write the server refused as failed and keeps it with the reason (rule 5). A refused write
 * is never deleted here: only the reader discards one.
 */
export function markWriteFailed(
  queue: readonly QueuedWrite[],
  id: string,
  reason: string,
): QueuedWrite[] {
  return queue.map((write) =>
    write.id === id ? { ...write, state: 'failed' as const, reason } : write,
  )
}

/** Puts a failed write back in the pending queue, keeping its id and key so it cannot duplicate. */
export function retryWrite(queue: readonly QueuedWrite[], id: string): QueuedWrite[] {
  return queue.map((write) =>
    write.id === id ? { ...write, state: 'pending' as const, reason: undefined } : write,
  )
}

/** Drops a write because the reader said so. The only way a write leaves the queue. */
export function discardWrite(queue: readonly QueuedWrite[], id: string): QueuedWrite[] {
  return queue.filter((write) => write.id !== id)
}

/** Removes the writes a flush sent, by their ids. */
export function removeWrites(queue: readonly QueuedWrite[], ids: readonly string[]): QueuedWrite[] {
  const sent = new Set(ids)
  return queue.filter((write) => !sent.has(write.id))
}

/** How many writes are in each state, for the settings section that shows counts (rule 2). */
export function writeCounts(queue: readonly QueuedWrite[]): { pending: number; failed: number } {
  let pending = 0
  let failed = 0
  for (const write of queue) {
    if (write.state === 'pending') pending += 1
    else failed += 1
  }
  return { pending, failed }
}

/**
 * The writes that have waited longer than thirty days (rule 7). The caller reports them once and
 * keeps them: a month-old write is still the reader's work.
 */
export function staleWrites(
  queue: readonly QueuedWrite[],
  nowMs: number,
  days: number = STALE_WRITE_DAYS,
): QueuedWrite[] {
  const limit = days * MS_PER_DAY
  return queue.filter((write) => nowMs - write.createdAtMs > limit)
}

/** True when the same write is already queued, which a caller uses to avoid adding a duplicate. */
export function hasWrite(queue: readonly QueuedWrite[], idempotencyKey: string): boolean {
  return queue.some((write) => write.idempotencyKey === idempotencyKey)
}
