/**
 * @file actions.ts
 * @description Notification taps, inline actions and cross-device coordination (spec 25, PLAT-518,
 * PLAT-724, PLAT-913, PLAT-909).
 *
 * Pure, no I/O. Every tap lands somewhere sensible; stale targets fall back, never error; a
 * locked app unlocks first.
 */

/** Where a notification tap routes (PLAT-518). */
export type TapRoute =
  | { kind: 'deep-link'; target: string }
  | { kind: 'fallback-view' }
  | { kind: 'unlock-first'; target: string }

export function routeTap(
  target: { exists: boolean; deepLink: string },
  appLocked: boolean,
): TapRoute {
  if (!target.exists) return { kind: 'fallback-view' }
  if (appLocked) return { kind: 'unlock-first', target: target.deepLink }
  return { kind: 'deep-link', target: target.deepLink }
}

/**
 * Apply an inline action (reply, mark done) only when its state is still valid; stale actions
 * no-op with a log and never leave a phantom loading state (PLAT-724 rules 2 and 3).
 */
export type InlineActionResult = 'applied' | 'stale-noop-logged'

export function applyInlineAction(stateValid: boolean): InlineActionResult {
  return stateValid ? 'applied' : 'stale-noop-logged'
}

/**
 * Cross-device coordination (PLAT-913). Actioned notifications dismiss on paired devices
 * (rule 2); duplicates dedupe where the platform allows (rule 1); coordination failures degrade
 * to independent notifications, never silence (rule 4).
 */
export type CoordinationDecision = 'dismiss-on-peers' | 'dedupe' | 'post-independently'

export function coordinateCrossDevice(event: {
  actioned: boolean
  duplicate: boolean
  platformAllowsDedupe: boolean
  coordinationReachable: boolean
}): CoordinationDecision {
  if (!event.coordinationReachable) return 'post-independently'
  if (event.actioned) return 'dismiss-on-peers'
  if (event.duplicate && event.platformAllowsDedupe) return 'dedupe'
  return 'post-independently'
}

/**
 * Web push failure recovery (PLAT-909): expired subscriptions re-subscribe with consent on send
 * failure (rule 1); failures fall back to in-app surfaces (rule 2).
 */
export type PushRecovery = 'resubscribe-with-consent' | 'in-app-fallback' | 'healthy'

export function recoverPush(subscription: { sendFailed: boolean; expired: boolean }): PushRecovery {
  if (subscription.expired) return 'resubscribe-with-consent'
  if (subscription.sendFailed) return 'in-app-fallback'
  return 'healthy'
}
