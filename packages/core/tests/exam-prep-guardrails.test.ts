import { describe, expect, it } from 'vitest'
import { PREP_DEFAULTS } from '../src/exam-prep/model'
import {
  clampPerDay,
  cramState,
  daysUntil,
  markRestDays,
  perDayBounds,
  prepGuardrails,
  redistributeFromRest,
} from '../src/exam-prep/guardrails'

const NOW = '2026-12-01T09:00:00.000Z'

describe('the horizon guardrail (ARE-135 rule 1)', () => {
  it('refuses an exam past the limit instead of shortening the plan', () => {
    const state = prepGuardrails({
      examDate: '2028-01-02',
      now: NOW,
      cardsConsidered: 10,
      studyDays: 10,
    })
    expect(state.daysLeft).toBeGreaterThan(PREP_DEFAULTS.maxHorizonDays)
    expect(state.planAllowed).toBe(false)
    expect(state.refusal).toBe('horizon-too-long')
  })

  it('accepts exactly the limit', () => {
    const exam = new Date(
      Date.parse('2026-12-01T00:00:00.000Z') + PREP_DEFAULTS.maxHorizonDays * 86_400_000,
    )
      .toISOString()
      .slice(0, 10)
    const state = prepGuardrails({ examDate: exam, now: NOW, cardsConsidered: 10, studyDays: 10 })
    expect(state.daysLeft).toBe(PREP_DEFAULTS.maxHorizonDays)
    expect(state.planAllowed).toBe(true)
  })
})

describe('the expired guardrail (ARE-135 rule 3)', () => {
  it('offers cram on the exam day itself', () => {
    const state = prepGuardrails({
      examDate: '2026-12-01',
      now: NOW,
      cardsConsidered: 10,
      studyDays: 1,
    })
    expect(state.expired).toBe(true)
    expect(state.cramOffered).toBe(true)
    expect(state.daysLeft).toBe(0)
  })

  it('treats a past exam the same way', () => {
    const state = prepGuardrails({
      examDate: '2026-11-20',
      now: NOW,
      cardsConsidered: 10,
      studyDays: 1,
    })
    expect(state.expired).toBe(true)
    expect(state.daysLeft).toBeLessThan(0)
  })
})

describe('the card-day budget (ARE-135 rule 2)', () => {
  it('reduces the pool to the weakest cards and says so', () => {
    const state = prepGuardrails({
      examDate: '2027-06-01',
      now: NOW,
      cardsConsidered: 8000,
      studyDays: 180,
    })
    expect(state.poolReduced).toBe(true)
    expect(state.consideredCards).toBeLessThan(8000)
    expect(state.consideredCards * 180).toBeLessThanOrEqual(PREP_DEFAULTS.maxCardDays)
  })

  it('leaves a pool that fits alone', () => {
    const state = prepGuardrails({
      examDate: '2027-01-15',
      now: NOW,
      cardsConsidered: 100,
      studyDays: 40,
    })
    expect(state.poolReduced).toBe(false)
    expect(state.consideredCards).toBe(100)
  })
})

describe('the per-day cap (ARE-135 rule 4)', () => {
  it('holds a chosen cap inside the bounds', () => {
    const bounds = perDayBounds()
    expect(clampPerDay(0)).toBe(bounds.min)
    expect(clampPerDay(10_000)).toBe(bounds.max)
    expect(clampPerDay(Number.NaN)).toBe(bounds.defaultValue)
    expect(clampPerDay(45)).toBe(45)
  })

  it('reports the bounds with the state so the page can show the unit', () => {
    const state = prepGuardrails({
      examDate: '2027-01-15',
      now: NOW,
      cardsConsidered: 10,
      studyDays: 5,
      perDay: 60,
    })
    expect(state.perDay).toBe(60)
    expect(state.perDayBounds.max).toBe(PREP_DEFAULTS.maxPerDay)
  })
})

describe('rest days (ARE-136)', () => {
  it('marks Friday as rest and leaves other days alone', () => {
    const marks = markRestDays(['2026-12-04', '2026-12-05'], [5])
    expect(marks[0]).toEqual({ date: '2026-12-04', weekday: 5, rest: true })
    expect(marks[1].rest).toBe(false)
  })

  it('moves a review off a rest day and reports where it went', () => {
    const moves = redistributeFromRest(
      ['2026-12-04', '2026-12-05', '2026-12-06', '2026-12-07'],
      [5, 6],
    )
    expect(moves[0]).toEqual({ from: '2026-12-04', to: '2026-12-06' })
    expect(moves).toEqual([
      { from: '2026-12-04', to: '2026-12-06' },
      { from: '2026-12-05', to: '2026-12-06' },
    ])
  })

  it('reports nothing to move when no rest day is in range', () => {
    expect(redistributeFromRest(['2026-12-01', '2026-12-02'], [5])).toEqual([])
  })

  it('ignores weekday values outside 0 to 6', () => {
    const marks = markRestDays(['2026-12-04'], [9, -1])
    expect(marks[0].rest).toBe(false)
  })
})

describe('cram mode (ARE-139)', () => {
  it('is available inside the window and not before it', () => {
    expect(cramState({ examDate: '2026-12-03', now: NOW }).available).toBe(true)
    expect(cramState({ examDate: '2026-12-20', now: NOW }).available).toBe(false)
  })

  it('raises the cap but never past the ceiling', () => {
    expect(cramState({ examDate: '2026-12-03', now: NOW, perDay: 10_000 }).perDay).toBe(
      PREP_DEFAULTS.maxPerDay,
    )
    expect(cramState({ examDate: '2026-12-03', now: NOW, perDay: 80 }).perDay).toBe(80)
  })

  it('draws weakest first, says it ignores the daily cap, and brings no new cards', () => {
    const state = cramState({ examDate: '2026-12-03', now: NOW })
    expect(state.draw).toBe('weakest_first')
    expect(state.ignoresDailyReviewCap).toBe(true)
    expect(state.includesNewCards).toBe(false)
  })

  it('counts whole days left', () => {
    expect(daysUntil('2026-12-03', NOW)).toBe(2)
    expect(cramState({ examDate: '2026-12-03', now: NOW }).daysLeft).toBe(2)
  })
})
