/**
 * @file permission.ts
 * @description Notification permission timing, denial and revocation (spec 25, PLAT-181, PLAT-514,
 * PLAT-727, PLAT-906).
 *
 * Pure, no I/O. The platform layer reports the permission state and asks here when an ask is
 * allowed. Denial never blocks any feature: notifications are advisory only (PLAT-514 rule 1,
 * PLAT-727 rule 4).
 */

/** Re-ask window after a denied ask (PLAT-181 rule 2, proposal). */
export const REASK_WINDOW_MS = 30 * 24 * 60 * 60 * 1000

export type PermissionState = 'granted' | 'denied' | 'not-asked'

/**
 * Whether the permission primer may show (PLAT-181). Never at first launch: the ask happens only
 * after the user set a first reminder or enabled a notifying feature (rule 1). A denied ask is not
 * re-asked inside the re-ask window (rule 2). The primer is skippable and skipping never repeats
 * it in the same session (rule 4).
 */
export function mayAskPermission(state: {
  firstLaunch: boolean
  hasReminderOrNotifyingFeature: boolean
  lastAskedAt: number | null
  deniedAt: number | null
  skippedThisSession: boolean
  now: number
}): boolean {
  if (state.firstLaunch) return false
  if (!state.hasReminderOrNotifyingFeature) return false
  if (state.skippedThisSession) return false
  if (state.deniedAt !== null && state.now - state.deniedAt < REASK_WINDOW_MS) return false
  return true
}

/**
 * Whether the platform needs a runtime permission ask at all: Android 13 and later require it,
 * older Android and desktop-style grants skip it (PLAT-181 rule 3).
 */
export function runtimePermissionRequired(
  platform: 'android' | 'ios' | 'web',
  androidSdk?: number,
): boolean {
  if (platform === 'android') return (androidSdk ?? 33) >= 33
  return true
}

/**
 * Whether a feature may promise notification delivery (PLAT-727 rule 1). On denial the feature
 * still works; only its alerts degrade, with per-class impact listed in settings (rule 2).
 */
export function mayPromiseDelivery(permission: PermissionState): boolean {
  return permission === 'granted'
}

/**
 * Detect revocation on the next event, never by polling (PLAT-906 rule 1). Given the state the
 * platform reports at an event, fold it into the stored state.
 */
export function detectRevocation(
  reported: PermissionState,
  stored: PermissionState,
): { state: PermissionState; revoked: boolean } {
  const revoked = stored === 'granted' && reported === 'denied'
  return { state: reported, revoked }
}
