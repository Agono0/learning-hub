/**
 * @file index.ts
 * @description Permission matrix rules (spec 25, PLAT-140..149, PLAT-730..737, PLAT-926..929).
 *
 * Pure, no I/O. Permissions are asked in context, never at install (PLAT-144 rule 1), denial
 * always keeps a working fallback with the reason shown (PLAT-144 rule 2), and prompt
 * decisions stay device-local so one device's "never" cannot silence another (PLAT-929).
 */

/** The permission catalog ids (existing catalog plus manual capabilities). */
export const PERMISSION_IDS = [
  'notifications',
  'push',
  'exact_alarms',
  'battery_optimization',
  'camera',
  'local_network',
  'nearby_devices',
  'microphone',
  'photos',
] as const
export type PermissionId = (typeof PERMISSION_IDS)[number]

export type PermissionStatus =
  'undetermined' | 'granted' | 'denied' | 'permanently-denied' | 'manual' | 'unsupported'

/** Manual capabilities (exact alarms, battery exemption) can never prompt (PLAT-927). */
export function canPrompt(id: PermissionId): boolean {
  return id !== 'exact_alarms' && id !== 'battery_optimization'
}

/** When each permission may be asked: in context, never at install (PLAT-144, PLAT-147). */
export const ASK_CONTEXT: Record<PermissionId, string> = {
  notifications: 'first-reminder-created',
  push: 'first-reminder-created',
  exact_alarms: 'precise-reminder-requested',
  battery_optimization: 'manual-explained-step',
  camera: 'qr-or-capture-scanner-opened',
  local_network: 'first-foreground-local-operation',
  nearby_devices: 'pairing-started',
  microphone: 'first-record-tap',
  photos: 'never-system-picker-only',
}

/** Push resolves granted only with permission and a live subscription (PLAT-141 rule 1). */
export function pushGranted(permissionGranted: boolean, subscriptionExists: boolean): boolean {
  return permissionGranted && subscriptionExists
}

/** Without exact alarms, reminders degrade to inexact windows with honest copy (PLAT-142 rule 3). */
export function reminderScheduling(exactAlarms: boolean): 'exact' | 'inexact-with-notice' {
  return exactAlarms ? 'exact' : 'inexact-with-notice'
}

/** The app never requires the battery exemption; only reminders justify it (PLAT-143 rules 3-4). */
export function batteryExemptionRequired(): false {
  return false
}

export function batteryExemptionJustification(
  feature: 'reminders' | 'sync' | 'discovery',
): boolean {
  return feature === 'reminders'
}

/** Camera denial falls back to the typed pairing code with the scanner greyed out (PLAT-144 rule 2). */
export type CameraDenialFallback = 'typed-code' | 'manual-entry'

export function cameraDenialFallbacks(): readonly CameraDenialFallback[] {
  return ['typed-code', 'manual-entry']
}

/** Camera frames for scanning process in memory, never written to disk or synced (PLAT-144 rule 4). */
export function scanFramesPersisted(): false {
  return false
}

/** Discovery starts only in the foreground; background attempts are denied (PLAT-145 rule 3). */
export function discoveryStartAllowed(foreground: boolean): boolean {
  return foreground
}

/** Platforms without the local-network model report unsupported, never granted (PLAT-145 rule 5). */
export function localNetworkStatus(
  platform: 'ios' | 'ipados' | 'macos' | 'other',
): PermissionStatus {
  return platform === 'other' ? 'unsupported' : 'undetermined'
}

/** Nearby-devices denial disables BLE and Wi-Fi Direct only; LAN keeps working (PLAT-146 rule 4). */
export function nearbyDenialEffects(): readonly string[] {
  return ['ble-off', 'wifi-direct-off', 'lan-keeps-working']
}

/** The app never asks for full photo-library access; system pickers need none (PLAT-148). */
export function fullPhotoLibraryAccessAsked(): false {
  return false
}

/**
 * Fatigue guard (PLAT-149, PLAT-733): each permission has a context, a snooze memory and a
 * hard stop after repeated denials.
 */
export const DENIAL_HARD_STOP = 3

export function promptAllowed(denialCount: number, snoozed: boolean): boolean {
  return denialCount < DENIAL_HARD_STOP && !snoozed
}

/** Permanent denial routes to system settings with recovery copy (PLAT-730). */
export function permanentDenialRoute(): 'system-settings' {
  return 'system-settings'
}

/** A mid-operation revocation ends the operation cleanly with the reason shown (PLAT-732). */
export function revocationDuringUse(): 'end-operation-with-reason' {
  return 'end-operation-with-reason'
}

/**
 * Ask preferences are device-local and never sync (PLAT-929): one device's "never" cannot
 * silence another.
 */
export type AskPreference = 'ask_now' | 'later' | 'never'

export function askPreferenceSyncs(): false {
  return false
}

/** Permission detection never throws; a failed probe degrades safely (PLAT-926). */
export function detectionMayThrow(): false {
  return false
}

/** A recording indicator is always visible while recording (PLAT-147 rule 3). */
export function recordingIndicatorVisible(): true {
  return true
}
