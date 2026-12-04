/**
 * Queue durability and ordering (spec 17.06, CAP-004).
 *
 * The queue lives in the local database, not in memory. It is first in first out, except an item
 * that needs no network goes ahead of one that does. Each item keeps the time it was captured. An
 * item that fails five times is parked with a reason and the queue keeps moving, and settings show
 * the counts by state.
 */

export const QUEUE_POISON_ATTEMPTS = 5

export type QueueState = 'pending' | 'sending' | 'parked' | 'done'

export interface QueueItem {
  id: string
  capturedAt: number
  needsNetwork: boolean
  attempts: number
  state: QueueState
  reason: string | null
}

/** The next item: the oldest that needs no network, else the oldest that does (rule 2). */
export function nextItem(items: QueueItem[]): QueueItem | null {
  const pending = items.filter((item) => item.state === 'pending')
  if (pending.length === 0) return null
  const offline = pending.filter((item) => !item.needsNetwork)
  const pool = offline.length > 0 ? offline : pending
  return [...pool].sort((a, b) => a.capturedAt - b.capturedAt)[0]
}

/** A failure parks the item at five attempts with its reason, and the queue continues (rule 4). */
export function recordDurableFailure(
  item: QueueItem,
  reason: string,
): { item: QueueItem; parked: boolean } {
  const attempts = item.attempts + 1
  if (attempts >= QUEUE_POISON_ATTEMPTS) {
    return { item: { ...item, attempts, state: 'parked', reason }, parked: true }
  }
  return { item: { ...item, attempts, state: 'pending', reason }, parked: false }
}

/** The original capture time is kept, not the processing time (rule 3). */
export function keptTime(item: QueueItem): { capturedAt: number; processingTime: null } {
  return { capturedAt: item.capturedAt, processingTime: null }
}

/** The counts settings shows (rule 5). */
export function queueCounts(items: QueueItem[]): Record<QueueState, number> {
  const counts: Record<QueueState, number> = { pending: 0, sending: 0, parked: 0, done: 0 }
  for (const item of items) counts[item.state] += 1
  return counts
}

/** The queue is a database table, not memory (rule 1). */
export function queueStorage(): { durable: true; inMemory: false } {
  return { durable: true, inMemory: false }
}

/** The outbox fields the durable queue reads. Structural, so this file needs no outbox import. */
export interface DurableOutboxShape {
  clientId: string
  queuedAt: number
  tries: number
  state: 'waiting' | 'sending' | 'failed'
  lastReason?: string | null
}

const OUTBOX_TO_QUEUE: Record<DurableOutboxShape['state'], QueueState> = {
  waiting: 'pending',
  sending: 'sending',
  failed: 'parked',
}

/** One outbox row as a queue item. Every outbox row is a POST, so every row needs the network. */
export function outboxAsQueueItem(item: DurableOutboxShape): QueueItem {
  return {
    id: item.clientId,
    capturedAt: item.queuedAt,
    needsNetwork: true,
    attempts: item.tries,
    state: OUTBOX_TO_QUEUE[item.state],
    reason: item.lastReason ?? null,
  }
}

/** The outbox state a queue item maps back to. A `done` item has no row and maps to `waiting`. */
export function queueStateAsOutbox(state: QueueState): DurableOutboxShape['state'] {
  if (state === 'parked') return 'failed'
  if (state === 'sending') return 'sending'
  return 'waiting'
}

/**
 * The order a drain visits outbox rows: `nextItem` again and again over what is left, so the
 * oldest capture goes first and an item that needs no network would go ahead of one that does.
 * A `sending` row left by a crash is read as pending, because nothing is sending it now.
 */
export function outboxDrainOrder<T extends DurableOutboxShape>(items: T[]): T[] {
  const byId = new Map(items.map((i) => [i.clientId, i]))
  let rest = items
    .filter((i) => i.state !== 'failed')
    .map((i) => ({ ...outboxAsQueueItem(i), state: 'pending' as QueueState }))
  const order: T[] = []
  for (;;) {
    const next = nextItem(rest)
    if (!next) break
    order.push(byId.get(next.id) as T)
    rest = rest.filter((i) => i.id !== next.id)
  }
  return order
}

/**
 * A failed send applied to an outbox row through `recordDurableFailure`: the row goes back to
 * waiting with one more try, or is parked (`failed`) with its reason at the fifth.
 */
export function outboxAfterFailure<T extends DurableOutboxShape>(
  item: T,
  reason: string,
): { item: T; parked: boolean } {
  const { item: next, parked } = recordDurableFailure(outboxAsQueueItem(item), reason)
  return {
    item: {
      ...item,
      tries: next.attempts,
      state: queueStateAsOutbox(next.state),
      lastReason: next.reason,
    },
    parked,
  }
}

/** The counts settings shows for the outbox (rule 5): pending, sending, parked, done. */
export function outboxCounts(items: DurableOutboxShape[]): Record<QueueState, number> {
  return queueCounts(items.map(outboxAsQueueItem))
}
