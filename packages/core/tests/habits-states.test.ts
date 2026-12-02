import { describe, expect, it } from 'vitest'
import {
  DAY_MARKS,
  SKIP_LIMIT,
  canSkip,
  canSkipPastDay,
  dayMark,
  pauseCovers,
  stateCounts,
} from '../src/habits/states'

describe('skips, pauses and missed days (AMB-304)', () => {
  it('marks each day distinctly without relying on colour', () => {
    expect(dayMark({ scheduled: true, paused: false, state: 'done' })).toBe('done')
    expect(dayMark({ scheduled: true, paused: false, state: 'repaired' })).toBe('repaired')
    expect(dayMark({ scheduled: true, paused: false, state: 'skipped' })).toBe('skipped')
    expect(dayMark({ scheduled: true, paused: false })).toBe('missed')
    expect(dayMark({ scheduled: false, paused: false })).toBe('not-scheduled')
    expect(dayMark({ scheduled: true, paused: true })).toBe('paused')
    const letters = new Set(Object.values(DAY_MARKS).map((mark) => mark.letter))
    expect(letters.size).toBe(Object.keys(DAY_MARKS).length)
  })

  it('limits skips to two per thirty days', () => {
    expect(SKIP_LIMIT).toEqual({ perHabit: 2, windowDays: 30 })
    const nowMs = Date.parse('2026-12-30T12:00:00Z')
    expect(canSkip({ skipDates: [], nowMs })).toEqual({ allowed: true, remaining: 2 })
    expect(canSkip({ skipDates: ['2026-12-10'], nowMs })).toEqual({ allowed: true, remaining: 1 })
    expect(canSkip({ skipDates: ['2026-12-10', '2026-12-20'], nowMs })).toEqual({
      allowed: false,
      remaining: 0,
    })
    // A skip older than the window no longer counts.
    expect(canSkip({ skipDates: ['2026-10-01', '2026-12-20'], nowMs }).allowed).toBe(true)
  })

  it('covers both ends of a pause', () => {
    const pause = { from: '2026-12-05', to: '2026-12-09' }
    expect(pauseCovers(pause, '2026-12-05')).toBe(true)
    expect(pauseCovers(pause, '2026-12-09')).toBe(true)
    expect(pauseCovers(pause, '2026-12-10')).toBe(false)
    expect(pauseCovers(null, '2026-12-05')).toBe(false)
  })

  it('allows skipping a past day only inside the 24 hour window', () => {
    const ended = Date.parse('2026-12-01T00:00:00Z')
    expect(canSkipPastDay({ dayEndedAtMs: ended, nowMs: ended + 60 * 60 * 1_000 })).toBe(true)
    expect(canSkipPastDay({ dayEndedAtMs: ended, nowMs: ended + 25 * 60 * 60 * 1_000 })).toBe(false)
  })

  it('counts each state separately', () => {
    expect(stateCounts(['done', 'done', 'skipped', 'missed', 'paused', 'not-scheduled'])).toEqual({
      done: 2,
      repaired: 0,
      skipped: 1,
      missed: 1,
      paused: 1,
    })
  })
})
