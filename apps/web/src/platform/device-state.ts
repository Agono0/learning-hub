/**
 * @file apps/web/src/platform/device-state.ts
 * @description The device state the app is allowed to read, and when (spec 16.17 BTH-001).
 *
 * Battery level, charging state and thermal pressure are the three readings that let the app defer
 * work before the operating system kills it. They are also the readings a platform may simply not
 * expose, and the ones a reader would be right to be suspicious about: a battery percentage that ends
 * up in a payload is a fingerprint.
 *
 * So the rules live here: unknown is a value of its own rather than zero, a platform without an API
 * skips every rule that depends on it instead of guessing, the state is read at most once a minute and
 * on foreground, the values are held in memory only, and a reading that fails changes nothing at all.
 */

/** Thermal pressure, where the platform reports it. `unknown` is a real answer, not a low one. */
export type ThermalState = 'unknown' | 'nominal' | 'fair' | 'serious' | 'critical'

/** What one reading gives. A null inside means that particular value is not exposed here. */
export interface DeviceState {
  /** Battery level as a percentage, or null when the platform does not expose it. */
  level: number | null
  /** Whether the device is charging, or null when the platform does not say. */
  charging: boolean | null
  thermal: ThermalState
}

/** The reading for a platform that exposes nothing, which is what every rule treats as unknown. */
export const UNKNOWN_DEVICE_STATE: DeviceState = { level: null, charging: null, thermal: 'unknown' }

/** The shortest interval between two readings (rule 3). */
export const DEVICE_STATE_MIN_INTERVAL_MS = 60_000

/** These values are held in memory only, never stored (rule 4). */
export const DEVICE_STATE_PERSISTED = false

/** These values are never sent anywhere, including diagnostics (rule 4). */
export const DEVICE_STATE_SENT = false

/**
 * Whether a reading may be taken now (rule 3): on foreground, or when the last reading is old enough.
 * A missing last reading is always a reason to read.
 */
export function shouldReadDeviceState(
  lastReadMs: number | null,
  nowMs: number,
  foreground: boolean,
  intervalMs: number = DEVICE_STATE_MIN_INTERVAL_MS,
): boolean {
  if (foreground) return true
  if (lastReadMs === null) return true
  return nowMs - lastReadMs >= intervalMs
}

/** True when a value is unknown, which means every rule that depends on it is skipped (rule 2). */
export function isUnknown(value: number | boolean | null): boolean {
  return value === null || value === undefined
}

/**
 * A failed reading leaves the previous state in place (rule 5): the app falls back to normal behaviour
 * rather than to a guess, and no feature is turned off because one read did not come back.
 */
export function mergeReading(previous: DeviceState, reading: DeviceState | null): DeviceState {
  return reading ?? previous
}

/** True when at least one rule is acting on this state, which is the only time it is shown (rule 6). */
export function showsDeviceLine(state: DeviceState): boolean {
  return (
    (state.level !== null && state.level <= 15 && state.charging === false) ||
    state.thermal === 'serious' ||
    state.thermal === 'critical'
  )
}
