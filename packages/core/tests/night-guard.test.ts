import { describe, expect, it } from 'vitest'
import {
  NIGHT_GUARD_DEFAULTS,
  NIGHT_GUARD_OVERRIDE_RUN,
  fatigueWindowOpen,
  isPastStopTime,
  nightGuardDecision,
  nextOverrideRun,
  type NightGuardState,
} from '../src/planner/night-guard.js'

const base: NightGuardState = {
  nowMinute: 23 * 60 + 45,
  nightKey: '2026-12-01',
  settings: NIGHT_GUARD_DEFAULTS,
}

describe('isPastStopTime (AMB-504 rule 1)', () => {
  it('is false before the stop time and true after it', () => {
    expect(isPastStopTime(23 * 60, NIGHT_GUARD_DEFAULTS.stopMinute)).toBe(false)
    expect(isPastStopTime(23 * 60 + 30, NIGHT_GUARD_DEFAULTS.stopMinute)).toBe(true)
  })

  it('counts the hours after midnight as the same night', () => {
    expect(isPastStopTime(30, NIGHT_GUARD_DEFAULTS.stopMinute)).toBe(true)
  })

  it('treats the morning as a new day', () => {
    expect(isPastStopTime(7 * 60, NIGHT_GUARD_DEFAULTS.stopMinute)).toBe(false)
  })
})

describe('nightGuardDecision (AMB-504 rules 1, 2, 4, 7)', () => {
  it('asks once past the stop time', () => {
    expect(nightGuardDecision(base)).toEqual({ show: true, reason: 'ask' })
  })

  it('is silent before the stop time', () => {
    expect(nightGuardDecision({ ...base, nowMinute: 20 * 60 })).toEqual({
      show: false,
      reason: 'before-stop',
    })
  })

  it('never interrupts a running block', () => {
    expect(nightGuardDecision({ ...base, sessionRunning: true })).toEqual({
      show: false,
      reason: 'session-running',
    })
  })

  it('asks once per night and not again', () => {
    expect(nightGuardDecision({ ...base, lastShownNight: '2026-12-01' })).toEqual({
      show: false,
      reason: 'already-shown',
    })
    expect(nightGuardDecision({ ...base, lastShownNight: '2026-11-30' })).toEqual({
      show: true,
      reason: 'ask',
    })
  })

  it('is off when the user turned it off', () => {
    expect(
      nightGuardDecision({ ...base, settings: { ...NIGHT_GUARD_DEFAULTS, enabled: false } }),
    ).toEqual({ show: false, reason: 'off' })
  })

  it('asks once more after three overridden nights, then stays quiet for thirty days', () => {
    const run: NightGuardState = { ...base, consecutiveOverrides: NIGHT_GUARD_OVERRIDE_RUN }
    expect(nightGuardDecision(run)).toEqual({ show: true, reason: 'ask' })
    const asked = nightGuardDecision({
      ...run,
      fatigueAskAt: '2026-12-01T20:00:00.000Z',
      nowIso: '2026-12-10T20:00:00.000Z',
    })
    expect(asked).toEqual({ show: false, reason: 'fatigued' })
    const later = nightGuardDecision({
      ...run,
      fatigueAskAt: '2026-12-01T20:00:00.000Z',
      nowIso: '2027-01-05T20:00:00.000Z',
    })
    expect(later).toEqual({ show: true, reason: 'ask' })
  })
})

describe('fatigueWindowOpen', () => {
  it('is closed with no date, so the offer is allowed', () => {
    expect(fatigueWindowOpen(null)).toBe(false)
    expect(fatigueWindowOpen('not a date')).toBe(false)
  })

  it('is open inside thirty days and closed after them', () => {
    expect(fatigueWindowOpen('2026-12-01T00:00:00.000Z', '2026-12-30T00:00:00.000Z')).toBe(true)
    expect(fatigueWindowOpen('2026-12-01T00:00:00.000Z', '2027-01-01T00:00:00.000Z')).toBe(false)
  })
})

describe('nextOverrideRun (AMB-504 rule 7)', () => {
  it('adds one for a night the user started anyway and resets on a night they did not', () => {
    expect(nextOverrideRun(2, true)).toBe(3)
    expect(nextOverrideRun(3, false)).toBe(0)
  })
})
