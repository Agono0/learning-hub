import { describe, expect, it } from 'vitest'
import { PREP_DEFAULTS } from '../src/exam-prep/model'
import { adherenceState, rollMissedReviews, windDown } from '../src/exam-prep/adherence'

const day = (date: string, planned: number, completed: number) => ({ date, planned, completed })

describe('adherence and drift (ARE-138)', () => {
  it('flags drift under seventy percent over the window', () => {
    const state = adherenceState([day('2026-12-01', 30, 10)], { remainingStudyDays: 5 })
    expect(state.completion).toBeCloseTo(1 / 3)
    expect(state.drift).toBe(true)
    expect(state.missed).toBe(20)
    expect(state.suggestedPerDay).toBe(4)
  })

  it('does not flag drift at the threshold itself', () => {
    const state = adherenceState([day('2026-12-01', 10, 7)])
    expect(state.completion).toBeCloseTo(0.7)
    expect(state.drift).toBe(false)
  })

  it('looks only at the most recent window', () => {
    const days = [day('2026-11-01', 100, 0), day('2026-12-01', 10, 10)]
    const state = adherenceState(days, { windowDays: 1 })
    expect(state.windowDays).toBe(1)
    expect(state.completion).toBe(1)
    expect(state.drift).toBe(false)
  })

  it('reports no completion and no drift when nothing was planned', () => {
    const state = adherenceState([day('2026-12-01', 0, 0)])
    expect(state.completion).toBe(0)
    expect(state.drift).toBe(false)
    expect(state.suggestedPerDay).toBeNull()
  })

  it('rolls missed reviews into the remaining days', () => {
    const roll = rollMissedReviews({ missed: 20 }, { remainingStudyDays: 5 })
    expect(roll.carried).toBe(20)
    expect(roll.perDayAdded).toBe(4)
    expect(roll.cappedByReviewLimit).toBe(false)
  })

  it('keeps the per-card review limit when the backlog is huge', () => {
    const roll = rollMissedReviews(
      { missed: 100_000 },
      { remainingStudyDays: 2, plannedPerDay: 30 },
    )
    expect(roll.carried).toBe(PREP_DEFAULTS.maxReviewsPerCard * 2 * 30)
    expect(roll.cappedByReviewLimit).toBe(true)
  })
})

describe('wind-down (ARE-141)', () => {
  const base = {
    examDate: '2026-12-05',
    leftoverReviews: 42,
    plannedTotal: 300,
    doneTotal: 258,
  }

  it('closes on the exam day and after it, not before', () => {
    expect(windDown({ ...base, now: '2026-12-04T20:00:00.000Z' }).closed).toBe(false)
    expect(windDown({ ...base, now: '2026-12-05T06:00:00.000Z' }).closed).toBe(true)
    expect(windDown({ ...base, now: '2026-12-09T06:00:00.000Z' }).closed).toBe(true)
  })

  it('sends leftovers back to normal scheduling, not as a backlog', () => {
    const closed = windDown({ ...base, now: '2026-12-05T06:00:00.000Z' })
    expect(closed.leftoverToNormalQueue).toBe(42)
    expect(closed.asBacklog).toBe(false)
  })

  it('keeps the estimate and the recorded outcome apart', () => {
    const closed = windDown({
      ...base,
      now: '2026-12-05T06:00:00.000Z',
      recordedOutcome: 'Passed, 78%',
      estimatedRecall: 0.81,
    })
    expect(closed.retrospective.recordedOutcome).toBe('Passed, 78%')
    expect(closed.retrospective.estimatedRecall).toBe(0.81)
    expect(closed.retrospective.estimateIsNotAScore).toBe(true)
  })

  it('leaves the outcome empty when the exam has not reported one', () => {
    const closed = windDown({ ...base, now: '2026-12-05T06:00:00.000Z' })
    expect(closed.retrospective.recordedOutcome).toBeNull()
    expect(closed.retrospective.plannedTotal).toBe(300)
    expect(closed.retrospective.doneTotal).toBe(258)
  })
})
