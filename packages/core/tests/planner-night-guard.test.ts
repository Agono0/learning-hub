/** Late night guard (AMB-504). */
import { describe, expect, it } from 'vitest'
import {
  DEFAULT_STOP_TIME,
  OVERRIDE_QUIET_DAYS,
  OVERRIDE_STREAK_LIMIT,
  addPlanDays,
  afterAccept,
  afterOverride,
  extendForDates,
  formatPlanClock,
  isAfterStop,
  nightGuardDecision,
  parseClock,
  scheduleForTomorrow,
  type NightGuardPrefs,
} from '../src/planner/night-guard'

const prefs: NightGuardPrefs = { stopTime: DEFAULT_STOP_TIME, enabled: true }
const at = (hhmm: string) => parseClock(hhmm)!

const input = (over: Partial<Parameters<typeof nightGuardDecision>[0]> = {}) => ({
  nowMinute: at('23:45'),
  today: '2026-12-02',
  prefs,
  sessionRunning: false,
  askedTonight: false,
  nextCommitment: null,
  ...over,
})

describe('the stop time', () => {
  it('defaults to 23:30 and reads a clock string', () => {
    expect(DEFAULT_STOP_TIME).toBe('23:30')
    expect(parseClock('23:30')).toBe(1410)
    expect(parseClock('7:30')).toBeNull()
    expect(parseClock('24:00')).toBeNull()
    expect(formatPlanClock(1410)).toBe('23:30')
  })

  it('treats the night as running from the stop time, including a stop after midnight', () => {
    expect(isAfterStop(at('23:45'), at('23:30'))).toBe(true)
    expect(isAfterStop(at('23:00'), at('23:30'))).toBe(false)
    expect(isAfterStop(at('01:00'), at('00:30'))).toBe(true)
    expect(isAfterStop(at('23:00'), at('00:30'))).toBe(false)
    expect(isAfterStop(at('10:00'), at('00:30'))).toBe(false)
  })
})

describe('the decision', () => {
  it('shows once the stop time has passed', () => {
    const decision = nightGuardDecision(input())
    expect(decision.show).toBe(true)
    expect(decision.reason).toBe('after-stop')
    expect(decision.stopTime).toBe('23:30')
  })

  it('names the next day first commitment when there is one', () => {
    const decision = nightGuardDecision(
      input({ nextCommitment: { label: 'Maths lecture', startTime: '09:00' } }),
    )
    expect(decision.nextCommitment).toEqual({ label: 'Maths lecture', startTime: '09:00' })
  })

  it('stays quiet before the stop time, when off, when already asked, while a session runs and when quiet', () => {
    expect(nightGuardDecision(input({ nowMinute: at('22:00') })).reason).toBe('before-stop')
    expect(nightGuardDecision(input({ prefs: { ...prefs, enabled: false } })).reason).toBe('off')
    expect(nightGuardDecision(input({ askedTonight: true })).reason).toBe('already-asked')
    expect(nightGuardDecision(input({ sessionRunning: true })).reason).toBe('session-running')
    expect(
      nightGuardDecision(input({ prefs: { ...prefs, quietUntil: '2026-12-20' } })).reason,
    ).toBe('quiet')
  })

  it('never interrupts a session, even after the stop time', () => {
    const decision = nightGuardDecision(input({ sessionRunning: true }))
    expect(decision.show).toBe(false)
  })

  it('lets an exam window extend the stop time for the listed dates only', () => {
    const extended = extendForDates(prefs, '2026-12-02', '2026-12-04')
    expect(nightGuardDecision(input({ prefs: extended })).stopTime).toBe('01:00')
    expect(nightGuardDecision(input({ prefs: extended, nowMinute: at('00:30') })).show).toBe(false)
    expect(nightGuardDecision(input({ prefs: extended, nowMinute: at('01:30') })).show).toBe(true)
    expect(
      nightGuardDecision(input({ prefs: extended, today: '2026-12-06', nowMinute: at('23:45') }))
        .stopTime,
    ).toBe('23:30')
  })
})

describe('the override streak', () => {
  it('counts up and goes quiet for thirty days after the limit', () => {
    let current: NightGuardPrefs = { ...prefs, overridesInARow: 0 }
    for (let i = 1; i < OVERRIDE_STREAK_LIMIT; i += 1) {
      current = afterOverride(current, '2026-12-02')
      expect(current.quietUntil).toBeUndefined()
    }
    current = afterOverride(current, '2026-12-02')
    expect(current.overridesInARow).toBe(OVERRIDE_STREAK_LIMIT)
    expect(current.quietUntil).toBe(addPlanDays('2026-12-02', OVERRIDE_QUIET_DAYS))
  })

  it('resets when the learner takes the advice', () => {
    expect(afterAccept({ ...prefs, overridesInARow: 2 }).overridesInARow).toBe(0)
  })
})

describe('schedule for tomorrow', () => {
  it('moves the block to the next day and closes tonight, without a second copy', () => {
    const result = scheduleForTomorrow({ id: 'block-1', minutes: 50 }, '2026-12-31')
    expect(result.block).toEqual({ id: 'block-1', date: '2027-01-01', minutes: 50 })
    expect(result.closeTonight).toEqual({ date: '2026-12-31', closed: true })
  })
})
