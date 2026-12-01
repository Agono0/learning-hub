/**
 * Ending a session from another surface (spec 08 file 16, AMB-1603). The end
 * lands everywhere at once, the wrap up appears once, and a focus lock cannot
 * be bypassed from a tray icon.
 */

export type EndSurface = 'chip' | 'tray' | 'mini-window' | 'second-device'

/** Rule 1: the end reaches every surface within this window. */
export const PROPAGATION_SECONDS = 2

/** Rule 4: two steps from the tray, one from the chip. */
export function endSteps(surface: EndSurface): 1 | 2 {
  return surface === 'tray' ? 2 : 1
}

/**
 * Rule 1, rule 2 and rule 3: where the wrap up shows. A second device leaves it
 * on the device that started the session; a tray end with no window visible
 * becomes a notification that links back to it.
 */
export function wrapUpSurface(
  surface: EndSurface,
  windowVisible: boolean,
): 'active-window' | 'notification' | 'origin-device' {
  if (surface === 'second-device') return 'origin-device'
  if (surface === 'tray' && !windowVisible) return 'notification'
  return 'active-window'
}

/** Rule 7: ending twice from two surfaces is idempotent, so at most one wrap up is shown. */
export function wrapUpCount(ends: number): number {
  return Math.min(Math.max(ends, 0), 1)
}

/** Rule 5: a locked session ends only through the lock's own exit path. */
export function lockBypass(surface: EndSurface, lockActive: boolean): 'lock-exit-path' | 'direct' {
  return lockActive ? 'lock-exit-path' : 'direct'
}

/** Rule 6: the wrap up is stored with the session, so a later open still shows it once. */
export function wrapUpStoredWithSession(): true {
  return true
}
