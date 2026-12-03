/**
 * Standalone (home screen) navigation.
 *
 * A page added to the iOS home screen runs without Safari's chrome: no address
 * bar, no back or forward button, no reload, and no system back button. On iOS
 * 26 every site added to the home screen opens that way by default, whether or
 * not it was designed for it, so anything deeper than the top level needs its
 * own way back. Android keeps the system back gesture; iOS has only the
 * in-scope edge swipe, which a user has to know about.
 *
 * These helpers are pure so the rule can be tested without a device.
 */

/** Where a back control should take the user, or null when it should not render. */
export type BackTarget = 'history' | 'home' | null

export interface BackContext {
  /** Current route, from the router. Null before the first render resolves it. */
  pathname: string | null
  /** Running as an installed app (home screen, standalone display mode). */
  standalone: boolean
  /** There is somewhere in this app to go back to. */
  canGoBack: boolean
}

/**
 * A browser tab already has a back button, so the control stays out of its way.
 * In a standalone window it appears on every screen except the top level, and a
 * cold launch straight onto a deep link (no history) goes home instead of
 * leaving the user with a dead end.
 */
export function backTarget(ctx: BackContext): BackTarget {
  if (!ctx.standalone) return null
  if (ctx.canGoBack) return 'history'
  return ctx.pathname === null || ctx.pathname === '/' ? null : 'home'
}

/**
 * True when this window is an installed app rather than a browser tab. iOS
 * exposes `navigator.standalone`; every platform exposes the display-mode media
 * query, which also covers Android's installed web apps.
 */
export function isStandalone(win: Window): boolean {
  const nav = win.navigator as Navigator & { standalone?: boolean }
  if (nav.standalone === true) return true
  return (
    typeof win.matchMedia === 'function' && win.matchMedia('(display-mode: standalone)').matches
  )
}

/**
 * Whether this window has an entry to go back to. The Navigation API knows
 * whether going back stays inside the app, which `history.length` does not (a
 * cold launch onto a deep link can still report more than one entry).
 */
export function canGoBack(win: Window): boolean {
  const nav = (win as Window & { navigation?: { canGoBack?: boolean } }).navigation
  if (nav && typeof nav.canGoBack === 'boolean') return nav.canGoBack
  return win.history.length > 1
}
