/**
 * The session queue (spec 26-local-sync LSYN-050 rules 1 to 4 and LSYN-052 rules 1 to 4).
 *
 * At most two sessions run at once, and everything else waits in a queue that has to be fair:
 * the user pressing sync goes first, then a peer met on the network, then a scheduled sync; inside
 * a class the peer that has waited longest since its last successful sync goes first, and a peer
 * whose last session failed sits out a cooldown so it cannot starve the others. Priority only
 * orders the queue - it never interrupts a running session.
 *
 * Two sessions between the same pair never run: a second request for a pair that is already
 * running or already queued joins the existing place instead of adding another. Incoming and
 * outgoing sessions count equally against the cap.
 *
 * The queue is memory-only, per the spec's data notes.
 */

/** Concurrency cap per device (LSYN-050 rule 1, proposal). */
export const MAX_CONCURRENT_SESSIONS = 2

/** Cooldown before a peer that failed may re-enter the queue (LSYN-052 rule 3, proposal). */
export const FAILED_PEER_COOLDOWN_MS = 120_000

/** Why a sync is being requested; lower sorts first (LSYN-052 rule 1). */
export const QUEUE_CLASSES = ['manual', 'on_meeting', 'scheduled'] as const

export type QueueClass = (typeof QUEUE_CLASSES)[number]

export interface SessionRequest {
  peerId: string
  queueClass: QueueClass
  /** Incoming and outgoing count the same (LSYN-050 rule 3); kept for the indicator only. */
  direction: 'incoming' | 'outgoing'
  /** When the request was made, for tie-breaking. */
  requestedAt: number
  /** Last successful sync with this peer, or null when it never happened (LSYN-052 rule 2). */
  lastSuccessAt?: number | null
}

export type EnqueueResult =
  | { queued: true; position: number; joinedRunning: boolean }
  | { queued: false; reason: 'cooldown'; retryAfterMs: number }

function classRank(queueClass: QueueClass): number {
  const index = QUEUE_CLASSES.indexOf(queueClass)
  return index < 0 ? QUEUE_CLASSES.length : index
}

/**
 * The queue for one device. `runningPeers` holds the peers whose session is live; `waiting` holds
 * the rest in the order they will start.
 */
export class SessionQueue {
  private readonly runningPeers = new Set<string>()
  private waiting: SessionRequest[] = []
  private readonly cooldowns = new Map<string, number>()

  /** Peers with a live session, for the indicator. */
  running(): string[] {
    return [...this.runningPeers].sort()
  }

  /** The queue in start order, for the indicator's position numbers. */
  waitingPeers(): SessionRequest[] {
    return [...this.waiting].sort((a, b) => this.compare(a, b))
  }

  /**
   * Adds a request (LSYN-050 rules 2 and 3, LSYN-052 rule 3). A peer already running or already
   * queued keeps its place: the request joins it instead of adding a second entry.
   */
  enqueue(request: SessionRequest, now: number): EnqueueResult {
    const cooldownUntil = this.cooldowns.get(request.peerId)
    if (cooldownUntil !== undefined && now < cooldownUntil) {
      return { queued: false, reason: 'cooldown', retryAfterMs: cooldownUntil - now }
    }
    if (this.runningPeers.has(request.peerId)) {
      return { queued: true, position: 0, joinedRunning: true }
    }
    const existing = this.waiting.findIndex((entry) => entry.peerId === request.peerId)
    if (existing >= 0) {
      const current = this.waiting[existing] as SessionRequest
      // Keep the strongest claim: an earlier class wins, otherwise the older request stands.
      const merged: SessionRequest =
        classRank(request.queueClass) < classRank(current.queueClass) ? request : current
      this.waiting = [
        ...this.waiting.slice(0, existing),
        merged,
        ...this.waiting.slice(existing + 1),
      ]
      return { queued: true, position: this.positionOf(request.peerId) ?? 1, joinedRunning: false }
    }
    this.waiting = [...this.waiting, request]
    return { queued: true, position: this.positionOf(request.peerId) ?? 1, joinedRunning: false }
  }

  /** 1-based place in the queue, or null when the peer is not waiting. */
  positionOf(peerId: string): number | null {
    const ordered = this.waitingPeers()
    const index = ordered.findIndex((entry) => entry.peerId === peerId)
    return index < 0 ? null : index + 1
  }

  /**
   * Starts the next session if there is capacity (LSYN-050 rule 1, LSYN-052 rule 4). Returns null
   * when the cap is reached or nothing is waiting; it never preempts a running session.
   */
  next(now: number): SessionRequest | null {
    if (this.runningPeers.size >= MAX_CONCURRENT_SESSIONS) return null
    const ordered = this.waitingPeers().filter((entry) => {
      const cooldownUntil = this.cooldowns.get(entry.peerId)
      return cooldownUntil === undefined || now >= cooldownUntil
    })
    const nextUp = ordered[0]
    if (!nextUp) return null
    this.waiting = this.waiting.filter((entry) => entry.peerId !== nextUp.peerId)
    this.runningPeers.add(nextUp.peerId)
    this.cooldowns.delete(nextUp.peerId)
    return nextUp
  }

  /** A session finished: the peer leaves the running set and its cooldown is cleared. */
  complete(peerId: string): void {
    this.runningPeers.delete(peerId)
    this.cooldowns.delete(peerId)
  }

  /** A session failed: the peer leaves the running set and sits out the cooldown (rule 3). */
  fail(peerId: string, now: number, cooldownMs: number = FAILED_PEER_COOLDOWN_MS): void {
    this.runningPeers.delete(peerId)
    this.cooldowns.set(peerId, now + cooldownMs)
  }

  /** Drops a peer entirely, e.g. on unpair. */
  forget(peerId: string): void {
    this.runningPeers.delete(peerId)
    this.cooldowns.delete(peerId)
    this.waiting = this.waiting.filter((entry) => entry.peerId !== peerId)
  }

  /**
   * Start order (LSYN-052 rules 1 and 2): class first, then the peer that has waited longest since
   * its last successful sync (never synced counts as oldest), then the older request.
   */
  private compare(a: SessionRequest, b: SessionRequest): number {
    const rank = classRank(a.queueClass) - classRank(b.queueClass)
    if (rank !== 0) return rank
    const aLast = a.lastSuccessAt ?? -Infinity
    const bLast = b.lastSuccessAt ?? -Infinity
    if (aLast !== bLast) return aLast - bLast
    if (a.requestedAt !== b.requestedAt) return a.requestedAt - b.requestedAt
    return a.peerId.localeCompare(b.peerId)
  }
}
