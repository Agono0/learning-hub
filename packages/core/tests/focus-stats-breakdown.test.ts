import { describe, expect, it } from 'vitest'
import {
  SHORT_SESSION_MINUTES_DEFAULT,
  breakdownByCourse,
  breakdownByPage,
  breakdownByTag,
  isShortSession,
  type TaggedSession,
} from '../src/focus/stats-breakdown'

const s = (over: Partial<TaggedSession> = {}): TaggedSession => ({
  focusedSeconds: 1500,
  localDate: '2026-03-01',
  ...over,
})

describe('breakdownByPage (STS-001.2)', () => {
  it('sums stored seconds per page and rounds once for display', () => {
    const result = breakdownByPage([
      s({ pageId: 'p1', focusedSeconds: 40 }),
      s({ pageId: 'p1', focusedSeconds: 40 }),
      s({ pageId: 'p2', focusedSeconds: 120 }),
    ])
    expect(result.buckets).toEqual([
      { key: 'p2', seconds: 120, minutes: 2, sessions: 1, shortSessions: 1 },
      { key: 'p1', seconds: 80, minutes: 1, sessions: 2, shortSessions: 2 },
    ])
    expect(result.totalSeconds).toBe(200)
    expect(result.totalMinutes).toBe(3)
  })

  it('puts a session with no page in a named bucket instead of dropping it', () => {
    const result = breakdownByPage([
      s({ focusedSeconds: 600 }),
      s({ pageId: 'p1', focusedSeconds: 600 }),
    ])
    expect(result.buckets.map((b) => b.key)).toEqual(['none', 'p1'])
    expect(result.totalSeconds).toBe(1200)
  })

  it('flags a short session but keeps it in the totals', () => {
    const result = breakdownByPage([s({ pageId: 'p1', focusedSeconds: 120 })])
    expect(result.buckets[0]?.shortSessions).toBe(1)
    expect(result.shortSessionSeconds).toBe(120)
    expect(result.totalSeconds).toBe(120)
  })

  it('follows a configured minimum', () => {
    const result = breakdownByPage([s({ pageId: 'p1', focusedSeconds: 240 })], 5)
    expect(result.buckets[0]?.shortSessions).toBe(1)
    expect(
      breakdownByPage([s({ pageId: 'p1', focusedSeconds: 240 })], 2).buckets[0]?.shortSessions,
    ).toBe(0)
  })
})

describe('breakdownByCourse', () => {
  it('groups by course and keeps the sort stable on equal totals', () => {
    const result = breakdownByCourse([
      s({ courseId: 'b', focusedSeconds: 600 }),
      s({ courseId: 'a', focusedSeconds: 600 }),
      s({ courseId: 'c', focusedSeconds: 1200 }),
    ])
    expect(result.buckets.map((b) => b.key)).toEqual(['c', 'a', 'b'])
  })
})

describe('breakdownByTag', () => {
  it('counts a session in every tag it carries', () => {
    const result = breakdownByTag([s({ tags: ['deep', 'reading'], focusedSeconds: 600 })])
    expect(result.buckets.map((b) => b.key).sort()).toEqual(['deep', 'reading'])
    expect(result.totalSeconds).toBe(600)
    expect(result.buckets.every((b) => b.seconds === 600)).toBe(true)
  })

  it('does not double count a tag listed twice on one session', () => {
    const result = breakdownByTag([s({ tags: ['deep', 'deep'], focusedSeconds: 600 })])
    expect(result.buckets).toHaveLength(1)
    expect(result.buckets[0]?.seconds).toBe(600)
  })

  it('uses the none bucket for an untagged session', () => {
    expect(breakdownByTag([s()]).buckets[0]?.key).toBe('none')
  })
})

describe('isShortSession', () => {
  it('uses five minutes by default', () => {
    expect(SHORT_SESSION_MINUTES_DEFAULT).toBe(5)
    expect(isShortSession(s({ focusedSeconds: 299 }))).toBe(true)
    expect(isShortSession(s({ focusedSeconds: 300 }))).toBe(false)
  })
})
