import { describe, expect, it } from 'vitest'
import {
  BREAK_MAX_MINUTES,
  BREAK_MIN_MINUTES,
  BREAKS_DEFAULT_ENABLED,
  DEFAULT_BREAK_STATE,
  breakDue,
  setIntervalMinutes,
  snooze,
} from '../src/sessions/breaks'

const at = (hour: number, minute = 0) => new Date(2026, 11, 2, hour, minute)
const state = { ...DEFAULT_BREAK_STATE, enabled: true, intervalMinutes: 45 }

describe('break reminders (FCL-006)', () => {
  it('is off by default', () => {
    expect(BREAKS_DEFAULT_ENABLED).toBe(false)
    expect(breakDue(DEFAULT_BREAK_STATE, 10 * 60_000, at(11))).toMatchObject({
      show: false,
      reason: 'off',
    })
  })

  it('clamps the interval to twenty to ninety minutes', () => {
    expect(setIntervalMinutes(state, 5).intervalMinutes).toBe(BREAK_MIN_MINUTES)
    expect(setIntervalMinutes(state, 500).intervalMinutes).toBe(BREAK_MAX_MINUTES)
    expect(setIntervalMinutes(state, 60).intervalMinutes).toBe(60)
  })

  it('shows a banner with no sound once the interval has passed', () => {
    const due = breakDue(state, 45 * 60_000, at(11))
    expect(due).toMatchObject({ show: true, kind: 'banner', sound: false })
  })

  it('waits while quiet hours apply, and says why', () => {
    expect(breakDue(state, 90 * 60_000, at(23))).toMatchObject({
      show: false,
      reason: 'quiet_hours',
    })
    expect(breakDue(state, 90 * 60_000, at(8, 0))).toMatchObject({ show: true })
  })

  it('holds after a snooze and comes back when it is over', () => {
    const snoozed = snooze(state, at(11), 10)
    expect(breakDue(snoozed, 90 * 60_000, at(11, 5))).toMatchObject({
      show: false,
      reason: 'snoozed',
    })
    expect(breakDue(snoozed, 90 * 60_000, at(11, 11))).toMatchObject({ show: true })
  })
})
