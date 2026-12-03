/**
 * @file thermal.ts
 * @description What the app drops when the device is hot (spec 16.17 BTH-003).
 *
 * A device under thermal pressure is being throttled by the operating system, and an app that keeps
 * asking for full frames makes the throttling worse for everything, including the reading the person is
 * trying to do. The honest response is to render less, not to pretend the device is fine.
 *
 * This module is the rule. It does not render anything: it says which path to take, and the surfaces
 * that draw take it.
 */

/** Thermal pressure as the platform reports it, with `unknown` for a platform that does not. */
export type ThermalState = 'unknown' | 'nominal' | 'fair' | 'serious' | 'critical'

export interface ThermalRule {
  /** True when the app should draw the simplified path rather than the full one (rule 2). */
  simplified: boolean
  /** The work that pauses at this level, empty when none does. */
  paused: readonly string[]
  /** True when the app should tell the reader once that it is running lighter (rule 4). */
  saysSo: boolean
}

/** The work that pauses under serious pressure (rule 2). */
export const PAUSED_UNDER_PRESSURE: readonly string[] = [
  'ink_animation',
  'page_transitions',
  'thumbnail_generation',
  'background_sync',
]

/**
 * The rule for a thermal state (rules 1 to 4).
 *
 * `unknown` and `nominal` both draw the full path, for different reasons: one because the platform did
 * not say, the other because the device is fine. `fair` starts the simplified path, because that is the
 * first level at which the operating system is already throttling.
 */
export function thermalRule(state: ThermalState): ThermalRule {
  switch (state) {
    case 'unknown':
    case 'nominal':
      return { simplified: false, paused: [], saysSo: false }
    case 'fair':
      return { simplified: true, paused: [], saysSo: false }
    case 'serious':
      return { simplified: true, paused: PAUSED_UNDER_PRESSURE, saysSo: true }
    case 'critical':
      return { simplified: true, paused: PAUSED_UNDER_PRESSURE, saysSo: true }
  }
}

/** True when the state is one where the app has to draw less (rule 2). */
export function needsSimplifiedRender(state: ThermalState): boolean {
  return thermalRule(state).simplified
}
