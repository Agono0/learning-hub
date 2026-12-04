/** Notification timing and quiet hours (AMB-3205). */
import { describe, expect, it } from 'vitest'
import {
  DEFAULT_QUIET_HOURS,
  blocksWork,
  infersSleep,
  isQuiet,
  onDue,
  syncsAcrossDevices,
  type QuietHours,
} from '../src/notifications/quiet-hours'

const hours: QuietHours = { enabled: true, startMinute: 22 * 60, endMinute: 7 * 60 }

describe('AMB-3205 quiet hours', () => {
  it('is off by default with one window', () => {
    expect(DEFAULT_QUIET_HOURS.enabled).toBe(false)
    expect(isQuiet(DEFAULT_QUIET_HOURS, 23 * 60)).toBe(false)
  })

  it('treats a window across midnight correctly', () => {
    expect(isQuiet(hours, 23 * 60)).toBe(true)
    expect(isQuiet(hours, 6 * 60)).toBe(true)
    expect(isQuiet(hours, 12 * 60)).toBe(false)
  })

  it('handles a same day window', () => {
    const noon = { enabled: true, startMinute: 12 * 60, endMinute: 13 * 60 }
    expect(isQuiet(noon, 12 * 60 + 30)).toBe(true)
    expect(isQuiet(noon, 13 * 60)).toBe(false)
  })

  it('holds a relevant notice, drops a stale one, and never holds a security notice', () => {
    expect(onDue({ kind: 'session-end', quiet: true, stillRelevant: true })).toEqual({
      shown: 'held',
    })
    expect(onDue({ kind: 'session-end', quiet: true, stillRelevant: false })).toEqual({
      shown: 'dropped',
    })
    expect(onDue({ kind: 'security', quiet: true, stillRelevant: false })).toEqual({
      shown: 'dropped',
    })
    expect(onDue({ kind: 'break-reminder', quiet: false, stillRelevant: true })).toEqual({
      shown: 'now',
    })
  })

  it('drops a stale notice whether or not the window is open', () => {
    // The relevance rule lives here, not with the caller: a notice that stopped
    // mattering never shows, so a caller that forgets the gate cannot show one.
    expect(onDue({ kind: 'session-end', quiet: false, stillRelevant: false })).toEqual({
      shown: 'dropped',
    })
    expect(onDue({ kind: 'break-reminder', quiet: true, stillRelevant: false })).toEqual({
      shown: 'dropped',
    })
    expect(onDue({ kind: 'break-reminder', quiet: false, stillRelevant: true })).toEqual({
      shown: 'now',
    })
  })

  it('blocks speaking, never working, and infers nothing about sleep', () => {
    expect(blocksWork()).toBe(false)
    expect(infersSleep()).toBe(false)
    expect(syncsAcrossDevices()).toBe(false)
  })
})
