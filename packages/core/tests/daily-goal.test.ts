/**
 * A daily review goal per deck (spec 10.110 DGT-001, DGT-002): progress counts every session kind,
 * a cap below the goal reads honestly as met, a deck with no goal shows nothing, and the suggestion
 * is the deck's own median over a named window with no history meaning no number.
 */
import { describe, expect, it } from 'vitest'
import {
  GOAL_WINDOW_DAYS,
  dailyGoalProgress,
  roundToKindNumber,
  suggestDailyGoal,
  sumGoalReviews,
} from '../src/decks/daily-goal'

describe('dailyGoalProgress', () => {
  it('counts a review from an ordinary, custom and ahead session the same way (DGT-001.3)', () => {
    const done = sumGoalReviews([
      { kind: 'ordinary', count: 12 },
      { kind: 'custom', count: 5 },
      { kind: 'ahead', count: 3 },
    ])
    expect(done).toBe(20)
    const progress = dailyGoalProgress({ goal: 40, done })
    expect(progress.mode).toBe('progress')
    expect(progress.percent).toBe(50)
    expect(progress.met).toBe(false)
  })

  it('reads as met when the cap below the goal was reached, and says the cap decided (DGT-001.2)', () => {
    const progress = dailyGoalProgress({ goal: 60, done: 40, cap: 40 })
    expect(progress.mode).toBe('cap')
    expect(progress.met).toBe(true)
    expect(progress.capDecided).toBe(true)
    expect(progress.percent).toBe(100)
  })

  it('never shows a debt: a goal missed is just progress, and passing it stops at 100', () => {
    expect(dailyGoalProgress({ goal: 30, done: 0 }).percent).toBe(0)
    const over = dailyGoalProgress({ goal: 30, done: 45 })
    expect(over.mode).toBe('met')
    expect(over.percent).toBe(100)
  })

  it('shows no chrome for a deck with no goal (DGT-001.5)', () => {
    for (const goal of [null, undefined, 0]) {
      const progress = dailyGoalProgress({ goal, done: 17 })
      expect(progress.mode).toBe('none')
      expect(progress.goal).toBeNull()
      expect(progress.percent).toBe(0)
    }
  })
})

describe('suggestDailyGoal', () => {
  it('suggests the median of the window, rounded to a kind number (DGT-002.1)', () => {
    const suggestion = suggestDailyGoal([10, 20, 22, 60, 21])
    expect(suggestion).not.toBeNull()
    expect(suggestion!.median).toBe(21)
    expect(suggestion!.goal).toBe(20)
    expect(suggestion!.windowDays).toBe(GOAL_WINDOW_DAYS)
  })

  it('suggests nothing for a deck with no history (DGT-002.2)', () => {
    expect(suggestDailyGoal([])).toBeNull()
    expect(suggestDailyGoal([0, 0, 0])).toBeNull()
  })

  it('rounds in steps a person would pick', () => {
    expect(roundToKindNumber(3)).toBe(5)
    expect(roundToKindNumber(37)).toBe(35)
    expect(roundToKindNumber(93)).toBe(90)
  })
})
