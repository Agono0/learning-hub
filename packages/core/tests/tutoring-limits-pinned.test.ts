/**
 * The tutoring limits pinned at their exported constants rather than at a number copied into the
 * test, so the boundary is what is asserted and a product change to the limit does not silently
 * invalidate the test. Spec SOC-1101, SOC-402 rules 3, 5 and 7, SOC-408 rule 5.
 */
import { describe, expect, it } from 'vitest'
import {
  MAX_COUNTERS,
  MAX_WEEKLY_CAP,
  SESSION_MINUTES,
  judgeCounter,
  validWeeklyCap,
} from '../src/tutoring/attendance'
import {
  MAX_WINDOWS_PER_TUTOR,
  MIN_WINDOW_MINUTES,
  validateWindow,
} from '../src/tutoring/availability'
import { NO_SHOW_LIMIT, judgeRequestPause } from '../src/tutoring/no-show'

const NOW = Date.UTC(2026, 11, 20, 9, 0)
const LATER = NOW + 3_600_000
const sides = (n: number) =>
  Array.from({ length: n }, (_, i) => ({
    by: (i % 2 === 0 ? 'tutor' : 'learner') as 'tutor' | 'learner',
  }))

describe('the counter limit', () => {
  it('lets the counter that reaches the limit through and ends the request there', () => {
    const verdict = judgeCounter(sides(MAX_COUNTERS - 1), 'learner', LATER, 30, NOW)
    expect(verdict).toEqual({ ok: true, endsRequest: true })
  })

  it('refuses the counter past the limit', () => {
    expect(judgeCounter(sides(MAX_COUNTERS), 'learner', LATER, 30, NOW)).toEqual({
      ok: false,
      reason: 'limit',
    })
  })

  it('accepts every length the session allows and refuses one it does not', () => {
    for (const minutes of SESSION_MINUTES) {
      expect(judgeCounter([], 'tutor', LATER, minutes, NOW).ok, String(minutes)).toBe(true)
    }
    const notAllowed = Math.max(...SESSION_MINUTES) + 1
    expect(judgeCounter([], 'tutor', LATER, notAllowed, NOW)).toEqual({
      ok: false,
      reason: 'bad_minutes',
    })
  })
})

describe('the weekly cap', () => {
  it('accepts one up to the limit and refuses past it', () => {
    expect(validWeeklyCap(1)).toBe(true)
    expect(validWeeklyCap(MAX_WEEKLY_CAP)).toBe(true)
    expect(validWeeklyCap(MAX_WEEKLY_CAP + 1)).toBe(false)
    expect(validWeeklyCap(0)).toBe(false)
  })
})

describe('an availability window', () => {
  it('accepts a window exactly at the shortest length and refuses one a minute shorter', () => {
    const atLimit = { weekday: 1, startMin: 600, endMin: 600 + MIN_WINDOW_MINUTES }
    expect(validateWindow(atLimit, [])).toBeNull()
    const short = { weekday: 1, startMin: 600, endMin: 600 + MIN_WINDOW_MINUTES - 1 }
    expect(validateWindow(short, [])).toEqual({ code: 'too_short', minMinutes: MIN_WINDOW_MINUTES })
  })

  it('refuses one window past the per tutor limit', () => {
    const existing = Array.from({ length: MAX_WINDOWS_PER_TUTOR }, (_, i) => ({
      id: `w${i}`,
      weekday: i % 7,
      startMin: 0,
      endMin: MIN_WINDOW_MINUTES,
    }))
    expect(validateWindow({ weekday: 1, startMin: 600, endMin: 700 }, existing)).toEqual({
      code: 'too_many',
      max: MAX_WINDOWS_PER_TUTOR,
    })
  })
})

describe('the no-show pause', () => {
  const day = 86_400_000

  it('stays quiet one no-show short of the limit', () => {
    const at = Array.from({ length: NO_SHOW_LIMIT - 1 }, (_, i) => NOW - (i + 1) * day)
    expect(judgeRequestPause(at, NOW)).toEqual({ paused: false })
  })

  it('pauses at exactly the limit', () => {
    const at = Array.from({ length: NO_SHOW_LIMIT }, (_, i) => NOW - (i + 1) * day)
    const verdict = judgeRequestPause(at, NOW)
    expect(verdict.paused).toBe(true)
    if (verdict.paused) expect(verdict.count).toBe(NO_SHOW_LIMIT)
  })
})
