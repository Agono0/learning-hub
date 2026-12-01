/**
 * @file index.ts
 * @description Crash recovery edge rules (spec 25, PLAT-530..537).
 *
 * Pure, no I/O. Vault writes are atomic; a crash mid-write leaves the last consistent
 * state, never a torn file (PLAT-530 rules 1-2). Unsaved edits persist in a recovery
 * buffer written on every change, not on close (PLAT-536 rule 2).
 */

/** Atomic write strategy (PLAT-530 rule 1). */
export function vaultWriteStrategy(): 'write-temp-then-rename' {
  return 'write-temp-then-rename'
}

export function tornFilePossible(): false {
  return false
}

/** Startup discards orphaned temp files (PLAT-530 rule 3). */
export function orphanedTempHandling(): 'discard-at-startup' {
  return 'discard-at-startup'
}

/** Corruption beyond journal recovery restores from peer or backup with user consent (PLAT-530 rule 4). */
export function deepCorruptionRecovery(): 'peer-or-backup-with-consent' {
  return 'peer-or-backup-with-consent'
}

/** Three crashes within 60 seconds of launch trigger safe mode (PLAT-531 rule 1, proposal). */
export const SAFE_MODE_TRIGGER = { crashes: 3, windowMs: 60_000 }

export function safeModeTriggered(launchCrashesInWindow: number): boolean {
  return launchCrashesInWindow >= SAFE_MODE_TRIGGER.crashes
}

/** Safe mode disables plugins, sync and indexing; core editing works (PLAT-531 rule 2). */
export function safeModeDisabled(): readonly ['plugins', 'sync', 'indexing'] {
  return ['plugins', 'sync', 'indexing']
}

export function safeModeEditingWorks(): true {
  return true
}

/** Hang watchdog: log at 10 seconds, wait-or-restart dialog at 30 (PLAT-532, proposals). */
export const HANG_LOG_MS = 10_000
export const HANG_DIALOG_MS = 30_000

/** The app never fights native hang killing (PLAT-532 rule 2). */
export function fightsNativeWatchdog(): false {
  return false
}

/** Crash reports are opt-in, inspectable, and opt-out is retroactive for queued reports (PLAT-533). */
export function crashReportConsentRequired(): true {
  return true
}

export function reportContainsUsernames(): false {
  return false
}

export function optOutPurgesQueuedReports(): true {
  return true
}

/** A crashed sync session closes peer-side by timeout; local resume uses checkpoints (PLAT-534). */
export function crashedSyncPeerHandling(): 'peer-timeout-close' {
  return 'peer-timeout-close'
}

export function partialSyncApplication(): false {
  return false
}

/** Interrupted update installs roll back; the updater never leaves the app unlaunchable (PLAT-535). */
export function interruptedInstallOutcome(): 'rollback' {
  return 'rollback'
}

export function updaterCanBrick(): false {
  return false
}

/** Restoration never re-triggers side effects and falls back to home, never blank (PLAT-536). */
export function restorationRetriggersSideEffects(): false {
  return false
}

export function restorationFailureFallback(): 'home-view' {
  return 'home-view'
}

/** The recovery buffer writes on every change, not on close (PLAT-536 rule 2). */
export function recoveryBufferWritePoint(): 'every-change' {
  return 'every-change'
}

/** Diagnostics bundles work in safe mode and cap at 25 MB with oldest-first trimming (PLAT-537). */
export const DIAGNOSTICS_BUNDLE_MAX_BYTES = 25 * 1024 * 1024

export function partialBundleIncludesManifest(): true {
  return true
}
