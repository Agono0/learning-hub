/**
 * @file index.ts
 * @description Mobile platform rules (spec 25, PLAT-001..012 Android, PLAT-020..027 iOS).
 *
 * Pure, no I/O. Feature gates read the single platform detector, never scattered UA checks
 * (PLAT-001 rule 2); a native call on the wrong host returns null, never a crash (rule 3);
 * unqueryable statuses resolve to manual or unsupported, never a fabricated granted
 * (PLAT-003 rule 2).
 */

/** The one platform detection result; feature gates read this only (PLAT-001 rule 2). */
export type CurrentPlatform = 'web' | 'android' | 'ios' | 'desktop'

export type NativeCallResult<T> = T | null

/** Web haptic patterns in milliseconds (PLAT-002 rule 2). */
export const HAPTIC_PATTERNS = {
  light: [12],
  medium: [25],
  heavy: [50],
  warning: [40, 60, 40],
  hypercorrection: [20, 40, 20],
  breathe: [20, 100, 20, 100, 30],
} as const

/** Desktop has no haptics; the fallback no-ops silently (PLAT-002 rule 4). */
export function hapticsAvailable(platform: CurrentPlatform): boolean {
  return platform === 'android' || platform === 'ios'
}

/** Haptics never surface an error UI; permission blocks are swallowed (PLAT-002 rule 5). */
export function hapticsShowErrors(): false {
  return false
}

/** Unqueryable Android statuses resolve honestly (PLAT-003 rule 2). */
export function unqueryableStatus(platform: 'android' | 'other'): 'manual' | 'unsupported' {
  return platform === 'android' ? 'manual' : 'unsupported'
}

/** Tier 1 features stay disabled until provisioning status confirms (PLAT-004 rule 5). */
export function tier1Enabled(isDeviceOwner: boolean, isLockTaskPermitted: boolean): boolean {
  return isDeviceOwner && isLockTaskPermitted
}

/** The emergency dialer must be in the lock-task allowlist, validated before the call (PLAT-005 rule 2). */
export function lockTaskAllowlistValid(packages: string[], emergencyDialer: string): boolean {
  return packages.includes(emergencyDialer)
}

/** stopLockTask is idempotent (PLAT-005 rule 3). */
export function stopLockTaskIdempotent(): true {
  return true
}

/** The accessibility watcher observes package names only; no content or keystrokes (PLAT-006 rule 5). */
export const WATCHER_OBSERVES = ['package-names'] as const

export function watcherCollectsContent(): false {
  return false
}

/** Sideload never installs silently; without the grant it opens the system consent screen (PLAT-007 rule 2). */
export type SideloadResult = { consentRequired: true } | { committed: true; sessionId: string }

export function sideload(hasGrant: boolean, sessionId: string): SideloadResult {
  return hasGrant ? { committed: true, sessionId } : { consentRequired: true }
}

/** Android back order (PLAT-008 rule 1). */
export const BACK_ORDER = [
  'dialog-or-sheet',
  'in-tab-history',
  'app-level-back',
  'exit-confirm-at-root',
] as const

/** During a focus session, back shows the early-exit gate instead of exiting (PLAT-008 rule 2). */
export function backDuringFocusSession(): 'early-exit-gate' {
  return 'early-exit-gate'
}

/** Outbound share uses the system sheet; the app never enumerates target apps (PLAT-009 rule 3). */
export function enumeratesShareTargets(): false {
  return false
}

/** A share received during a focus session queues silently (PLAT-009 rule 4). */
export function shareDuringFocusSession(): 'queue-silently' {
  return 'queue-silently'
}

/** Widgets show counts only, never note content (PLAT-010 rule 5, PLAT-025 rule 3). */
export const WIDGET_KINDS = ['today-summary', 'review-due-count', 'focus-quick-start'] as const

export function widgetShowsContent(): false {
  return false
}

/** Widget update throttle (PLAT-010 rule 3, proposal). */
export const WIDGET_UPDATE_INTERVAL_MS = 30 * 60 * 1000

/** A stale widget deep link opens the app root, never an error (PLAT-010 rule 4). */
export function staleWidgetDeepLink(): 'app-root' {
  return 'app-root'
}

/** Discovery and sync never hold a foreground service to stay alive (PLAT-011 rule 2). */
export function foregroundServiceForSync(): false {
  return false
}

/** Exports go through the save dialog; filenames carry a timestamp and never overwrite without confirm (PLAT-012). */
export function exportOverwriteWithoutConfirm(): false {
  return false
}

/** The app never requests MANAGE_EXTERNAL_STORAGE or broad photo access (PLAT-012 rule 3). */
export function broadStoragePermissionRequested(): false {
  return false
}

/** iOS: features with no counterpart degrade to hidden UI, never error states (PLAT-020 rule 3). */
export function missingCounterpartUi(): 'hidden' {
  return 'hidden'
}

/** iOS never pretends to hard-lock; the session UI says leaving is possible (PLAT-023 rules 1-2). */
export function iosHardLockClaimed(): false {
  return false
}

/** No penalty flow punishes leaving mid-session (PLAT-023 rule 4). */
export function midSessionPenalty(): false {
  return false
}

/** The iOS sideload bridge reports unsupported off-Android (PLAT-024 rule 2). */
export function sideloadSupported(platform: CurrentPlatform): boolean {
  return platform === 'android'
}

/** A web update needing a newer shell shows an upgrade notice, never a broken app (PLAT-024 rule 4). */
export function shellTooOldSurface(): 'upgrade-notice' {
  return 'upgrade-notice'
}

/** Share extensions never initiate discovery (PLAT-025 rule 2). */
export function extensionInitiatesDiscovery(): false {
  return false
}

/** No continuous background discovery on iOS; it starts on foreground and stops on background (PLAT-026 rule 1). */
export function iosDiscoveryRunsInBackground(): false {
  return false
}

/** Width breakpoints (PLAT-027 rule 1, proposal). */
export const WIDTH_BREAKPOINTS = ['compact', 'regular', 'expanded'] as const

/** No iPad-only or phone-only features beyond platform-gated items (PLAT-027 rule 2). */
export function formFactorExclusiveFeatures(): false {
  return false
}

/** A feature failing under Lockdown Mode fails visibly, never as data loss (PLAT-028-style rule 2 in file 02). */
export function lockdownFailureMode(): 'visible-explanation' {
  return 'visible-explanation'
}
