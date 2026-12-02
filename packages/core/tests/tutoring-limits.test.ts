/** Limits on asking for tutoring (SOC-1107). Fake clock, no I/O. */
import { describe, expect, it } from 'vitest'
import {
  ASK_LIMIT,
  ASK_WINDOW_MS,
  DECLINE_SUGGESTION_THRESHOLD,
  judgeAskLimit,
  suggestsCourseMaterial,
} from '../src/tutoring/limits'

const DAY = 86_400_000
const NOW = Date.UTC(2026, 11, 20)

describe('judgeAskLimit', () => {
  it('allows a learner under the limit', () => {
    expect(judgeAskLimit([NOW - DAY, NOW - 2 * DAY], NOW)).toEqual({ ok: true })
  })
  it('refuses the request that would pass the limit and names the reset', () => {
    const sent = Array.from({ length: ASK_LIMIT }, (_, i) => NOW - (i + 1) * 3_600_000)
    const verdict = judgeAskLimit(sent, NOW)
    expect(verdict.ok).toBe(false)
    if (verdict.ok) throw new Error('expected a refusal')
    expect(verdict.limit).toBe(ASK_LIMIT)
    expect(verdict.count).toBe(ASK_LIMIT)
    expect(verdict.resetsAt).toBe(NOW - ASK_LIMIT * 3_600_000 + ASK_WINDOW_MS)
  })
  it('ignores requests older than the window', () => {
    const old = Array.from({ length: ASK_LIMIT }, (_, i) => NOW - ASK_WINDOW_MS - i * DAY)
    expect(judgeAskLimit(old, NOW)).toEqual({ ok: true })
  })
  it('ignores a request stamped in the future', () => {
    const sent = Array.from({ length: ASK_LIMIT }, () => NOW + DAY)
    expect(judgeAskLimit(sent, NOW)).toEqual({ ok: true })
  })
  it('resets on the oldest counted request when more than the limit are in the window', () => {
    const sent = Array.from({ length: ASK_LIMIT + 2 }, (_, i) => NOW - (i + 1) * 3_600_000)
    const verdict = judgeAskLimit(sent, NOW)
    expect(verdict.ok).toBe(false)
    if (verdict.ok) throw new Error('expected a refusal')
    expect(verdict.count).toBe(ASK_LIMIT + 2)
    expect(verdict.resetsAt).toBe(NOW - 10 * 3_600_000 + ASK_WINDOW_MS)
  })
})

describe('suggestsCourseMaterial', () => {
  it('suggests after five declines in the window', () => {
    const declines = Array.from({ length: DECLINE_SUGGESTION_THRESHOLD }, (_, i) => NOW - i * DAY)
    expect(suggestsCourseMaterial(declines, NOW)).toBe(true)
  })
  it('stays quiet under five', () => {
    const declines = Array.from(
      { length: DECLINE_SUGGESTION_THRESHOLD - 1 },
      (_, i) => NOW - i * DAY,
    )
    expect(suggestsCourseMaterial(declines, NOW)).toBe(false)
  })
  it('stays quiet when the declines are older than the window', () => {
    const declines = Array.from({ length: 6 }, (_, i) => NOW - ASK_WINDOW_MS - i * DAY)
    expect(suggestsCourseMaterial(declines, NOW)).toBe(false)
  })
})
