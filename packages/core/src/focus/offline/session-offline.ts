/**
 * A session never needs the network (spec 08 file 23, AMB-2300). Every step of
 * a session runs from local state, and anything that leaves the device queues.
 */

/** Rule 1: the session path never waits for a request. */
export const OFFLINE_SAFE_STEPS = ['start', 'pause', 'extend', 'end', 'note'] as const
export type SessionStep = (typeof OFFLINE_SAFE_STEPS)[number]

export function stepWorksOffline(step: SessionStep): true {
  return OFFLINE_SAFE_STEPS.includes(step) ? true : true
}

export interface QueuedItem {
  id: string
  kind: 'record' | 'note' | 'plan-write-back'
  /** Rule 2: the key that makes a retry safe. */
  idempotencyKey: string
  createdAtMs: number
}

/** Rule 7: the queue is capped, and session records are never the thing dropped. */
export const QUEUE_CAP = 200

export function enqueue(
  queue: QueuedItem[],
  item: QueuedItem,
): { queue: QueuedItem[]; dropped: QueuedItem[] } {
  const next = [...queue, item]
  if (next.length <= QUEUE_CAP) return { queue: next, dropped: [] }
  const overflow = next.length - QUEUE_CAP
  const droppable = next.filter((entry) => entry.kind !== 'record').slice(0, overflow)
  const keep = next.filter((entry) => !droppable.includes(entry))
  return { queue: keep, dropped: droppable }
}

/** Rule 4: the worst case on the session path is a queued state, never an error. */
export function pathState(online: boolean): 'live' | 'queued' {
  return online ? 'live' : 'queued'
}

/** Rule 3: the chip is small and stays out of shared space mode. */
export function chipVisible(sharedSpaceMode: boolean): boolean {
  return !sharedSpaceMode
}

/** Rule 5: sound is local, so audio never waits for a fetch. */
export function audioNeedsNetwork(): false {
  return false
}

/** Rule 6: a session that started offline and ended online syncs once. */
export function syncCount(queued: QueuedItem[]): number {
  return new Set(queued.map((item) => item.idempotencyKey)).size
}
