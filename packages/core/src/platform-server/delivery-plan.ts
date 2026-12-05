/**
 * Fan-out planning for outbound webhooks (spec PLAT-1774).
 *
 * The implementation of record iterates its subscribers and delivers to each
 * one in turn, logging a failure and carrying on. The planning here answers the
 * question that loop does not: which subscribers should hear about this event at
 * all, in what order, and what a caller should do with the ones it skipped.
 *
 * An event is described by its type and by the fields it carries. A subscriber
 * matches on type (exact, or `*` for everything) and optionally on a field
 * predicate; the plan reports both the targets and the reasons the others were
 * left out, so a missing delivery can be explained without a debugger.
 */

export interface Subscriber {
  id: string
  /** Exact event type, or `*`. */
  eventType: string
  /** When true, a delivery failure is fatal to the request. */
  critical?: boolean
  /** Optional filter over the event payload. */
  accepts?: (event: DeliveryEvent) => boolean
}

export interface DeliveryEvent {
  type: string
  payload: Record<string, unknown>
}

export type SkipReason = 'type-mismatch' | 'rejected-by-filter'

export interface DeliveryPlan {
  /** Subscribers to deliver to, in the order they were declared. */
  targets: Subscriber[]
  /** Subscribers left out, with the reason, in the same declaration order. */
  skipped: Array<{ id: string; reason: SkipReason }>
  /** True when any target is critical, which makes the whole fan-out fatal on failure. */
  fatalOnFailure: boolean
}

export function planDelivery(
  subscribers: readonly Subscriber[],
  event: DeliveryEvent,
): DeliveryPlan {
  const targets: Subscriber[] = []
  const skipped: DeliveryPlan['skipped'] = []

  for (const subscriber of subscribers) {
    if (subscriber.eventType !== '*' && subscriber.eventType !== event.type) {
      skipped.push({ id: subscriber.id, reason: 'type-mismatch' })
      continue
    }
    if (subscriber.accepts && !subscriber.accepts(event)) {
      skipped.push({ id: subscriber.id, reason: 'rejected-by-filter' })
      continue
    }
    targets.push(subscriber)
  }

  return { targets, skipped, fatalOnFailure: targets.some((target) => target.critical === true) }
}

/**
 * A subscriber that only wants events whose payload field has a given value.
 * Kept as a helper so a test can build one without repeating the closure.
 */
export function acceptsField(field: string, value: unknown): (event: DeliveryEvent) => boolean {
  return (event) => event.payload[field] === value
}
