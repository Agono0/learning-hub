/**
 * @file index.ts
 * @description Large-screen, web-storage, developer and automation rules (spec 25,
 * PLAT-370..373, PLAT-400..402, PLAT-410..412, PLAT-420..422).
 *
 * Pure, no I/O. Layout follows breakpoints, never form-factor assumptions (PLAT-370);
 * quota pressure pauses caching, never user data (PLAT-400 rule 3); locked apps refuse
 * automation writes (PLAT-420 rule 3).
 */

/** Layout breakpoints in logical pixels (PLAT-370 rule 1, PLAT-372 rule 1, proposals). */
export const TWO_PANE_MIN_WIDTH = 840
export const THREE_PANE_MIN_WIDTH = 1280

export type PaneLayout = 'single' | 'two-pane' | 'three-pane'

export function paneLayout(widthLogicalPx: number): PaneLayout {
  if (widthLogicalPx >= THREE_PANE_MIN_WIDTH) return 'three-pane'
  if (widthLogicalPx >= TWO_PANE_MIN_WIDTH) return 'two-pane'
  return 'single'
}

/** Foldable posture changes and rotation never lose state (PLAT-370 rule 2, PLAT-373 rule 3). */
export function postureChangeLosesState(): false {
  return false
}

/** The two-pane layout mirrors fully in RTL (PLAT-370 rule 3). */
export function rtlMirrorsPanes(): true {
  return true
}

/** No layout assumes a hinge position; no center-critical actions at the fold (PLAT-370 rule 4). */
export function hingeAssumed(): false {
  return false
}

/** iPad scenes restore independently (PLAT-371 rule 3). */
export function sceneRestorationScope(): 'per-scene' {
  return 'per-scene'
}

/** Breakpoint changes are instant; no animated thrash during drags (PLAT-372 rule 4). */
export function breakpointChangeAnimated(): false {
  return false
}

/** Orientation: phones portrait-primary, landscape never forced; the QR screen locks portrait (PLAT-373). */
export function landscapeForced(): false {
  return false
}

export function qrScreenOrientation(): 'portrait-locked' {
  return 'portrait-locked'
}

/** Show remaining space in settings under 10 percent of quota (PLAT-400 rule 1, proposal). */
export const QUOTA_WARNING_RATIO = 0.1

/** Approaching quota pauses non-essential caching first, never user data (PLAT-400 rule 3). */
export function quotaPressurePauses(): readonly ['thumbnails', 'offline-media'] {
  return ['thumbnails', 'offline-media']
}

export function quotaPressureTouchesUserData(): false {
  return false
}

/** Persistence is requested only after real data exists, never on first visit or in private mode (PLAT-401). */
export function persistenceRequested(hasRealData: boolean, privateMode: boolean): boolean {
  return hasRealData && !privateMode
}

/** Eviction risk states shown in settings (PLAT-401 rule 4). */
export const EVICTION_STATES = ['persistent', 'best-effort', 'session-only'] as const

/** Multi-tab writes go through one leader; sync runs from the leader only (PLAT-402). */
export const TAB_LEADERSHIP_HANDOVER_MS = 2000

export function followerTabWrites(): false {
  return false
}

export function syncRunsFromLeaderOnly(): true {
  return true
}

/** Release-build debug access is UI inspection only, behind a hidden gesture (PLAT-410). */
export const DEBUG_GATE_GESTURE_TAPS = 7

export function releaseDebugEnablesHarness(): false {
  return false
}

export function debugGateResetsOnSignOut(): true {
  return true
}

/** Verbose logging auto-disables after 30 minutes and keeps every redaction rule (PLAT-411). */
export const VERBOSE_LOGGING_TTL_MS = 30 * 60 * 1000

export function verboseAddsContent(): false {
  return false
}

/** Stable builds never show the beta feedback action (PLAT-412 rule 3). */
export function betaFeedbackVisible(channel: 'beta' | 'stable'): boolean {
  return channel === 'beta'
}

/** Automation intents: three actions mirroring the CLI; confirmations carry counts only (PLAT-420). */
export const AUTOMATION_INTENTS = ['add-item', 'due-today', 'search'] as const

export function intentReturnsContent(): false {
  return false
}

/** Locked apps refuse intent writes and open to unlock (PLAT-420 rule 3, PLAT-421 rule 3). */
export function intentWriteWhileLocked(): 'refuse-open-unlock' {
  return 'refuse-open-unlock'
}

/** Intent extras validate as untrusted input (PLAT-421 rule 2). */
export function intentExtrasTrusted(): false {
  return false
}

/** No broadcast receivers for automation in v1 (PLAT-421 rule 4). */
export function automationBroadcastReceivers(): readonly string[] {
  return []
}

/** The URL scheme never accepts write actions; native bridges are out of scope (PLAT-422). */
export function urlSchemeAcceptsWrites(): false {
  return false
}

/** Automation never queues past a lock (PLAT-422 rule 4). */
export function automationQueuesPastLock(): false {
  return false
}
