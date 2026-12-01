/**
 * @file policy.ts
 * @description Protection policy: rooted-device levels, capture protection, emergency lock and sync
 * while locked (spec 25, PLAT-221..223, PLAT-750..753).
 *
 * Pure, no I/O. Detection and platform capabilities come in as values; these rules map them to
 * policy. Detection is best-effort and a wrong detection never blocks a feature (PLAT-223 rule 4).
 */

/** Rooted/jailbroken policy levels, from PLAT-661 (PLAT-751 rule 1). */
export type DevicePolicyLevel = 'allow' | 'warn' | 'restrict'

/** What detection believes about the device; `unknown` when detection could not run. */
export type DeviceIntegrity = 'unmodified' | 'modified' | 'unknown'

/**
 * Map a detection result to a policy level (PLAT-751 rule 1). Detection failure is never treated
 * as modification, so a wrong detection never restricts anything (PLAT-223 rule 4).
 */
export function devicePolicyLevel(integrity: DeviceIntegrity): DevicePolicyLevel {
  if (integrity === 'modified') return 'warn'
  return 'allow'
}

/**
 * Whether the modified-device notice shows. It shows once per install at `allow`-with-warning
 * level (PLAT-223 rule 2), and once per app version at `warn` level, not per launch
 * (PLAT-751 rule 2). The notice says plainly that keystore guarantees are weaker on modified
 * devices (PLAT-223 rule 3).
 */
export function shouldShowModifiedDeviceNotice(
  level: DevicePolicyLevel,
  noticeShownForVersion: string | null,
  currentVersion: string,
): boolean {
  if (level === 'allow') return false
  return noticeShownForVersion !== currentVersion
}

/**
 * Sensitive classes whose sync is disabled at `restrict` level, with the reason documented
 * (PLAT-751 rule 3). The list is fixed so the UI and the sync layer agree.
 */
export const RESTRICTED_SYNC_CLASSES = ['vault', 'journal', 'recovery-codes'] as const
export type RestrictedSyncClass = (typeof RESTRICTED_SYNC_CLASSES)[number]

export function syncDisabledClasses(level: DevicePolicyLevel): readonly RestrictedSyncClass[] {
  return level === 'restrict' ? RESTRICTED_SYNC_CLASSES : []
}

/** Capture-protection capability of the platform surface (PLAT-222, PLAT-750 rule 1). */
export interface CaptureProtection {
  /** The platform can block capture of flagged windows (Android FLAG_SECURE-style). */
  canBlockCapture: boolean
  /** The platform can hide content in recent-apps thumbnails (PLAT-750 rule 3). */
  canHideThumbnail: boolean
  /** The platform reports active screen recording (PLAT-750 rule 4, unverified per platform). */
  canDetectRecording: boolean
}

/**
 * Whether a sensitive screen warns that capture protection is unavailable. The warning shows once
 * per session where protection is impossible (PLAT-750 rule 2), and protection applies only to the
 * flagged sensitive screens, never the whole app (PLAT-222 rule 2).
 */
export function shouldWarnCaptureGap(
  screen: { sensitive: boolean },
  capability: CaptureProtection,
  warnedThisSession: boolean,
): boolean {
  if (!screen.sensitive || capability.canBlockCapture || warnedThisSession) return false
  return true
}

/** Blank sensitive content when recording is detected and capture cannot be blocked (PLAT-750 rule 4). */
export function shouldBlankOnRecording(
  screen: { sensitive: boolean },
  capability: CaptureProtection,
  recordingActive: boolean,
): boolean {
  return (
    screen.sensitive &&
    !capability.canBlockCapture &&
    capability.canDetectRecording &&
    recordingActive
  )
}

/**
 * Apply an emergency lock signal received from a paired device (PLAT-753). The lock engages on the
 * next network contact, never deletes data (rule 3), and the action is logged on both devices for
 * audit (rule 4). Remote wipe stays out of scope (rule 2).
 */
export type EmergencyLockAction = 'lock-and-log' | 'ignore'

export function applyEmergencyLockSignal(signal: {
  fromPairedDevice: boolean
  signatureValid: boolean
  alreadyLocked: boolean
}): EmergencyLockAction {
  if (!signal.fromPairedDevice || !signal.signatureValid || signal.alreadyLocked) return 'ignore'
  return 'lock-and-log'
}

/**
 * Whether background sync runs while the app is locked (PLAT-752). Sync continues by default; the
 * lock guards the UI, not the process (rule 1). High-sensitivity users can pause it (rule 4).
 * Lock-related sync failures surface after unlock, never on the lock screen (rule 3).
 */
export function syncRunsWhileLocked(pauseSyncWhileLocked: boolean): boolean {
  return !pauseSyncWhileLocked
}
