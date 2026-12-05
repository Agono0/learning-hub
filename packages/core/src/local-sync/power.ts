/**
 * Battery and thermal rules for sessions (spec 26-local-sync LSYN-013 rules 1 to 4).
 *
 * A long sync on a phone in a bag is a real way to cook a battery, so the session respects device
 * health instead of pushing through: it pauses at a low battery unless the user overrode that, and
 * an OS thermal or battery-saver signal pauses discovery first and sessions second. Merges are
 * atomic (LSYN-006 rule 6), so a pause never leaves a half-merge behind, and a paused session
 * resumes by itself when the condition clears or fails as abandoned after the stale window.
 *
 * The rules are pure; the platform bridge feeds battery level and OS signals in.
 */

/** Sessions pause at this battery level unless the user overrode it (rule 1, proposal). */
export const SESSION_PAUSE_BATTERY_PERCENT = 10

/** Auto-sync already gates at this level (LSYN-005); kept here so one file owns the numbers. */
export const AUTO_SYNC_BATTERY_PERCENT = 20

/** What the device is reporting right now. */
export interface DeviceConditions {
  /** Battery percentage, 0 to 100, or null when the platform cannot say. */
  batteryPercent?: number | null
  /** True while the OS reports a battery-saver mode. */
  batterySaver?: boolean
  /** True while the OS reports thermal pressure. */
  thermalPressure?: boolean
  /** The user explicitly allowed syncing on low battery. */
  lowBatteryOverride?: boolean
}

export type PauseReason = 'battery_low' | 'battery_saver' | 'thermal_pressure' | 'none'

export interface ConditionDecision {
  /** What to do with the discovery layer first, then the session (rule 2). */
  pauseDiscovery: boolean
  pauseSession: boolean
  reason: PauseReason
  /** True when the pause is the user's own override being respected, i.e. not a pause at all. */
  overrideApplied: boolean
}

/**
 * Decides what the OS conditions mean (rules 1 and 2). Thermal pressure and battery saver both
 * pause discovery and the session; a low battery pauses the session only, and only below the
 * threshold and without the user's override.
 */
export function conditionDecision(conditions: DeviceConditions): ConditionDecision {
  if (conditions.thermalPressure) {
    return {
      pauseDiscovery: true,
      pauseSession: true,
      reason: 'thermal_pressure',
      overrideApplied: false,
    }
  }
  if (conditions.batterySaver) {
    return {
      pauseDiscovery: true,
      pauseSession: true,
      reason: 'battery_saver',
      overrideApplied: false,
    }
  }
  const percent = conditions.batteryPercent
  if (percent !== null && percent !== undefined && percent <= SESSION_PAUSE_BATTERY_PERCENT) {
    if (conditions.lowBatteryOverride) {
      return {
        pauseDiscovery: false,
        pauseSession: false,
        reason: 'none',
        overrideApplied: true,
      }
    }
    return {
      pauseDiscovery: false,
      pauseSession: true,
      reason: 'battery_low',
      overrideApplied: false,
    }
  }
  return { pauseDiscovery: false, pauseSession: false, reason: 'none', overrideApplied: false }
}

/** Transport budgets are strictest where radio time dominates (rule 3). */
export const TRANSPORT_SESSION_BUDGETS = {
  ble: 0.25,
  wifi_direct: 0.5,
  lan: 1,
} as const

export type TransportKind = keyof typeof TRANSPORT_SESSION_BUDGETS

/**
 * The share of the normal session budget a transport may use (rule 3). BLE gets a quarter because
 * its radio time costs the most; LAN gets the full budget.
 */
export function transportBudgetShare(transport: TransportKind): number {
  return TRANSPORT_SESSION_BUDGETS[transport]
}

export type ResumeOutcome = 'resume' | 'stay_paused' | 'abandoned'

/**
 * What happens to a paused session (rule 4): resume once the condition clears, stay paused while
 * it holds, and fail as abandoned once the stale window has passed.
 */
export function pausedSessionOutcome(input: {
  conditions: DeviceConditions
  /** How long the session has been paused. */
  pausedForMs: number
  /** The stale window from LSYN-004. */
  staleAfterMs: number
}): ResumeOutcome {
  const decision = conditionDecision(input.conditions)
  const paused = decision.pauseSession || decision.pauseDiscovery
  if (paused) {
    return input.pausedForMs >= input.staleAfterMs ? 'abandoned' : 'stay_paused'
  }
  return 'resume'
}
