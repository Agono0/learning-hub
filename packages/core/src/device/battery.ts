/**
 * @file battery.ts
 * @description What the app stops doing on a low battery (spec 16.17 BTH-002).
 *
 * A phone at nine percent and unplugged is a phone about to die, and the work it dies in the middle of
 * is usually the reader's, not the app's. So the app gives up the work nobody is waiting for, says so
 * once, and keeps everything the reader is actually doing.
 *
 * This module is the decision and the two lists: what pauses and what never pauses. It never turns a
 * feature off for good, and the reader can always resume the paused work.
 */

/** Below this percentage, unplugged, the app reduces its background work (rule 1). */
export const LOW_BATTERY_THRESHOLD = 15

/** The threshold is a proposal in the spec, so it is bounded: not below 10, not above 30 (rule 1). */
export const THRESHOLD_MIN = 10
export const THRESHOLD_MAX = 30

/** The work that pauses on a low battery (rule 2). None of it is something the reader is waiting on. */
export const PAUSED_ON_LOW_BATTERY: readonly string[] = [
  'background_sync',
  'prefetch',
  'thumbnail_generation',
  'widget_refresh',
]

/** The work that never pauses, including offline use (rule 3). */
export const ALWAYS_WORKS: readonly string[] = ['reading', 'ink', 'capture', 'review', 'offline']

/** Keeps a chosen threshold inside the bounds the spec allows. */
export function clampThreshold(value: number): number {
  return Math.min(THRESHOLD_MAX, Math.max(THRESHOLD_MIN, Math.round(value)))
}

/** Why the app is, or is not, reducing background work. */
export type BatteryReason = 'unknown' | 'charging' | 'ok' | 'low'

export interface BatteryRule {
  /** True when background work pauses. */
  reduced: boolean
  /** Why, so the settings line can say something true instead of "low battery" for every case. */
  reason: BatteryReason
  /** The work that pauses, empty when nothing does. */
  paused: readonly string[]
  /** True when the reader can resume the paused work anyway (rule 4). */
  resumable: boolean
}

/**
 * The rule for a reading (rules 1 to 4).
 *
 * An unknown level reduces nothing: a platform that will not say how full the battery is must not make
 * the app behave as though it is empty.
 */
export function batteryRule(
  reading: { level: number | null; charging: boolean | null },
  threshold: number = LOW_BATTERY_THRESHOLD,
): BatteryRule {
  if (reading.level === null || reading.charging === null) {
    return { reduced: false, reason: 'unknown', paused: [], resumable: true }
  }
  if (reading.charging) return { reduced: false, reason: 'charging', paused: [], resumable: true }
  if (reading.level > clampThreshold(threshold)) {
    return { reduced: false, reason: 'ok', paused: [], resumable: true }
  }
  return { reduced: true, reason: 'low', paused: PAUSED_ON_LOW_BATTERY, resumable: true }
}

/** True when a piece of work keeps working whatever the battery says (rule 3). */
export function keepsWorkingWhileLow(work: string): boolean {
  return ALWAYS_WORKS.includes(work)
}
