/**
 * Which collaboration events may reach a person, and on which channel (spec 09, COL-090, COL-394,
 * COL-395, COL-455, COL-994).
 *
 * The rule the spec asks for is that a notification is a stated decision, not a side effect of a write
 * path. So there is one closed set of event classes, one default channel per class, one override per
 * piece of content, and one reason recorded whenever an event is dropped. A class that is not in the
 * set is dropped and logged rather than rendered, because a code path that invents a class has to make
 * a decision here first.
 *
 * Order of the decision, which is the whole point of the module:
 *   1. A class outside the closed set is dropped (`unknown-class`).
 *   2. An event the recipient caused is dropped (`self-caused`): nobody wants a notification about
 *      their own edit.
 *   3. An event about content the recipient can no longer read is dropped (`no-access`), and it is not
 *      counted against a daily cap because it was never deliverable.
 *   4. A per-content override wins over the class default (`override-off`, `override-in-app`,
 *      `override-push`), because a person who turned one deck down meant that deck.
 *   5. Quiet hours move a push to in-app (`quiet-hours`) rather than dropping it: the record stays.
 *   6. Otherwise the class default applies.
 *
 * Bulk operations are one notification, not one per item (COL-090 rule 8): a class that arrives forty
 * times in one operation collapses to one, and the record says how many it stood for.
 */

/** COL-090 rule 1: the closed set. Adding one is a spec change plus a default channel decision. */
export const COLLAB_EVENT_CLASSES = [
  'mention',
  'reply',
  'assigned',
  'share-invite',
  'room-invite',
  'channel-update',
  'sync-decision',
  'backup-result',
  'deck-update',
  'page-update',
  'reaction',
] as const

export type CollabEventClass = (typeof COLLAB_EVENT_CLASSES)[number]

export type DeliveryChannel = 'in_app' | 'push' | 'none'

/** COL-091: the default a fresh install has, so an install with no settings is predictable. */
export const DEFAULT_CHANNEL: Readonly<Record<CollabEventClass, DeliveryChannel>> = {
  mention: 'push',
  reply: 'push',
  assigned: 'push',
  'share-invite': 'push',
  'room-invite': 'push',
  'channel-update': 'in_app',
  'sync-decision': 'push',
  'backup-result': 'in_app',
  'deck-update': 'in_app',
  'page-update': 'in_app',
  reaction: 'none',
}

export type DropReason =
  'unknown-class' | 'self-caused' | 'no-access' | 'override-off' | 'quiet-hours' | 'no-target'

export interface RouteOverride {
  /** The content the override is about: a page id, deck id, channel id or room code. */
  readonly contentKey: string
  readonly channel: DeliveryChannel
}

export interface RouteInput {
  readonly eventClass: string
  /** What the event is about. A class without a target is dropped (COL-090 rule 3). */
  readonly target: { readonly kind: string; readonly id: string } | null
  /** True when the recipient is the person who caused it. */
  readonly selfCaused: boolean
  /** False when the recipient can no longer read the target. */
  readonly hasAccess: boolean
  readonly overrides?: readonly RouteOverride[]
  readonly quietHours?: boolean
}

export interface RouteDecision {
  readonly deliver: boolean
  readonly channel: DeliveryChannel
  /** The class as resolved, or null when it is outside the closed set. */
  readonly eventClass: CollabEventClass | null
  readonly reason: DropReason | 'default' | 'override' | 'quiet-hours-to-in-app'
}

function isKnownClass(value: string): value is CollabEventClass {
  return (COLLAB_EVENT_CLASSES as readonly string[]).includes(value)
}

/** The decision for one event. Pure: the caller writes the result, including the drop reason. */
export function routeCollabEvent(input: RouteInput): RouteDecision {
  if (!isKnownClass(input.eventClass)) {
    return { deliver: false, channel: 'none', eventClass: null, reason: 'unknown-class' }
  }
  if (!input.target) {
    return { deliver: false, channel: 'none', eventClass: input.eventClass, reason: 'no-target' }
  }
  if (input.selfCaused) {
    return { deliver: false, channel: 'none', eventClass: input.eventClass, reason: 'self-caused' }
  }
  if (!input.hasAccess) {
    return { deliver: false, channel: 'none', eventClass: input.eventClass, reason: 'no-access' }
  }
  const override = input.overrides?.find((entry) => entry.contentKey === input.target?.id)
  if (override) {
    if (override.channel === 'none') {
      return {
        deliver: false,
        channel: 'none',
        eventClass: input.eventClass,
        reason: 'override-off',
      }
    }
    return {
      deliver: true,
      channel: override.channel,
      eventClass: input.eventClass,
      reason: 'override',
    }
  }
  const channel = DEFAULT_CHANNEL[input.eventClass]
  if (channel === 'none') {
    return { deliver: false, channel: 'none', eventClass: input.eventClass, reason: 'default' }
  }
  if (input.quietHours && channel === 'push') {
    return {
      deliver: true,
      channel: 'in_app',
      eventClass: input.eventClass,
      reason: 'quiet-hours-to-in-app',
    }
  }
  return { deliver: true, channel, eventClass: input.eventClass, reason: 'default' }
}

export interface BulkEvent {
  readonly eventClass: string
  readonly targetId: string
  readonly count: number
}

/**
 * COL-090 rule 8: one notification per class and target for one operation, carrying how many items it
 * stood for. The order is by class then target so the record is stable and diffable.
 */
export function coalesceBulk(events: readonly BulkEvent[]): readonly BulkEvent[] {
  const merged = new Map<string, BulkEvent>()
  for (const event of events) {
    const key = `${event.eventClass}:${event.targetId}`
    const existing = merged.get(key)
    if (existing) merged.set(key, { ...existing, count: existing.count + event.count })
    else merged.set(key, { ...event })
  }
  return [...merged.values()].sort(
    (a, b) => a.eventClass.localeCompare(b.eventClass) || a.targetId.localeCompare(b.targetId),
  )
}
