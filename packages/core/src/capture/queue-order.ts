/**
 * CRL-007: a retried item does not jump the queue, a user initiated retry moves to the front, five
 * failures park the item, and the queue drains at most twenty items a minute (spec 17.08).
 */
export const PARK_AFTER_FAILURES = 5
export const DRAIN_PER_MINUTE = 20

export interface QueueEntry {
  id: string
  position: number
  attempts: number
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
export function recordFailure(entry: QueueEntry, code: string | null): QueueEntry {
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

/**
 * The server queue (migration 629, board #2065 CAP-8) drains with the same functions as the extension.
 * Position is the time the item was queued, in milliseconds, so an automatic retry (which leaves
 * `queued_at` alone) keeps its place and a manual retry (which takes `manualRetryToFront`'s position)
 * lands before every waiting item.
 */
export interface ServerQueueRow {
  id: string
  state: string
  attempts: number
  parkedReason: string | null
  queuedAt: string
  nextAttemptAt: string
}

export function serverEntry(row: ServerQueueRow): QueueEntry {
  return {
    id: row.id,
    position: Date.parse(row.queuedAt),
    attempts: row.attempts,
    parked: row.state === 'parked',
    code: row.parkedReason,
  }
}

/** A retry back-off: 30 seconds per failure so a failing item does not hold the line. */
export function retryDelayMs(attempts: number): number {
  return 30_000 * Math.max(1, attempts)
}

/**
 * Which waiting items leave the queue now: only `queued` items whose `nextAttemptAt` has come, in
 * `orderedQueue` order, at most what `drainBudget` allows given `drainedInLastMinute`.
 */
export function drainPlan(
  rows: readonly ServerQueueRow[],
  nowMs: number,
  drainedInLastMinute: number,
): { ids: string[]; waitMs: number } {
  const { allowed, waitMs } = drainBudget(drainedInLastMinute)
  const ready = rows.filter((r) => r.state === 'queued' && Date.parse(r.nextAttemptAt) <= nowMs)
  const ids = orderedQueue(ready.map(serverEntry))
    .slice(0, allowed)
    .map((e) => e.id)
  return { ids, waitMs }
}
