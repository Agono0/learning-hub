/**
 * @file index.ts
 * @description Desktop platform rules (spec 25, PLAT-040..049 Windows, PLAT-060..065 macOS/Linux).
 *
 * Pure, no I/O. Installs are per-user with no admin prompts (PLAT-040 rules 1 and 5);
 * uninstall leaves user data unless the user chooses removal (rule 4); hardening restores
 * are structural, not best-effort (PLAT-046 rule 3).
 */

/** Windows installer: per-user NSIS, never machine-wide, never admin (PLAT-040). */
export function windowsInstallMode(): 'current-user' {
  return 'current-user'
}

export function uninstallKeepsUserDataByDefault(): true {
  return true
}

/** Signature failure refuses the update; there is no unsigned fallback (PLAT-041 rule 4). */
export function unsignedUpdateFallback(): false {
  return false
}

/** The shell updater and web-asset slot updates never race (PLAT-041 rule 5). */
export function updatePathsCoordinate(): true {
  return true
}

/** Window state is per device and never syncs (PLAT-042 rule 4). */
export function windowStateSyncs(): false {
  return false
}

/** Idle read failure reports unavailable with idle_ms 0, never a guessed duration (PLAT-043 rule 4). */
export interface IdleRead {
  available: boolean
  idleMs: number
}

export function idleReadFailure(): IdleRead {
  return { available: false, idleMs: 0 }
}

/** Tracking never silently absorbs dead time; the user classifies it (PLAT-043 rule 5). */
export function idleTimeSilentlyAbsorbed(): false {
  return false
}

/** Lock windows: apply and release are idempotent; release always runs at session end (PLAT-044). */
export const LOCK_WINDOW_LABEL_PREFIX = 'max-focus-lock'

export function lockReleaseRunsOnErrorPaths(): true {
  return true
}

/** Task Manager hardening: HKCU only, opt-in per session, restored structurally on drop (PLAT-046). */
export function hardeningRegistryScope(): 'hkcu' {
  return 'hkcu'
}

export function hardeningEnabledSilently(): false {
  return false
}

export function hardeningRestoreGuarantee(): 'structural-drop' {
  return 'structural-drop'
}

/** Loopback server: loopback only, constant-time token compare, bounded heads (PLAT-047). */
export const LOOPBACK_PORT = 47615
export const LOOPBACK_MAX_HEAD_BYTES = 8192
export const LOOPBACK_MAX_CONNECTIONS = 16

export function loopbackBindsTo(): 'loopback-only' {
  return 'loopback-only'
}

export function tokenComparison(): 'constant-time' {
  return 'constant-time'
}

/** The pairing token is per device and never synced or exported (PLAT-047 rule 6). */
export function pairingTokenSyncs(): false {
  return false
}

/** Unknown deep-link routes land on home with no error; payloads never execute (PLAT-048). */
export function unknownDeepLinkRoute(): 'home-no-error' {
  return 'home-no-error'
}

export function deepLinkPayloadExecuted(): false {
  return false
}

/** Global hotkeys never fire during another app's exclusive fullscreen (PLAT-049 rule 3). */
export function globalHotkeyInExclusiveFullscreen(): false {
  return false
}

/** Shortcut conflicts with the OS are reported, never silently dropped (PLAT-049 rule 4). */
export function shortcutConflictHandling(): 'report' {
  return 'report'
}

/** macOS: unsigned distribution with documented Gatekeeper steps is the default (PLAT-060 rule 3). */
export function macOsSigningRequired(): false {
  return false
}

/** Close keeps running during a session or sync; Quit always quits (PLAT-061 rule 4). */
export function closeBehavior(sessionOrSyncActive: boolean): 'hide-window' | 'quit' {
  return sessionOrSyncActive ? 'hide-window' : 'quit'
}

export function quitAlwaysQuits(): true {
  return true
}

/** macOS and Linux show the same honest no-enforcement note as iOS (PLAT-064 rule 2). */
export function desktopHardLockClaimed(): false {
  return false
}

/** Linux idle detection reports unavailable and the UI hides the gate (PLAT-063 rule 4). */
export function linuxIdleGate(): 'hidden' {
  return 'hidden'
}
