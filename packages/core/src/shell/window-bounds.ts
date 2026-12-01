/**
 * Window bounds per monitor and one timer across windows (AMB-1005).
 *
 * Bounds are stored per monitor identity so unplugging a monitor never loses the
 * other monitor's layout, and they stay local because monitor setups differ per
 * device. A window whose monitor is gone opens on the primary monitor at the
 * default size. Two windows never run two timers: the second joins the running
 * session, and a focus lock applies only to the window that started it.
 */

export const MIN_WINDOW = { width: 320, height: 240 } as const
export const DEFAULT_WINDOW = { width: 960, height: 640 } as const

export interface Monitor {
  id: string
  primary?: boolean
}

export interface WindowBounds {
  monitorId: string
  width: number
  height: number
  x?: number
  y?: number
}

export type BoundsMap = Record<string, WindowBounds>

/** Placement is local only and never synced (rule 7). */
export function placementIsLocal(): true {
  return true
}

/** Saves one window's bounds under its monitor, floored at the minimum size. */
export function saveBounds(map: BoundsMap, bounds: WindowBounds): BoundsMap {
  return {
    ...map,
    [bounds.monitorId]: {
      ...bounds,
      width: Math.max(MIN_WINDOW.width, Math.round(bounds.width)),
      height: Math.max(MIN_WINDOW.height, Math.round(bounds.height)),
    },
  }
}

/** Bounds for a monitor, falling back to the primary monitor at default size (rule 4). */
export function resolveBounds(
  map: BoundsMap,
  monitorId: string,
  monitors: readonly Monitor[],
): WindowBounds {
  const saved = map[monitorId]
  const exists = monitors.some((m) => m.id === monitorId)
  if (saved && exists) return saved
  const primary = monitors.find((m) => m.primary) ?? monitors[0]
  return {
    monitorId: primary?.id ?? 'primary',
    width: DEFAULT_WINDOW.width,
    height: DEFAULT_WINDOW.height,
  }
}

/** The ambient view opens where it last opened, or asks when there is a choice (rule 2). */
export function ambientTargetMonitor(
  lastUsedMonitorId: string | null,
  monitors: readonly Monitor[],
): { monitorId: string | null; ask: boolean } {
  if (lastUsedMonitorId && monitors.some((m) => m.id === lastUsedMonitorId)) {
    return { monitorId: lastUsedMonitorId, ask: false }
  }
  if (monitors.length > 1) return { monitorId: null, ask: true }
  return { monitorId: monitors[0]?.id ?? null, ask: false }
}

/** One timer owns the session; a second window joins it (rule 3). */
export function joinSession(
  ownerWindowId: string | null,
  windowId: string,
): { owner: string; role: 'owner' | 'joined' } {
  if (ownerWindowId === null) return { owner: windowId, role: 'owner' }
  return { owner: ownerWindowId, role: ownerWindowId === windowId ? 'owner' : 'joined' }
}

/** A focus lock belongs to the window that started it (rule 5). */
export function lockViewFor(startedByWindowId: string, windowId: string): 'locked' | 'read-only' {
  return startedByWindowId === windowId ? 'locked' : 'read-only'
}

/** Closing the last window ends the session only after the quit prompt (rule 6). */
export function closingLastWindow(): 'quit-prompt' {
  return 'quit-prompt'
}
