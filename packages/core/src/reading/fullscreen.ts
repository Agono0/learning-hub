/**
 * Full screen reading (spec 18/42 PTN-007).
 *
 * The chrome goes away so the text has the whole screen, and the way out is always reachable: a control that
 * appears on tap, and Escape from the keyboard. The reader keeps its place, and a screen reader keeps its way
 * back to the controls, so hiding the chrome never traps anyone.
 */

export interface FullscreenState {
  active: boolean
  /** True when the exit control is showing because the reader tapped. */
  exitVisible: boolean
}

export const FULLSCREEN_OFF: FullscreenState = { active: false, exitVisible: false }

/** Entering full screen starts with the exit control hidden until a tap. */
export function enterFullscreen(): FullscreenState {
  return { active: true, exitVisible: false }
}

export function exitFullscreen(): FullscreenState {
  return FULLSCREEN_OFF
}

/** A tap shows the exit control; a second tap hides it again. */
export function toggleExitControl(state: FullscreenState): FullscreenState {
  if (!state.active) return state
  return { ...state, exitVisible: !state.exitVisible }
}

/** What a key does while the reader is full screen. Escape always leaves. */
export function fullscreenKey(
  key: string,
  state: FullscreenState,
): { state: FullscreenState; handled: boolean } {
  if (key === 'Escape' && state.active) return { state: exitFullscreen(), handled: true }
  return { state, handled: false }
}

/** The padding the reading surface needs, from the safe-area insets the platform reports. */
export function safeAreaPadding(insets: {
  top: number
  right: number
  bottom: number
  left: number
}): {
  paddingTop: number
  paddingRight: number
  paddingBottom: number
  paddingLeft: number
} {
  const clamp = (n: number) => (Number.isFinite(n) && n > 0 ? Math.round(n) : 0)
  return {
    paddingTop: clamp(insets.top),
    paddingRight: clamp(insets.right),
    paddingBottom: clamp(insets.bottom),
    paddingLeft: clamp(insets.left),
  }
}

/** True when the chrome is hidden, which is when the controls must stay reachable another way. */
export function chromeHidden(state: FullscreenState): boolean {
  return state.active && !state.exitVisible
}

export const FULLSCREEN_EXIT_KEY = 'l6.reader.fullscreen.exit'
