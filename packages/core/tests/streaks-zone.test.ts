/**
 * Streaks across a zone change (spec 10.103 TZX-001.3): a review joins the day its local clock said,
 * an eastward flight that skips a calendar date does not break the run, a westward flight that gives
 * one date two days' worth of reviews does not double-count, and a genuinely missed day does break it.
 */
import { describe, expect, it } from 'vitest'
import { livedDayKey, streakOverLivedDays, type ZonedReview } from '../src/streaks'

const at = (iso: string, offset: number): ZonedReview => ({
  reviewedAt: iso,
  zoneOffsetMinutes: offset,
})

describe('livedDayKey', () => {
  it('uses the offset recorded on the review, not the reader zone (TZX-001.6)', () => {
    // 22:30 UTC on 1 March is already 2 March in UTC+2 (offset -120).
    expect(livedDayKey(at('2026-03-01T22:30:00.000Z', -120))).toBe('2026-03-02')
    expect(livedDayKey(at('2026-03-01T22:30:00.000Z', 0))).toBe('2026-03-01')
  })
})

describe('streakOverLivedDays', () => {
  it('counts consecutive lived days', () => {
    const reviews = [
      at('2026-03-01T10:00:00.000Z', 0),
      at('2026-03-02T10:00:00.000Z', 0),
      at('2026-03-03T10:00:00.000Z', 0),
    ]
    expect(streakOverLivedDays(reviews)).toBe(3)
  })

  it('survives an eastward flight that skips a calendar date', () => {
    // 2 March in UTC, then 4 March at UTC+14 (offset -840): the calendar lost the 3rd.
    const reviews = [at('2026-03-02T09:00:00.000Z', 0), at('2026-03-03T20:00:00.000Z', -840)]
    expect(streakOverLivedDays(reviews)).toBe(2)
  })

  it('does not break on a westward double day, and does not double-count it', () => {
    const reviews = [
      at('2026-03-05T02:00:00.000Z', 0),
      at('2026-03-05T23:00:00.000Z', 300),
      at('2026-03-06T23:00:00.000Z', 300),
    ]
    expect(streakOverLivedDays(reviews)).toBe(2)
  })

  it('breaks the run on a day the learner did not review', () => {
    const reviews = [
      at('2026-03-01T10:00:00.000Z', 0),
      at('2026-03-02T10:00:00.000Z', 0),
      at('2026-03-05T10:00:00.000Z', 0),
    ]
    expect(streakOverLivedDays(reviews)).toBe(2)
  })
})
