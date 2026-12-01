/**
 * CRL-007: a retried item does not jump the queue, a user initiated retry moves to the front, five
 * failures park the item, and the queue drains at most twenty items a minute (spec 17.08).
 */
import type { QueueItem } from './queue-durability'

export const PARK_AFTER_FAILURES = 5
export const DRAIN_PER_MINUTE = 20

/**
 * An ordering entry is a queue item plus the fields only ordering needs. The base shape lives in
 * queue-durability, which owns capturedAt, needsNetwork and state, because those are what the ordering
 * rules read; ordering adds position and the park bookkeeping (spec 17.06, CAP-004).
 */
export interface QueueEntry extends QueueItem {
  position: number
  parked: boolean
  code: string | null
}

/** Parked items sit at the end, everything else keeps its position (rule 4). */
export function orderedQueue(entries: readonly QueueEntry[]): QueueEntry[] {
  return [...entries].sort((a, b) => {
    if (a.parked !== b.parked) return a.parked ? 1 : -1
    return a.position - b.position
  })
}

/** Rule 1: an automatic retry keeps the original position. */
export function automaticRetry(entries: readonly QueueEntry[], id: string): QueueEntry[] {
  return entries.map((entry) =>
    entry.id === id ? { ...entry, attempts: entry.attempts + 1 } : entry,
  )
}

/** Rule 2: a manual retry moves the item to the front, with a note saying who moved it. */
export function manualRetryToFront(
  entries: readonly QueueEntry[],
  id: string,
): { entries: QueueEntry[]; moved: boolean; template: string } {
  const target = entries.find((entry) => entry.id === id)
  if (target === undefined) return { entries: [...entries], moved: false, template: '' }
  const rest = entries.filter((entry) => entry.id !== id)
  const front = Math.min(...entries.map((entry) => entry.position), target.position)
  const moved = { ...target, position: front - 1, parked: false }
  return {
    entries: [moved, ...rest],
    moved: true,
    template: 'capture.reliability.retryManual',
  }
}

/** Rule 3: the fifth failure parks the item with the last error code. */
export function recordOrderFailure(entry: QueueEntry, code: string | null): QueueEntry {
  const attempts = entry.attempts + 1
  return {
    ...entry,
    attempts,
    code: code ?? entry.code,
    parked: attempts >= PARK_AFTER_FAILURES,
  }
}

/** Rule 5: at most twenty items leave the queue in any minute. */
export function drainBudget(drainedThisMinute: number): { allowed: number; waitMs: number } {
  const allowed = Math.max(0, DRAIN_PER_MINUTE - drainedThisMinute)
  return { allowed, waitMs: allowed > 0 ? 0 : 60_000 }
}
