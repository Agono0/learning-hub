/**
 * @file privacy.ts
 * @description Notification content privacy (spec 25, PLAT-520, PLAT-728, PLAT-911, PLAT-913 rule 3).
 *
 * Pure, no I/O. Lock-screen content follows the user's privacy setting; sensitive content redacts
 * on lock screens by default; sync notifications never carry item content in any mode.
 */

/** Lock-screen visibility modes (PLAT-520 rule 1). */
export type LockScreenVisibility = 'full' | 'sender-only' | 'hidden'

/**
 * Resolve what a notification may show on the lock screen (PLAT-911, canonical). Sensitive content
 * redacts by default (rule 2); hidden mode shows a generic count, never content (PLAT-520 rule 2);
 * sync notifications never include item content regardless of mode (PLAT-520 rule 3). With app
 * lock enabled, notifications default to hidden content (PLAT-728 rule 2).
 */
export function lockScreenContent(
  cls: 'sync' | 'reminder' | 'sharing' | 'account' | 'security' | 'pairing',
  sensitive: boolean,
  setting: LockScreenVisibility,
  appLockEnabled: boolean,
): 'content' | 'sender-only' | 'generic-count' {
  if (cls === 'sync') return 'generic-count'
  if (appLockEnabled && setting === 'full') return 'generic-count'
  if (setting === 'hidden') return 'generic-count'
  if (setting === 'sender-only') return 'sender-only'
  return sensitive ? 'generic-count' : 'content'
}

/**
 * What a notification payload carries where the platform allows it: IDs, not content
 * (PLAT-911 rule 4). The platform layer fetches content after unlock or open.
 */
export function payloadCarriesContent(platformAllowsIdOnly: boolean): boolean {
  return !platformAllowsIdOnly
}

/** Device-specific ("this device only") notifications mark clearly (PLAT-913 rule 3). */
export function deviceOnlyMarker(deviceOnly: boolean): 'this-device-only' | 'coordinated' {
  return deviceOnly ? 'this-device-only' : 'coordinated'
}
