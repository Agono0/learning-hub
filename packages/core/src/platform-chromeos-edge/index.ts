/**
 * @file index.ts
 * @description ChromeOS rules (spec 25, PLAT-462, PLAT-826..829, PLAT-831..833, PLAT-887).
 *
 * Contract only. No app file reads this: it is a contract for a platform that does
 * not exist yet, and its only reader is `packages/core/tests/`.
 *
 * Pure, no I/O. ChromeOS runs the Android container and the Linux container on one device, and a
 * convertible can flip between laptop and tablet mid-session. The rules here keep work and window
 * state intact across those flips (PLAT-826 rule 2, PLAT-887 rule 1) and keep every container
 * difference documented rather than guessed (PLAT-827 rule 3, PLAT-832 rule 1).
 */

/** A ChromeOS window shape (PLAT-462 rule 1, PLAT-828 rule 1). */
export const CHROMEOS_WINDOW_STATES = ['freeform', 'maximized', 'tablet'] as const
export type ChromeOsWindowState = (typeof CHROMEOS_WINDOW_STATES)[number]

/** Window state persists per device (PLAT-462 rule 1, following PLAT-240). */
export interface ChromeOsWindowRecord {
  state: ChromeOsWindowState
  deviceScoped: true
}

export function chromeOsWindowRecord(state: ChromeOsWindowState): ChromeOsWindowRecord {
  return { state, deviceScoped: true }
}

/** Freeform windows resize through the shared breakpoints (PLAT-462 rule 1, PLAT-828 rule 4). */
export function chromeOsResizesThroughBreakpoints(): true {
  return true
}

/** A tablet-mode switch never needs a restart (PLAT-462 rule 2, PLAT-826 rule 1). */
export function tabletModeNeedsRestart(): false {
  return false
}

/**
 * Background behavior follows the Android rules the container implements; ChromeOS power behavior
 * is verified separately (PLAT-462 rule 3, PLAT-828 rule 2).
 */
export function chromeOsBackgroundModel(): 'android-rules' {
  return 'android-rules'
}

/** A container kill follows the crash and restore rules (PLAT-462 rule 4). */
export function containerKillPath(): 'crash-and-restore' {
  return 'crash-and-restore'
}

/**
 * Flipping between laptop and tablet keeps in-progress work, resizes touch targets and never
 * interrupts a sync session (PLAT-826 rules 1 to 4).
 */
export interface FlipPlan {
  preserveWork: true
  resizeTouchTargets: true
  interruptSync: false
  modality: 'touch-first' | 'pointer-first'
}

export function formFactorFlip(nowTablet: boolean): FlipPlan {
  return {
    preserveWork: true,
    resizeTouchTargets: true,
    interruptSync: false,
    modality: nowTablet ? 'touch-first' : 'pointer-first',
  }
}

/** The container a ChromeOS install runs in (PLAT-827 rules 1 and 3). */
export const CHROMEOS_CONTAINERS = ['arc', 'crostini'] as const
export type ChromeOsContainer = (typeof CHROMEOS_CONTAINERS)[number]

/**
 * mDNS behavior inside the Android container differs per ChromeOS version and is unverified
 * (PLAT-827 rule 1).
 */
export const ARC_MDNS_VERIFIED_PER_VERSION = false

/**
 * A discovery failure inside a container never fails silently: it falls back to the manual
 * detection path (PLAT-827 rule 2).
 */
export function containerDiscoveryFailureOutcome(): 'manual-detection-fallback' {
  return 'manual-detection-fallback'
}

/**
 * Container installs document their discovery differences, and the preferred target records per
 * device class (PLAT-827 rules 3 and 4).
 */
export interface ContainerDiscoveryNote {
  container: ChromeOsContainer
  documented: true
}

export function containerDiscoveryNote(container: ChromeOsContainer): ContainerDiscoveryNote {
  return { container, documented: true }
}

/**
 * Multiple windows of one install share state under the single-instance rules (PLAT-828 rule 3),
 * and the minimum window size follows the adaptive rules (rule 4).
 */
export function chromeOsMultiWindowSharesState(): true {
  return true
}

export function chromeOsMinWindowSizeAdaptive(): true {
  return true
}

/** Input devices ChromeOS adds to the desktop set (PLAT-829). */
export const CHROMEOS_KEYS = ['search', 'launcher'] as const
export type ChromeOsKey = (typeof CHROMEOS_KEYS)[number]

/**
 * Keyboard shortcuts follow desktop conventions, and the search key maps explicitly rather than
 * being absorbed (PLAT-829 rules 1 and 4).
 */
export function chromeOsKeyMapping(key: ChromeOsKey): 'launcher' | 'search-in-app' {
  return key === 'search' ? 'search-in-app' : 'launcher'
}

/** Attaching a keyboard flips the modality (PLAT-829 rule 3, following PLAT-808). */
export function keyboardAttachedModality(attached: boolean): 'pointer-first' | 'touch-first' {
  return attached ? 'pointer-first' : 'touch-first'
}

/** Stylus support follows the stylus rules rather than a ChromeOS-only path (PLAT-829 rule 2). */
export function chromeOsStylusUsesSharedRules(): true {
  return true
}

/** ChromeOS update channels a test device can run (PLAT-831 rule 1). */
export const CHROMEOS_CHANNELS = ['stable', 'beta'] as const
export type ChromeOsChannel = (typeof CHROMEOS_CHANNELS)[number]

/** End-of-life expectations per Chromebook model are unverified (PLAT-831 rule 3). */
export const CHROMEOS_EOL_VERIFIED_PER_MODEL = false

/**
 * An OS update cadence never blocks the app from running (PLAT-831 rule 4). The check is a plain
 * guard so a caller cannot gate startup on a pending channel update.
 */
export function updateCadenceBlocksStartup(): false {
  return false
}

/** File-access contexts on ChromeOS (PLAT-832 rule 1). */
export const CHROMEOS_FILE_CONTEXTS = ['android', 'linux', 'chrome'] as const
export type ChromeOsFileContext = (typeof CHROMEOS_FILE_CONTEXTS)[number]

/**
 * File access rules per context are unverified per ChromeOS version, so the note carries that
 * mark instead of a claim (PLAT-832 rule 1).
 */
export interface FileContextNote {
  context: ChromeOsFileContext
  verified: false
}

export function fileContextNote(context: ChromeOsFileContext): FileContextNote {
  return { context, verified: false }
}

/** Shared folders between contexts revoke access the moment the share is withdrawn (PLAT-832 r3). */
export function sharedFolderRevokedAfterWithdrawal(revoked: boolean): boolean {
  return revoked === true
}

/** External storage follows the shared removable-storage rules (PLAT-832 rule 4, PLAT-740). */
export function externalStorageUsesSharedRules(): true {
  return true
}

/**
 * Sleep and resume keep acknowledged data, lid-close behavior documents per device class, and
 * power behavior records per model in the lab (PLAT-833 rules 1 to 4).
 */
export interface ChromeOsPowerPlan {
  resumeRevalidates: true
  lidCloseDocumentedPerDeviceClass: true
  powerRecordsInLab: true
}

export function chromeOsPowerPlan(): ChromeOsPowerPlan {
  return {
    resumeRevalidates: true,
    lidCloseDocumentedPerDeviceClass: true,
    powerRecordsInLab: true,
  }
}

/**
 * A ChromeOS suspend or virtual desk switch preserves edits and window state (PLAT-887 rules 1
 * and 3).
 */
export function chromeOsSuspendPreservesEdits(): true {
  return true
}

/**
 * Tablet transitions re-layout inside the same size-class rules as every other platform, and
 * container window limits degrade honestly instead of hiding content (PLAT-887 rules 2 and 4).
 */
export function chromeOsTabletRelayout(): 'same-size-classes' {
  return 'same-size-classes'
}

export function containerWindowLimitOutcome(): 'degrade-honestly' {
  return 'degrade-honestly'
}
