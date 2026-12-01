/**
 * @file index.ts
 * @description CLI and extension edge rules (spec 25, PLAT-682..697).
 *
 * Pure, no I/O. Non-TTY output is machine-readable by default (PLAT-690 rule 1); exit codes
 * never change within a major version (PLAT-691 rule 3); credentials never appear in argv,
 * history or process lists (PLAT-692 rule 2).
 */

/** CLI exit codes (PLAT-691 rule 1, proposal). */
export const CLI_EXIT = {
  success: 0,
  userError: 1,
  systemError: 2,
  partial: 3,
  sigint: 130,
} as const

/** Output mode: JSON on non-TTY, human on TTY; flags force (PLAT-690). */
export type CliOutputMode = 'json' | 'human'

export function cliOutputMode(
  isTty: boolean,
  forceJson: boolean,
  forcePlain: boolean,
): CliOutputMode {
  if (forceJson) return 'json'
  if (forcePlain) return 'human'
  return isTty ? 'human' : 'json'
}

/** Color disables on non-TTY and NO_COLOR (PLAT-690 rule 3). */
export function colorEnabled(isTty: boolean, noColorEnv: boolean): boolean {
  return isTty && !noColorEnv
}

export function progressOnNonTty(): false {
  return false
}

/** Credentials store in the OS keychain with a 0600 file fallback for headless (PLAT-692 rule 1). */
export function credentialStorage(keychainAvailable: boolean): 'os-keychain' | 'file-0600' {
  return keychainAvailable ? 'os-keychain' : 'file-0600'
}

export function credentialsInArgv(): false {
  return false
}

/** Offline read-only commands work against local state and mark results stale (PLAT-693). */
export function offlineCommandAllowed(mutation: boolean): boolean {
  return !mutation
}

export function offlineResultMetadata(): { stale: true } {
  return { stale: true }
}

/** Lock timeout fails with exit 2 naming the holder (PLAT-695 rule 3, proposal 30s). */
export const CLI_LOCK_TIMEOUT_MS = 30_000

export function lockTimeoutExitCode(): 2 {
  return 2
}

export function readOnlyCommandsLock(): false {
  return false
}

/** Machine output schema versions explicitly; field removals only in majors (PLAT-696). */
export function schemaFieldRemovalNeedsMajor(): true {
  return true
}

/** Headless auth prints a URL for out-of-band completion (PLAT-697 rule 2). */
export function headlessAuthFlow(): 'print-url-out-of-band' {
  return 'print-url-out-of-band'
}

/** Missing locale defaults to UTC with a log (PLAT-697 rule 3). */
export function headlessLocaleDefault(): 'utc-with-log' {
  return 'utc-with-log'
}

/** Restricted pages fail extension injection silently with a log (PLAT-683 rule 1). */
export function restrictedPageInjection(): 'fail-silent-with-log' {
  return 'fail-silent-with-log'
}

/** Messages carry ids; orphan responses drop with a log (PLAT-684 rule 1). */
export function orphanMessageResponse(): 'drop-with-log' {
  return 'drop-with-log'
}

/** Storage near-limit triggers compaction; overflow fails visibly, never silently (PLAT-685). */
export const EXTENSION_STORAGE_WARN_RATIO = 0.8

export function storageOverflowBehavior(): 'visible-error' {
  return 'visible-error'
}

/** Feature code never branches on browser; differences live behind an abstraction (PLAT-686 rule 1). */
export function browserBranchingInFeatureCode(): false {
  return false
}

/** Remote-code-style eval patterns block release (PLAT-687 rule 2). */
export function evalPatternsAllowed(): false {
  return false
}

/** Tab closure mid-capture records partial, never completed (PLAT-688 rule 3). */
export function midCaptureTabClose(): 'partial-capture-state' {
  return 'partial-capture-state'
}

/** Service-worker wakeup latency budget (PLAT-689 rule 2, proposal). */
export const SW_WAKEUP_BUDGET_MS = 500

/** Suspend events flush pending state before the worker idles (PLAT-689 rule 4). */
export function suspendFlushesState(): true {
  return true
}
