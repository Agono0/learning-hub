/**
 * @file index.ts
 * @description Desktop shell rules: focus watchdog, macOS local network, notifications, tray,
 *
 * Contract only. No app file reads this: it is a contract for a platform that does
 * not exist yet, and its only reader is `packages/core/tests/`.
 * power and sleep, macOS storage locations, macOS window grouping
 * (spec 25, PLAT-045, PLAT-062, PLAT-065..067, PLAT-163, PLAT-888).
 *
 * Pure, no I/O. The desktop shell is where the OS can take things away: a notification daemon
 * that is missing, a tray that does not exist, a sleep that stops the clock. Every rule here says
 * what the app does when that happens, and none of them invents a capability the OS did not give
 * (PLAT-065 rule 3, PLAT-066 rule 3).
 */

/** The two enforcement layers a focus session has (PLAT-045 rule 1). */
export const FOCUS_ENFORCEMENT_LAYERS = ['extension', 'foreground-watchdog'] as const
export type FocusEnforcementLayer = (typeof FOCUS_ENFORCEMENT_LAYERS)[number]

/**
 * Session commands are compiled on Windows only; every other platform answers status only
 * (PLAT-045 rule 3).
 */
export function focusCommandsAvailable(platform: string): boolean {
  return platform === 'windows'
}

/** Emergency exit and session end always stop the watchdog (PLAT-045 rule 5). */
export function watchdogStopsOn(reason: 'emergency-exit' | 'session-end'): boolean {
  return reason === 'emergency-exit' || reason === 'session-end'
}

/** The allowlist comes from the session configuration, like the Android tiers (PLAT-045 rule 4). */
export function watchdogAllowlistFromSession(
  sessionAllowlist: readonly string[],
): readonly string[] {
  return sessionAllowlist
}

/** Processes macOS lets through local network privilege automatically (PLAT-062 rule 2). */
export const MACOS_AUTO_ALLOWED_PROCESSES = [
  'launchd-daemon',
  'root-process',
  'terminal',
  'ssh',
] as const
export type MacOsProcessKind = (typeof MACOS_AUTO_ALLOWED_PROCESSES)[number]

/**
 * A launchd agent is not on the automatic list, so it needs the user's grant like any other app
 * (PLAT-062 rule 2).
 */
export function macosLocalNetworkAutoAllowed(kind: MacOsProcessKind | 'launchd-agent'): boolean {
  return (MACOS_AUTO_ALLOWED_PROCESSES as readonly string[]).includes(kind)
}

/** The alert names the spawning app, and the choice covers its helpers (PLAT-062 rule 3). */
export function macosPermissionAlertApp(spawningApp: string): { app: string; coversHelpers: true } {
  return { app: spawningApp, coversHelpers: true }
}

/** The multicast entitlement is not required on macOS, unlike iOS (PLAT-062 rule 5). */
export function macosNeedsMulticastEntitlement(): false {
  return false
}

/** Desktop notification states the permission center can show (PLAT-065). */
export const DESKTOP_NOTIFICATION_STATES = ['granted', 'denied', 'system-driven'] as const
export type DesktopNotificationState = (typeof DESKTOP_NOTIFICATION_STATES)[number]

/**
 * macOS permission prompts are system-driven and one-shot, so denial recovers through the
 * settings deep link rather than a second prompt (PLAT-065 rule 2).
 */
export function macosNotificationRecovery(denied: boolean): 'settings-deep-link' | 'none' {
  return denied ? 'settings-deep-link' : 'none'
}

/**
 * A Linux session without a notification daemon degrades reminders to in-app badges and logs a
 * note (PLAT-065 rule 3).
 */
export function linuxNotificationFallback(
  daemonPresent: boolean,
): 'notifications' | 'in-app-badge' {
  return daemonPresent ? 'notifications' : 'in-app-badge'
}

/** Quiet hours and reminder content are shared rules, never re-decided per OS (PLAT-065 rule 4). */
export function quietHoursAreShared(): true {
  return true
}

/** Tray menu entries (PLAT-066 rule 1). */
export const TRAY_MENU_ENTRIES = [
  'open',
  'start-or-end-focus',
  'sync-now',
  'pause-reminders',
  'quit',
] as const
export type TrayMenuEntry = (typeof TRAY_MENU_ENTRIES)[number]

/**
 * The tray icon reflects a focus session or a sync error, and never counts private content in a
 * tooltip on a shared machine (PLAT-066 rule 2).
 */
export type TrayIconState = 'idle' | 'focus-active' | 'sync-error'

export function trayIconState(focusActive: boolean, syncError: boolean): TrayIconState {
  if (syncError) return 'sync-error'
  return focusActive ? 'focus-active' : 'idle'
}

export function trayTooltipShowsCounts(): false {
  return false
}

/**
 * Where a desktop environment has no tray the app works fully without it (PLAT-066 rule 3), and
 * quit from the tray runs the same cleanup path as the window quit (rule 4).
 */
export function trayUnavailableStillWorks(): true {
  return true
}

export function trayQuitUsesWindowPath(): true {
  return true
}

/**
 * On resume the app detects a wall-clock jump and reconciles focus timers by elapsed real time,
 * not by counted ticks (PLAT-067 rule 1).
 */
export function focusElapsedAfterSleep(
  startedAtMs: number,
  resumedAtMs: number,
  ranBeforeSleepMs: number,
): number {
  const wall = resumedAtMs - startedAtMs
  return Math.max(wall, ranBeforeSleepMs, 0)
}

/**
 * Reminders that fell due during sleep fire once in a grouped catch-up, never as a burst
 * (PLAT-067 rule 3).
 */
export function missedRemindersAfterSleep(missed: number): { fires: number; grouped: boolean } {
  const count = Number.isFinite(missed) ? Math.max(0, Math.trunc(missed)) : 0
  return { fires: count === 0 ? 0 : 1, grouped: count > 1 }
}

/** mDNS probing re-runs on wake (PLAT-067 rule 4). */
export function mdnsReprobesOnWake(): true {
  return true
}

/** macOS storage folders the app uses (PLAT-163 rule 1). */
export const MACOS_STORAGE_FOLDERS = ['Application Support', 'Logs', 'Caches'] as const
export type MacOsStorageFolder = (typeof MACOS_STORAGE_FOLDERS)[number]

/**
 * One path layer serves sandboxed (container) and direct-download (home-relative) builds so the
 * rules stay identical (PLAT-163 rule 3).
 */
export function macosPathRoot(sandboxed: boolean): 'container' | 'home-relative' {
  return sandboxed ? 'container' : 'home-relative'
}

/**
 * User content is never excluded from Time Machine; only derived data may be (PLAT-163 rule 2).
 */
export function timeMachineExclusionAllowed(kind: 'user-content' | 'derived'): boolean {
  return kind === 'derived'
}

/** Exports go through the save panel; nothing is written outside entitled locations (rule 4). */
export function macosExportPath(): 'save-panel' {
  return 'save-panel'
}

/**
 * macOS native tabbed windows share state, Mission Control and Spaces moves preserve it,
 * menu-bar-only mode never orphans a hidden window, and fullscreen transitions restore geometry
 * (PLAT-888 rules 1 to 4).
 */
export interface MacOsWindowPlan {
  tabbedWindowsShareState: true
  spacesPreserveState: true
  menuBarOnlyOrphansWindows: false
  fullscreenRestoresGeometry: true
}

export function macosWindowPlan(): MacOsWindowPlan {
  return {
    tabbedWindowsShareState: true,
    spacesPreserveState: true,
    menuBarOnlyOrphansWindows: false,
    fullscreenRestoresGeometry: true,
  }
}
