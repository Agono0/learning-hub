/**
 * Max Focus battery auto-unlock (M2-19) — the pure gate behind the native
 * battery monitors (Rust on Windows, the OS battery broadcast on Android).
 *
 * Safety over stubbornness: a device about to die must not burn its last
 * minutes on a locked screen — when the battery drops to the threshold on
 * battery power, the session force-unlocks with reason `battery` (an
 * {@link SessionUnlockReason} from the M2-01 machine — callers pass the
 * verdict to `forceUnlockSession(session, clock, 'battery')`, which logs the
 * exit). Charging devices NEVER unlock early: plugged-in sessions run to
 * their planned end or the hard cap (which `advanceSession` already enforces
 * via `hardCapAtMs`, reason `timer`).
 *
 * Pure + runtime-neutral (core rule): the native layers own the real readings
 * (Windows `GetSystemPowerStatus`, Android `ACTION_BATTERY_CHANGED`) and this
 * module owns the decision.
 */
/**
 * Battery percentage at or below which a battery-powered session force-unlocks.
 * 15% ≈ "minutes left" on most hardware; deliberately generous to safety.
 */
export const DEFAULT_BATTERY_UNLOCK_THRESHOLD = 15

/** One battery reading from the native monitor (percent 0-100 + power state). */
export interface BatteryStatus {
  /** Battery percentage, 0-100 (rounded by the native reader). */
  levelPct: number
  /** True when the device is plugged in (AC or USB). */
  pluggedIn: boolean
}

/**
 * The bounds `batteryStatusSchema` enforced, kept as a predicate: a whole
 * percentage inside 0-100 and a real boolean. A reading that fails is junk from
 * a sensor, which is why the caller treats it as "no decision" rather than an
 * error.
 */
function isBatteryStatus(value: BatteryStatus): boolean {
  return (
    Number.isInteger(value.levelPct) &&
    value.levelPct >= 0 &&
    value.levelPct <= 100 &&
    typeof value.pluggedIn === 'boolean'
  )
}

/**
 * The M2-19 decision: should the running session force-unlock on battery?
 *
 * True exactly when the device is NOT plugged in AND the level is at or below
 * `thresholdPct` (default {@link DEFAULT_BATTERY_UNLOCK_THRESHOLD}). Total and
 * defensive: junk readings (NaN, out-of-range, non-finite) return `false` —
 * a broken sensor must never end a session, and the monitors report raw
 * values through {@link batteryStatusSchema} before reaching this gate.
 */
export function shouldAutoUnlockBattery(
  levelPct: number,
  pluggedIn: boolean,
  thresholdPct: number = DEFAULT_BATTERY_UNLOCK_THRESHOLD,
): boolean {
  if (!isBatteryStatus({ levelPct, pluggedIn })) return false
  if (typeof thresholdPct !== 'number' || !Number.isFinite(thresholdPct) || thresholdPct < 0) {
    return false
  }
  return !pluggedIn && levelPct <= thresholdPct
}
