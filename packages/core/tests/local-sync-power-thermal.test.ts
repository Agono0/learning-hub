/** Spec 26 LSYN-013: battery and thermal rules for sessions. */
import { describe, expect, it } from 'vitest'
import {
  AUTO_SYNC_BATTERY_PERCENT,
  SESSION_PAUSE_BATTERY_PERCENT,
  conditionDecision,
  pausedSessionOutcome,
  transportBudgetShare,
} from '../src/local-sync/power'

describe('low battery (rule 1)', () => {
  it('pauses the session at the threshold, without pausing discovery', () => {
    expect(conditionDecision({ batteryPercent: SESSION_PAUSE_BATTERY_PERCENT })).toEqual({
      pauseDiscovery: false,
      pauseSession: true,
      reason: 'battery_low',
      overrideApplied: false,
    })
  })

  it('does nothing above the threshold', () => {
    expect(conditionDecision({ batteryPercent: 11 }).pauseSession).toBe(false)
    expect(AUTO_SYNC_BATTERY_PERCENT).toBeGreaterThan(SESSION_PAUSE_BATTERY_PERCENT)
  })

  it('respects the user override', () => {
    expect(conditionDecision({ batteryPercent: 5, lowBatteryOverride: true })).toEqual({
      pauseDiscovery: false,
      pauseSession: false,
      reason: 'none',
      overrideApplied: true,
    })
  })

  it('treats an unknown battery level as no signal', () => {
    expect(conditionDecision({ batteryPercent: null }).pauseSession).toBe(false)
  })
})

describe('OS signals pause discovery first, then sessions (rule 2)', () => {
  it('pauses both on thermal pressure', () => {
    expect(conditionDecision({ thermalPressure: true })).toEqual({
      pauseDiscovery: true,
      pauseSession: true,
      reason: 'thermal_pressure',
      overrideApplied: false,
    })
  })

  it('pauses both on battery saver, even with the low-battery override', () => {
    expect(conditionDecision({ batterySaver: true, lowBatteryOverride: true })).toEqual({
      pauseDiscovery: true,
      pauseSession: true,
      reason: 'battery_saver',
      overrideApplied: false,
    })
  })

  it('lets thermal pressure win over battery saver', () => {
    expect(conditionDecision({ thermalPressure: true, batterySaver: true }).reason).toBe(
      'thermal_pressure',
    )
  })
})

describe('transport budgets (rule 3)', () => {
  it('gives BLE the strictest share and LAN the full one', () => {
    expect(transportBudgetShare('ble')).toBeLessThan(transportBudgetShare('wifi_direct'))
    expect(transportBudgetShare('wifi_direct')).toBeLessThan(transportBudgetShare('lan'))
    expect(transportBudgetShare('lan')).toBe(1)
  })
})

describe('resume and abandonment (rule 4)', () => {
  const staleAfterMs = 24 * 60 * 60 * 1000

  it('resumes once the condition clears', () => {
    expect(
      pausedSessionOutcome({
        conditions: { batteryPercent: 80 },
        pausedForMs: 60_000,
        staleAfterMs,
      }),
    ).toBe('resume')
  })

  it('stays paused while the condition holds', () => {
    expect(
      pausedSessionOutcome({
        conditions: { batteryPercent: 4 },
        pausedForMs: 60_000,
        staleAfterMs,
      }),
    ).toBe('stay_paused')
  })

  it('fails as abandoned once the stale window passes', () => {
    expect(
      pausedSessionOutcome({
        conditions: { thermalPressure: true },
        pausedForMs: staleAfterMs,
        staleAfterMs,
      }),
    ).toBe('abandoned')
  })
})
