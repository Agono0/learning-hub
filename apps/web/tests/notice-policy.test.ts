import { describe, expect, it } from 'vitest'
import {
  minuteOfDay,
  minutesToTime,
  noticeDueNow,
  noticeSettingsFrom,
  quietWindowFrom,
  timeToMinutes,
} from '@/lib/notice-policy'

/** A Date at a given local hour:minute, since the window follows the device clock. */
function at(h: number, m: number) {
  return new Date(2026, 11, 2, h, m, 0)
}

const OFF = quietWindowFrom({ enabled: false, startMin: 1320, endMin: 420 })
const NIGHT = quietWindowFrom({ enabled: true, startMin: 1320, endMin: 420 })
const DAY = quietWindowFrom({ enabled: true, startMin: 540, endMin: 1020 })

describe('noticeSettingsFrom', () => {
  it('takes the stored switches and always keeps security on', () => {
    expect(
      noticeSettingsFrom({ breakReminder: false, sessionEnd: false, syncFailure: false }),
    ).toEqual({
      'break-reminder': false,
      'session-end': false,
      'sync-failure': false,
      security: true,
    })
  })

  it('falls back to the registry defaults for missing values', () => {
    expect(noticeSettingsFrom({})).toEqual({
      'break-reminder': true,
      'session-end': true,
      'sync-failure': true,
      security: true,
    })
  })
})

describe('quietWindowFrom', () => {
  it('is off unless enabled is exactly true', () => {
    expect(quietWindowFrom({ enabled: null }).enabled).toBe(false)
    expect(quietWindowFrom({ enabled: true }).enabled).toBe(true)
  })

  it('falls back on out-of-range minutes instead of inventing a window', () => {
    const w = quietWindowFrom({ enabled: true, startMin: -5, endMin: 5000 })
    expect(w.startMin).toBe(22 * 60)
    expect(w.endMin).toBe(7 * 60)
  })
})

describe('minuteOfDay', () => {
  it('reads the local clock', () => {
    expect(minuteOfDay(at(0, 0))).toBe(0)
    expect(minuteOfDay(at(22, 0))).toBe(1320)
    expect(minuteOfDay(at(23, 59))).toBe(1439)
  })
})

describe('noticeDueNow', () => {
  it('shows everything when quiet hours are off', () => {
    expect(
      noticeDueNow({ kind: 'break-reminder', window: OFF, date: at(23, 0), stillRelevant: true }),
    ).toEqual({
      action: 'show-now',
    })
  })

  it('holds a notice inside a window that wraps midnight', () => {
    expect(
      noticeDueNow({
        kind: 'break-reminder',
        window: NIGHT,
        date: at(23, 30),
        stillRelevant: true,
      }),
    ).toEqual({
      action: 'hold',
    })
    expect(
      noticeDueNow({ kind: 'break-reminder', window: NIGHT, date: at(3, 0), stillRelevant: true }),
    ).toEqual({
      action: 'hold',
    })
  })

  it('shows outside the window, including the end minute', () => {
    expect(
      noticeDueNow({ kind: 'break-reminder', window: NIGHT, date: at(7, 0), stillRelevant: true }),
    ).toEqual({
      action: 'show-now',
    })
    expect(
      noticeDueNow({ kind: 'break-reminder', window: DAY, date: at(9, 0), stillRelevant: true }),
    ).toEqual({
      action: 'hold',
    })
  })

  it('lets security through quiet hours', () => {
    expect(
      noticeDueNow({ kind: 'security', window: NIGHT, date: at(2, 0), stillRelevant: true }),
    ).toEqual({
      action: 'show-now',
    })
  })

  it('drops a notice that stopped being relevant, even outside the window', () => {
    expect(
      noticeDueNow({ kind: 'session-end', window: OFF, date: at(12, 0), stillRelevant: false }),
    ).toEqual({
      action: 'drop',
    })
  })
})

describe('minutesToTime / timeToMinutes', () => {
  it('round-trips the registry minutes through the time input', () => {
    expect(minutesToTime(1320)).toBe('22:00')
    expect(minutesToTime(420)).toBe('07:00')
    expect(minutesToTime(0)).toBe('00:00')
    expect(timeToMinutes('22:00')).toBe(1320)
    expect(timeToMinutes('07:00')).toBe(420)
    expect(timeToMinutes('00:00')).toBe(0)
  })

  it('clamps minutes and refuses malformed times', () => {
    expect(minutesToTime(-30)).toBe('00:00')
    expect(minutesToTime(5000)).toBe('23:59')
    expect(timeToMinutes('24:00')).toBeNull()
    expect(timeToMinutes('7:5')).toBeNull()
    expect(timeToMinutes('')).toBeNull()
    expect(timeToMinutes('abc')).toBeNull()
  })
})
