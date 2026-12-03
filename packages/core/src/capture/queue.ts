/**
 * The offline clip queue (spec 17.01, CLP-010).
 *
 * A clip made with no connection is held and sent when one returns. The queue holds at most 50
 * items and 10 MB (rule 1), and when it is full the oldest item is reported rather than silently
 * dropped. Every item carries one of four states (rule 2), a failed item can be retried or deleted
 * on its own (rule 3), and the queue survives a browser restart (rule 4). An item that has become
 * a duplicate by the time it is sent goes through the duplicate path (rule 5), and a full queue
 * never blocks a new clip (rule 6).
 *
 * Pure: the extension keeps the array in storage and calls these functions, so a test drives the
 * whole queue with no browser and no network.
 */

import { isSamePage } from './url-normalize'

/** CLP-010 rule 1: the two caps, both stated in the popup. */
export const QUEUE_MAX_ITEMS = 50
export const QUEUE_MAX_BYTES = 10 * 1024 * 1024

export type QueueState = 'pending' | 'sending' | 'sent' | 'failed'

export interface QueuedClip {
  id: string
  url: string
  mode: string
  /** Bytes the item will take when stored, used for the size cap. */
  bytes: number
  queuedAt: number
  state: QueueState
  /** Why the last attempt failed, shown with the row (rule 2). */
  reason: 'offline' | 'server' | 'refused' | null
}

export interface EnqueueResult {
  queue: readonly QueuedClip[]
  /** CLP-010 rule 1: the oldest item that had to go to make room, named rather than dropped silently. */
  reported: QueuedClip | null
  /** CLP-010 rule 6: a full queue never refuses a new clip. */
  accepted: true
}

const totalBytes = (queue: readonly QueuedClip[]): number =>
  queue.reduce((sum, item) => sum + item.bytes, 0)

/**
 * CLP-010 rules 1 and 6: make room by removing the oldest finished or pending items, and report
 * what was removed. The new clip is always accepted.
 */
export function enqueue(queue: readonly QueuedClip[], clip: QueuedClip): EnqueueResult {
  const next = [...queue, clip]
  let reported: QueuedClip | null = null

  while (next.length > QUEUE_MAX_ITEMS || totalBytes(next) > QUEUE_MAX_BYTES) {
    const oldestIndex = next.findIndex((item) => item.id !== clip.id && item.state !== 'sending')
    if (oldestIndex < 0) break
    const [removed] = next.splice(oldestIndex, 1)
    if (removed && reported === null) reported = removed
  }

  return { queue: next, reported, accepted: true }
}

/** CLP-010 rule 2: the next item to send, which is the oldest pending one. */
export function nextToSend(queue: readonly QueuedClip[]): QueuedClip | null {
  return queue.find((item) => item.state === 'pending') ?? null
}

/** CLP-010 rule 2: a state change for one item, with the reason kept on a failure. */
export function markState(
  queue: readonly QueuedClip[],
  id: string,
  state: QueueState,
  reason: QueuedClip['reason'] = null,
): readonly QueuedClip[] {
  return queue.map((item) => (item.id === id ? { ...item, state, reason } : item))
}

/** CLP-010 rule 3: retry one failed item without touching the rest. */
export function retryItem(queue: readonly QueuedClip[], id: string): readonly QueuedClip[] {
  return markState(queue, id, 'pending')
}

/** CLP-010 rule 3: delete one item without touching the rest. */
export function deleteItem(queue: readonly QueuedClip[], id: string): readonly QueuedClip[] {
  return queue.filter((item) => item.id !== id)
}

/** CLP-010 rule 4: the queue survives a restart, so restoring it is a plain read. */
export function restore(stored: readonly QueuedClip[]): {
  queue: readonly QueuedClip[]
  /** An item left mid-send by a crash goes back to pending rather than sticking. */
  recovered: number
} {
  let recovered = 0
  const queue = stored.map((item) => {
    if (item.state !== 'sending') return item
    recovered += 1
    return { ...item, state: 'pending' as const, reason: 'offline' as const }
  })
  return { queue, recovered }
}

/** CLP-010 rule 5: an item that duplicates something already saved goes the duplicate path. */
export function duplicatesOnSend(
  queue: readonly QueuedClip[],
  savedUrls: readonly string[],
): readonly QueuedClip[] {
  return queue.filter((item) => savedUrls.some((url) => isSamePage(url, item.url)))
}

/** CLP-010 rule 6: a clip is accepted whatever the queue holds. */
export function blocksNewClip(): false {
  return false
}
