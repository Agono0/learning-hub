/**
 * /study-session/timer finds the session it left open (page audit #2519).
 *
 * The timer is memory-only, so a reload puts the start form back while the session row stays open on
 * the server: a second start then left the first session open forever, and the open row showed in
 * today's list as "0 min", which reads as a finished session with no work in it. These tests pin the
 * lookup that lets the page name the open session instead.
 */
import { describe, expect, it } from 'vitest'
import { findOpenSession, startClock } from '@/lib/study-timer-open'

const at = (iso: string) => iso

describe('findOpenSession', () => {
  it('returns null when every session in the list has ended', () => {
    const rows = [
      { id: 'a', startedAt: at('2026-12-05T08:00:00.000Z'), endedAt: '2026-12-05T08:25:00.000Z' },
      { id: 'b', startedAt: at('2026-12-05T09:00:00.000Z'), endedAt: '2026-12-05T09:30:00.000Z' },
    ]
    expect(findOpenSession(rows)).toBeNull()
  })

  it('returns the open session when the rest are closed', () => {
    const rows = [
      { id: 'a', startedAt: at('2026-12-05T08:00:00.000Z'), endedAt: '2026-12-05T08:25:00.000Z' },
      { id: 'b', startedAt: at('2026-12-05T09:00:00.000Z'), endedAt: null },
    ]
    expect(findOpenSession(rows)?.id).toBe('b')
  })

  it('picks the newest open session when an earlier one was also left open', () => {
    const rows = [
      { id: 'old', startedAt: at('2026-12-05T07:00:00.000Z'), endedAt: null },
      { id: 'new', startedAt: at('2026-12-05T10:00:00.000Z'), endedAt: null },
    ]
    expect(findOpenSession(rows)?.id).toBe('new')
  })

  it('returns null for an empty list rather than inventing a session', () => {
    expect(findOpenSession([])).toBeNull()
  })
})

describe('startClock', () => {
  it('names the start time in the reader clock', () => {
    const label = startClock('2026-12-05T09:05:00.000Z', 'en-GB')
    expect(label).toMatch(/\d{2}:\d{2}/)
  })

  it('returns an empty label for a start time that is not a date', () => {
    expect(startClock('not-a-date', 'en-GB')).toBe('')
  })
})
