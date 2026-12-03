/**
 * @file index.ts
 * @description Crash and diagnostics rules (spec 25, PLAT-300..303).
 *
 * Pure, no I/O. Crash capture is local by default; nothing uploads automatically
 * (PLAT-300 rule 1); reports strip user content to stack frames and versions (rule 3).
 */

/** What a crash report may contain (PLAT-300 rule 3). */
export const CRASH_REPORT_FIELDS = [
  'stack-frames',
  'device-class',
  'os-version',
  'app-version',
] as const

export function crashUploadsAutomatically(): false {
  return false
}

/** Remote crash reporting, if ever adopted, is opt-in per device with a sample preview (PLAT-300 rule 2). */
export function remoteCrashOptIn(): 'per-device-with-preview' {
  return 'per-device-with-preview'
}

/** Crash-loop detector: 3 crashes in 5 minutes offers safe mode (PLAT-300 rule 4, proposal). */
export const CRASH_LOOP = { crashes: 3, windowMs: 300_000 }

export function crashLoopDetected(crashesInWindow: number): boolean {
  return crashesInWindow >= CRASH_LOOP.crashes
}

/** Safe mode disables sync and discovery (PLAT-300 rule 4). */
export function safeModeDisables(): readonly ['sync', 'discovery'] {
  return ['sync', 'discovery']
}

/** A failed pane never blanks the whole app (PLAT-301 rule 1). */
export function boundaryBlanksApp(): false {
  return false
}

/** Boundary fallbacks offer retry and report-via-diagnostics, preserving unsaved input (PLAT-301 rule 2). */
export const BOUNDARY_ACTIONS = ['retry', 'report-via-diagnostics'] as const

/** Boundary catches log the component name, never content (PLAT-301 rule 3). */
export function boundaryLogContent(): 'component-name-only' {
  return 'component-name-only'
}

/** Repeated boundary failures disable that surface for the session with a named notice (PLAT-301 rule 4). */
export function repeatedBoundaryFailure(): 'disable-surface-with-notice' {
  return 'disable-surface-with-notice'
}

/** A native crash relaunches once; a second within 5 minutes stays closed (PLAT-302 rule 1, proposal). */
export const NATIVE_CRASH_RELAUNCH_WINDOW_MS = 300_000

export type NativeCrashAction = 'relaunch-once' | 'stay-closed-show-report'

export function nativeCrashAction(crashesInWindow: number): NativeCrashAction {
  return crashesInWindow <= 1 ? 'relaunch-once' : 'stay-closed-show-report'
}

/** The app never claims to restore what it did not save (PLAT-302 rule 2). */
export function restoreClaimsUnsavedState(): false {
  return false
}

/** Relaunch preserves the lock state the session had (PLAT-302 rule 3). */
export function relaunchPreservesLockState(): true {
  return true
}

/** Background failures surface one in-app notice after 3 consecutive failures (PLAT-303 rule 1). */
export const BACKGROUND_FAILURE_NOTICE_THRESHOLD = 3

export function backgroundFailureNotice(consecutiveFailures: number): boolean {
  return consecutiveFailures >= BACKGROUND_FAILURE_NOTICE_THRESHOLD
}

/** Failure notices name the cause class with one action each (PLAT-303 rule 2). */
export const FAILURE_CAUSE_CLASSES = ['network', 'battery-restrictions', 'account'] as const
