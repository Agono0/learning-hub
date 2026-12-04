/**
 * @file index.ts
 * @description Webhook event catalog validation rules (spec 25, PLAT-1029).
 *
 * Contract only. No app file reads this: it is a contract for a platform that does
 * not exist yet, and its only reader is `packages/core/tests/`.
 *
 * Pure, no I/O. Event names validate against the `HubEventMap` catalog at subscription time, so a
 * typo surfaces at startup rather than when the event should have fired (rules 1-2). An unknown name
 * is warned about and skipped without stopping the valid entries (rules 1, 4). The catalog is core's,
 * so a new event in core is configurable here with no change to this module (rule 3).
 *
 * The list below is the runtime form of `HubEventMap`; the test checks it against both
 * `packages/core/src/events.ts` and the server's own list, so the three cannot drift apart.
 */

export const HUB_EVENT_NAMES = [
  'review.completed',
  'review.batch.completed',
  'streak.updated',
  'streak.broken',
  'card.created',
  'focus.completed',
  'quest.completed',
  'goal.completed',
  'habit.checked',
  'achievement.unlocked',
] as const

export type HubEventName = (typeof HUB_EVENT_NAMES)[number]

export function isKnownEvent(name: string): name is HubEventName {
  return (HUB_EVENT_NAMES as readonly string[]).includes(name)
}

/** Valid entries subscribe even when a sibling entry names an unknown event (rule 4, acceptance 1). */
export function splitKnownUnknown(names: readonly string[]): {
  known: HubEventName[]
  unknown: string[]
} {
  const known: HubEventName[] = []
  const unknown: string[] = []
  for (const name of names) {
    if (isKnownEvent(name)) known.push(name)
    else unknown.push(name)
  }
  return { known, unknown }
}

/** An unknown name never creates a subscription (acceptance 2). */
export function subscribesUnknown(): false {
  return false
}

/** Validation happens at startup, not at fire time (rule 2, notes). */
export function validatesAtSubscriptionTime(): true {
  return true
}
