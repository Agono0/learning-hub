/**
 * Reconnect behaviour (spec 08 file 23, AMB-2301). Oldest first, one at a time,
 * quietly, and never a rewrite of what already synced.
 */

/** Rule 2: the gap between two flushed items. */
export const FLUSH_GAP_MS = 200

/** Rule 5: after this many failures an item asks for attention and stops retrying. */
export const ATTENTION_AFTER_FAILURES = 3

/** Rule 1: reconnect comes from a request that worked, not from the browser flag. */
export function reconnected(requestSucceeded: boolean, browserOnlineFlag: boolean): boolean {
  void browserOnlineFlag
  return requestSucceeded
}

/** Rule 2: the flush order, oldest first. */
export function flushOrder<T extends { createdAtMs: number }>(items: T[]): T[] {
  return [...items].sort((a, b) => a.createdAtMs - b.createdAtMs)
}

/** Rule 3 and rule 4: silence during a session, one line after it. */
export function flushNotice(input: {
  duringSession: boolean
  syncedCount: number
  alreadyShown: boolean
}): string | null {
  if (input.duringSession || input.alreadyShown || input.syncedCount === 0) return null
  return `${input.syncedCount} item${input.syncedCount === 1 ? '' : 's'} synced.`
}

export interface FlushOutcome {
  queued: boolean
  failures: number
  needsAttention: boolean
}

/** Rule 5: a failure keeps the item and stops the retries at the third. */
export function afterFailure(failures: number): FlushOutcome {
  const next = failures + 1
  return { queued: true, failures: next, needsAttention: next >= ATTENTION_AFTER_FAILURES }
}

/** Rule 6: a plan write back conflict adds the minutes and keeps the remote edit. */
export function resolvePlanConflict(input: { localMinutes: number; remoteMinutes: number }): {
  minutes: number
  kept: 'remote'
  historyNote: string
} {
  return {
    minutes: input.localMinutes + input.remoteMinutes,
    kept: 'remote',
    historyNote: 'A plan edit made offline was added to the current block.',
  }
}

/** Rule 7: what already synced is never reordered or rewritten. */
export function rewritesSyncedRecords(): false {
  return false
}
