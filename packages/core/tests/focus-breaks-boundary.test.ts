/** Breaks that fall across a session end (AMB-2504). */
import { describe, expect, it } from 'vitest'
import {
  BREAK_CAP_SHARE,
  SKIP_WITHIN_SECONDS,
  afterAppClose,
  dueWithinBoundary,
  endDuringBreak,
  endingDuringBreak,
  extendsSession,
  recordedSplit,
  recordsMissedBreak,
} from '../src/focus/breaks/break-boundary'

describe('AMB-2504 break boundary', () => {
  it('skips a break due inside the boundary with no reminder', () => {
    expect(dueWithinBoundary({ secondsUntilPlannedEnd: SKIP_WITHIN_SECONDS })).toEqual({
      takeBreak: false,
      remind: false,
    })
    expect(dueWithinBoundary({ secondsUntilPlannedEnd: SKIP_WITHIN_SECONDS + 1 })).toEqual({
      takeBreak: true,
      remind: true,
    })
  })

  it('closes the break at the end time and ends the session normally', () => {
    expect(endDuringBreak({ sessionEndsAt: '2026-12-02T10:00:00Z' })).toEqual({
      breakClosedAt: '2026-12-02T10:00:00Z',
      sessionEndsNormally: true,
    })
  })

  it('extends only for an open ended break', () => {
    expect(extendsSession({ openEnded: true })).toBe(true)
    expect(extendsSession({ openEnded: false })).toBe(false)
  })

  it('caps break time in records and calls the excess away time', () => {
    const split = recordedSplit({ sessionSeconds: 1000, breakSeconds: 900 })
    expect(split.breakSeconds).toBe(Math.floor(1000 * BREAK_CAP_SHARE))
    expect(split.awaySeconds).toBe(900 - Math.floor(1000 * BREAK_CAP_SHARE))
  })

  it('closes at the last recorded moment after an app close', () => {
    expect(afterAppClose('2026-12-02T09:10:00Z', '2026-12-02T11:00:00Z')).toEqual({
      closedAt: '2026-12-02T09:10:00Z',
    })
  })

  it('asks once when ending during a break', () => {
    expect(endingDuringBreak()).toEqual({
      asksOnce: true,
      options: ['keep-session', 'discard-session'],
    })
  })

  it('records no missed break', () => {
    expect(recordsMissedBreak()).toBe(false)
  })
})
