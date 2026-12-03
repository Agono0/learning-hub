/**
 * @file index.ts
 * @description Window and shell rules (spec 25, PLAT-240..243, PLAT-562..569).
 *
 * Pure, no I/O. Window state persists per device (PLAT-240 rule 1) and an off-screen saved
 * position always falls back to a visible window (rule 2); the desktop app is single-instance
 * (PLAT-241 rule 1) and closing the window quits by default (PLAT-242 rule 2).
 */

/** Saved window geometry, per device (PLAT-240 rule 1). */
export interface WindowGeometry {
  x: number
  y: number
  width: number
  height: number
}

export interface DisplayBounds {
  x: number
  y: number
  width: number
  height: number
}

/**
 * Validates saved geometry against current displays before restore (PLAT-562 rule 2): any
 * position not visible on a connected display falls back to centered on the primary display
 * (PLAT-240 rule 2). The app never opens invisible.
 */
export function restoreGeometry(
  saved: WindowGeometry | null,
  displays: DisplayBounds[],
): WindowGeometry {
  const width = saved?.width ?? 1200
  const height = saved?.height ?? 800
  if (saved) {
    const visible = displays.some(
      (d) =>
        saved.x < d.x + d.width &&
        saved.x + width > d.x &&
        saved.y < d.y + d.height &&
        saved.y + height > d.y,
    )
    if (visible) return { ...saved, width, height }
  }
  const primary = displays[0] ?? { x: 0, y: 0, width: 1920, height: 1080 }
  return {
    x: primary.x + Math.max(0, Math.round((primary.width - width) / 2)),
    y: primary.y + Math.max(0, Math.round((primary.height - height) / 2)),
    width,
    height,
  }
}

/** Window-state save throttle during drags (PLAT-240 rule 4, proposal). */
export const WINDOW_STATE_SAVE_THROTTLE_MS = 2000

/**
 * A fullscreen state saved on a now-disconnected display exits fullscreen on restore
 * (PLAT-562 rule 3).
 */
export function restoreWindowMode(
  savedMode: 'normal' | 'maximized' | 'fullscreen',
  savedDisplayConnected: boolean,
): 'normal' | 'maximized' | 'fullscreen' {
  if (savedMode === 'fullscreen' && !savedDisplayConnected) return 'normal'
  return savedMode
}

/**
 * Second launch behavior (PLAT-241): single-instance focuses the running window and forwards
 * deep links (rule 1); a link at a locked instance queues until unlock (rule 2); a stale
 * marker after a crash starts fresh and logs recovery (rule 4).
 */
export type SecondLaunchAction = 'focus-and-forward' | 'queue-until-unlock' | 'start-fresh'

export function secondLaunch(
  instanceState: 'running-unlocked' | 'running-locked' | 'stale-marker',
): SecondLaunchAction {
  switch (instanceState) {
    case 'running-unlocked':
      return 'focus-and-forward'
    case 'running-locked':
      return 'queue-until-unlock'
    default:
      return 'start-fresh'
  }
}

/**
 * Close behavior (PLAT-242 rule 2): keeps running in the tray only when the user enabled it;
 * default is quit on close.
 */
export function closeAction(keepRunningInBackground: boolean): 'keep-in-tray' | 'quit' {
  return keepRunningInBackground ? 'keep-in-tray' : 'quit'
}

/** Tray quick actions (PLAT-242 rule 1, proposal set). */
export const TRAY_ACTIONS = ['open', 'sync-now', 'lock', 'quit'] as const

/** Linux without a tray protocol degrades silently (PLAT-242 rule 4). */
export function trayAvailable(trayProtocol: boolean): boolean {
  return trayProtocol
}

/**
 * v1 is single-window; secondary windows are transient sheets owned by the main window
 * (PLAT-243 rule 1) that never outlive their parent (rule 2).
 */
export type SecondaryWindowKind = 'sheet'

export function secondaryWindowAllowed(): SecondaryWindowKind {
  return 'sheet'
}

export function sheetOutlivesParent(): false {
  return false
}

/** Display sleep pauses rendering; wake never flashes stale frames (PLAT-564 rules 1 and 3). */
export type SleepRendering = 'pause-rendering' | 'keep-rendering'

export function onDisplaySleep(): SleepRendering {
  return 'pause-rendering'
}

export function wakePresentsStaleFrame(): false {
  return false
}

/** The app never requests video or call keep-awake itself (PLAT-564 rule 4). */
export function requestsKeepAwake(): false {
  return false
}

/**
 * Esc during fullscreen exits it only when no modal consumes it first (PLAT-565 rule 4).
 * Fullscreen transitions preserve scroll and selection (rule 1).
 */
export function escInFullscreen(modalOpen: boolean): 'consume' | 'exit-fullscreen' {
  return modalOpen ? 'consume' : 'exit-fullscreen'
}

/** OS tiling below the minimum size clips with scroll, never crashes (PLAT-567 rule 3). */
export function belowMinimumSizeMode(): 'clip-with-scroll' {
  return 'clip-with-scroll'
}

/** Restore from minimize returns the exact prior state (PLAT-568 rule 1). */
export function minimizeRestoreFidelity(): 'exact-state' {
  return 'exact-state'
}

/**
 * All windows share one vault state within one frame (PLAT-569 rule 1); scroll and selection
 * stay per window (rule 3); closing one window never closes others (rule 2).
 */
export function vaultStateScope(): 'shared' {
  return 'shared'
}

export function scrollStateScope(): 'per-window' {
  return 'per-window'
}
