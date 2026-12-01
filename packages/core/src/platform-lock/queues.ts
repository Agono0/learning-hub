/**
 * @file queues.ts
 * @description Queues that hold deep links and shares while the app is locked (spec 25, PLAT-748,
 * PLAT-749).
 *
 * Pure, no I/O. The platform layer stores the queue; these rules decide expiry and overflow.
 * Nothing queued here ever renders behind the lock screen (PLAT-748 rule 4), and queued shares
 * never surface content in previews or notifications (PLAT-749 rule 2).
 */

/** Queued links expire after this long (PLAT-748 rule 2, proposal). */
export const LOCKED_LINK_TTL_MS = 300_000
/** Locked share queue capacity; overflow rejects the oldest (PLAT-749 rule 3, proposal). */
export const LOCKED_SHARE_CAPACITY = 20

export interface LockedLink {
  /** Already validated by the intake link gate before queueing. */
  linkId: string
  queuedAt: number
}

export interface LockedShare {
  shareId: string
  queuedAt: number
}

/**
 * Partition queued links into still-valid and expired at `now` (PLAT-748 rule 2). Links execute
 * only after unlock, oldest first.
 */
export function drainLockedLinks(
  queue: readonly LockedLink[],
  now: number,
): { pending: LockedLink[]; expired: LockedLink[] } {
  const pending: LockedLink[] = []
  const expired: LockedLink[] = []
  for (const link of queue) {
    if (Number.isFinite(link.queuedAt) && now - link.queuedAt < LOCKED_LINK_TTL_MS) {
      pending.push(link)
    } else {
      expired.push(link)
    }
  }
  return { pending, expired }
}

export interface ShareEnqueueResult {
  queue: LockedShare[]
  /** The rejected oldest share on overflow; its temp data is cleaned per PLAT-546 (PLAT-749 rule 3). */
  evicted: LockedShare | null
  /** Whether a notice about the eviction is due on next unlock (PLAT-749 rule 3). */
  evictionNoticeDue: boolean
}

/** Add a share to the locked queue, rejecting the oldest past the capacity (PLAT-749 rule 3). */
export function enqueueLockedShare(
  queue: readonly LockedShare[],
  share: LockedShare,
): ShareEnqueueResult {
  const next = [...queue, share]
  if (next.length <= LOCKED_SHARE_CAPACITY) {
    return { queue: next, evicted: null, evictionNoticeDue: false }
  }
  const [evicted, ...rest] = next
  return { queue: rest, evicted, evictionNoticeDue: true }
}
