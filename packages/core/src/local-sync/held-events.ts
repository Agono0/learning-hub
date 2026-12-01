/**
 * Held events for the append-only history merge (spec 26-local-sync LSYN-030 rules 1 to 4).
 *
 * Item events, completions and comments arrive in whatever order two devices happened to sync.
 * An event can name an item the receiver has not received yet; the rule is that it is held and
 * applied when the item arrives, and nothing is dropped (rule 3). The same rule set makes the
 * queue idempotent (rule 1: dedupe on event id, so re-syncing the same peer never duplicates an
 * event) and keeps display order stable (rule 2: HLC order with the event id as tiebreaker).
 *
 * Nothing here edits or deletes an event (rule 4): the queue only ever holds and releases.
 */

/** One append-only history event, as it travels between devices. */
export interface SyncHistoryEvent {
  /** Stable event id; the dedupe key (rule 1). */
  id: string
  /** The record this event belongs to; the event is held until that record exists. */
  itemId: string
  /** Hybrid logical clock value used for ordering (rule 2). */
  hlc: number
  /** The event body; opaque here. */
  payload?: unknown
}

/** Display order for a set of events (rule 2): HLC first, event id as the tiebreaker. */
export function orderEventsForDisplay(events: Iterable<SyncHistoryEvent>): SyncHistoryEvent[] {
  return [...events].sort((a, b) => {
    if (a.hlc !== b.hlc) return a.hlc - b.hlc
    return a.id.localeCompare(b.id)
  })
}

/**
 * The held-event queue for one merge pass. Held events survive the pass (the item may arrive in a
 * later session), so the caller owns the instance for as long as the item is missing.
 */
export class HeldEventQueue {
  private readonly held = new Map<string, SyncHistoryEvent>()
  private readonly seen = new Set<string>()

  constructor(events: Iterable<SyncHistoryEvent> = []) {
    for (const event of events) this.hold(event)
  }

  /**
   * Holds one event whose item is not present. Returns false when the event id was already seen,
   * which is what makes a repeated sync a no-op (rule 1).
   */
  hold(event: SyncHistoryEvent): boolean {
    if (this.seen.has(event.id)) return false
    this.seen.add(event.id)
    this.held.set(event.id, event)
    return true
  }

  /** Events still waiting for their item, in display order. */
  pending(): SyncHistoryEvent[] {
    return orderEventsForDisplay(this.held.values())
  }

  /** The item ids that have at least one event waiting. */
  heldItemIds(): string[] {
    return [...new Set([...this.held.values()].map((event) => event.itemId))].sort()
  }

  get size(): number {
    return this.held.size
  }

  /**
   * Releases every event whose item is now present (rule 3), in display order. Events for items
   * that still are not here stay held: nothing is dropped.
   */
  drain(arrivedItemIds: Iterable<string>): SyncHistoryEvent[] {
    const arrived = new Set(arrivedItemIds)
    const ready: SyncHistoryEvent[] = []
    for (const event of this.held.values()) {
      if (arrived.has(event.itemId)) ready.push(event)
    }
    const ordered = orderEventsForDisplay(ready)
    for (const event of ordered) this.held.delete(event.id)
    return ordered
  }

  /** Events waiting on one item, for the record view's "history still arriving" hint. */
  pendingFor(itemId: string): SyncHistoryEvent[] {
    return orderEventsForDisplay([...this.held.values()].filter((event) => event.itemId === itemId))
  }
}

/**
 * Splits a freshly received batch into what can apply now and what has to be held (rule 3).
 * `presentItemIds` is what the receiver already has; anything else is held.
 */
export function splitByAvailability(
  events: Iterable<SyncHistoryEvent>,
  presentItemIds: Iterable<string>,
): { apply: SyncHistoryEvent[]; hold: SyncHistoryEvent[] } {
  const present = new Set(presentItemIds)
  const apply: SyncHistoryEvent[] = []
  const hold: SyncHistoryEvent[] = []
  for (const event of events) {
    if (present.has(event.itemId)) apply.push(event)
    else hold.push(event)
  }
  return { apply: orderEventsForDisplay(apply), hold: orderEventsForDisplay(hold) }
}
