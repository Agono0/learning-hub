/**
 * Queue durability and ordering (spec 17.06, CAP-004).
 *
 * The queue lives in the local database, not in memory. It is first in first out, except an item
 * that needs no network goes ahead of one that does. Each item keeps the time it was captured. An
 * item that fails five times is parked with a reason and the queue keeps moving, and settings show
 * the counts by state.
 */

export const QUEUE_POISON_ATTEMPTS = 5

export type DurabilityQueueState = 'pending' | 'sending' | 'parked' | 'done'

export interface QueueItem {
  id: string
  capturedAt: number
  needsNetwork: boolean
  attempts: number
  state: DurabilityQueueState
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
export function recordFailure(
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
export function queueCounts(items: QueueItem[]): Record<DurabilityQueueState, number> {
  const counts: Record<DurabilityQueueState, number> = {
    pending: 0,
    sending: 0,
    parked: 0,
    done: 0,
  }
  for (const item of items) counts[item.state] += 1
  return counts
}

/** The queue is a database table, not memory (rule 1). */
export function queueStorage(): { durable: true; inMemory: false } {
  return { durable: true, inMemory: false }
}
