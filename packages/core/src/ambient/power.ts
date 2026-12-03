/**
 * Whether an animated scene layer should keep painting right now (AMB-002.4).
 *
 * The scene is decorative, so the only thing that matters here is not spending
 * frames the user cannot see or cannot afford: a hidden tab, or a device on a
 * low battery that is not charging. Anything the browser does not expose is
 * treated as "keep painting" rather than guessed at, so a browser without the
 * Battery API behaves exactly as it did before.
 */
export const SCENE_LOW_BATTERY_LEVEL = 0.2

export type ScenePauseReason = 'tab-hidden' | 'low-battery'

export interface ScenePowerInput {
  /** True while the document is visible (document.visibilityState !== 'hidden'). */
  tabVisible: boolean
  /** navigator.getBattery().level, 0..1, when the browser exposes it. */
  batteryLevel?: number | null
  /** navigator.getBattery().charging, when the browser exposes it. */
  charging?: boolean | null
}

export interface ScenePowerState {
  paused: boolean
  reason: ScenePauseReason | null
}

/** A hidden tab always wins: it is the cheapest thing to stop and the least visible. */
export function scenePowerState(input: ScenePowerInput): ScenePowerState {
  if (!input.tabVisible) return { paused: true, reason: 'tab-hidden' }
  const level = input.batteryLevel
  const known = typeof level === 'number' && Number.isFinite(level)
  if (known && input.charging !== true && (level as number) <= SCENE_LOW_BATTERY_LEVEL) {
    return { paused: true, reason: 'low-battery' }
  }
  return { paused: false, reason: null }
}
