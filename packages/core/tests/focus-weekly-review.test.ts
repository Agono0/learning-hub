import { describe, expect, it } from 'vitest'
import {
  DEFAULT_REVIEW_MINUTE_OF_DAY,
  MAX_SUGGESTIONS,
  QUESTION_MAX_LENGTH,
  SHORT_WEEK_SESSIONS,
  buildWeeklyReview,
  clampQuestion,
  defaultReviewSchedule,
  nextReviewAt,
  reviewPage,
  reviewSuggestions,
  shouldPrompt,
  weekNumbers,
  type ReviewSession,
} from '../src/focus/weekly-review'

const session = (
  day: string,
  minutes: number,
  extra: Partial<ReviewSession> = {},
): ReviewSession => ({
  day,
  minutes,
  ...extra,
})

describe('schedule', () => {
  it('defaults to the first day of the week at six in the evening', () => {
    expect(defaultReviewSchedule(1)).toEqual({
      dayOfWeek: 1,
      minuteOfDay: DEFAULT_REVIEW_MINUTE_OF_DAY,
    })
  })

  it('is due later the same day when the time has not passed', () => {
    const monday = new Date(2026, 10, 30, 10, 0, 0) // Monday 30 Nov 2026, 10:00 local
    const next = nextReviewAt(monday, { dayOfWeek: 1, minuteOfDay: 18 * 60 })
    expect(next.getDay()).toBe(1)
    expect(next.getDate()).toBe(30)
    expect(next.getHours()).toBe(18)
  })

  it('moves to the next week once the time has passed', () => {
    const mondayEvening = new Date(2026, 10, 30, 19, 0, 0)
    const next = nextReviewAt(mondayEvening, { dayOfWeek: 1, minuteOfDay: 18 * 60 })
    expect(next.getDay()).toBe(1)
    expect(next.getDate()).toBe(7)
  })

  it('waits for the configured day from the middle of the week', () => {
    const wednesday = new Date(2026, 11, 2, 9, 0, 0)
    const next = nextReviewAt(wednesday, { dayOfWeek: 1, minuteOfDay: 18 * 60 })
    expect(next.getDay()).toBe(1)
    expect(next.getDate()).toBe(7)
  })
})

describe('weekNumbers', () => {
  it('adds the minutes per day and names the best and quietest day', () => {
    const numbers = weekNumbers([
      session('2026-11-30', 25),
      session('2026-11-30', 25),
      session('2026-12-01', 10),
      session('2026-12-03', 60),
    ])
    expect(numbers.sessions).toBe(4)
    expect(numbers.minutes).toBe(120)
    expect(numbers.activeDays).toBe(3)
    expect(numbers.bestDay).toBe('2026-12-03')
    expect(numbers.worstDay).toBe('2026-12-01')
  })

  it('reports an empty week without inventing days', () => {
    const numbers = weekNumbers([])
    expect(numbers).toEqual({
      sessions: 0,
      minutes: 0,
      bestDay: null,
      worstDay: null,
      activeDays: 0,
    })
  })
})

describe('reviewSuggestions', () => {
  it('says nothing for a week below the short threshold', () => {
    expect(reviewSuggestions([session('2026-11-30', 30), session('2026-12-01', 30)])).toEqual([])
  })

  it('points at the morning when the ratings there are higher', () => {
    const suggestions = reviewSuggestions([
      session('2026-11-30', 20, { rating: 5, startMinute: 8 * 60 }),
      session('2026-12-01', 20, { rating: 4, startMinute: 9 * 60 }),
      session('2026-12-02', 20, { rating: 2, startMinute: 20 * 60 }),
    ])
    expect(suggestions[0]?.id).toBe('morning')
    expect(suggestions.length).toBeLessThanOrEqual(MAX_SUGGESTIONS)
  })

  it('suggests splitting when the sessions run long', () => {
    const suggestions = reviewSuggestions([
      session('2026-11-30', 90),
      session('2026-12-01', 90),
      session('2026-12-02', 90),
    ])
    expect(suggestions.map((s) => s.id)).toContain('shorter')
  })

  it('keeps a steady week as it is', () => {
    const suggestions = reviewSuggestions([
      session('2026-11-30', 30),
      session('2026-12-01', 30),
      session('2026-12-02', 30),
    ])
    expect(suggestions).toEqual([
      {
        id: 'steady',
        text: 'Keep the same days next week; the week was even enough that nothing needs moving.',
      },
    ])
  })
})

describe('question', () => {
  it('keeps an optional question and trims it', () => {
    expect(clampQuestion('  what worked?  ')).toBe('what worked?')
  })

  it('refuses an empty or over long question instead of cutting it', () => {
    expect(clampQuestion(undefined)).toBeNull()
    expect(clampQuestion('   ')).toBeNull()
    expect(clampQuestion('x'.repeat(QUESTION_MAX_LENGTH + 1))).toBeNull()
    expect(clampQuestion('x'.repeat(QUESTION_MAX_LENGTH))).toHaveLength(QUESTION_MAX_LENGTH)
  })
})

describe('buildWeeklyReview', () => {
  it('gives a sparse week the short prompt with no suggestions', () => {
    const review = buildWeeklyReview('2026-11-30', [session('2026-11-30', 20)], 'what worked?')
    expect(review.short).toBe(true)
    expect(review.suggestions).toEqual([])
    expect(review.question).toBe('what worked?')
  })

  it('gives a full week its suggestions', () => {
    const review = buildWeeklyReview('2026-11-30', [
      session('2026-11-30', 30),
      session('2026-12-01', 30),
      session('2026-12-02', 30),
    ])
    expect(review.short).toBe(false)
    expect(review.suggestions.length).toBeGreaterThan(0)
    expect(SHORT_WEEK_SESSIONS).toBe(3)
  })
})

describe('skips and pages', () => {
  it('does not ask a week that was skipped or completed', () => {
    const week = '2026-11-30'
    expect(shouldPrompt(week, [], [])).toBe(true)
    expect(shouldPrompt(week, [{ week, skipped: true }], [])).toBe(false)
    expect(shouldPrompt(week, [], [week])).toBe(false)
  })

  it('writes the review as a page carrying its week', () => {
    const review = buildWeeklyReview('2026-11-30', [
      session('2026-11-30', 40),
      session('2026-12-01', 20),
    ])
    const page = reviewPage(review)
    expect(page.kind).toBe('weekly-review')
    expect(page.week).toBe('2026-11-30')
    expect(page.body).toContain('2 sessions, 60 minutes')
    expect(page.body).toContain('Best day 2026-11-30')
  })
})
