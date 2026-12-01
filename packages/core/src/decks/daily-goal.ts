/**
 * A daily review goal per deck (spec 10.110 DGT-001, DGT-002).
 *
 * The goal is aspirational: it is a number the learner chose to aim at, and missing it changes
 * nothing. It never raises the day's work either. The hard ceiling stays with the daily review
 * limit, so when the cap sits below the goal the progress reads as met and says the cap decided;
 * showing 60% against a target the learner was never allowed to reach would be a lie.
 *
 * Progress counts reviews from one ledger, whatever session kind produced them, so a review is a
 * review and the numbers cannot disagree. The suggestion is the deck's own median throughput over a
 * named window, rounded to a kind number: a suggestion without its arithmetic is an authority act.
 */

/** The window the suggestion draws from, in days. Named wherever the suggestion is shown. */
export const GOAL_WINDOW_DAYS = 28

export interface GoalProgress {
  /** `none` when the deck has no goal: no ring, no nag. */
  mode: 'none' | 'progress' | 'met' | 'cap'
  goal: number | null
  /** Reviews done today on this deck, across every session kind. */
  done: number
  /** Whole percent toward the goal, never above 100 and never a debt. */
  percent: number
  /** True when the goal is reached, or when the cap made it unreachable and was reached. */
  met: boolean
  /** True only in `cap`: the cap below the goal decided the day. */
  capDecided: boolean
}

export interface GoalProgressInput {
  goal: number | null | undefined
  done: number
  /** The deck's own daily review limit, when it has one. */
  cap?: number | null
}

const cleanCount = (value: number | null | undefined): number =>
  typeof value === 'number' && Number.isFinite(value) && value > 0 ? Math.floor(value) : 0

/** Today's progress against the deck's goal, with the cap kept honest beside it. */
export function dailyGoalProgress(input: GoalProgressInput): GoalProgress {
  const goal = cleanCount(input.goal)
  const done = cleanCount(input.done)
  if (goal === 0) {
    return { mode: 'none', goal: null, done, percent: 0, met: false, capDecided: false }
  }
  const cap = cleanCount(input.cap)
  if (cap > 0 && cap < goal && done >= cap) {
    return { mode: 'cap', goal, done, percent: 100, met: true, capDecided: true }
  }
  if (done >= goal) {
    return { mode: 'met', goal, done, percent: 100, met: true, capDecided: false }
  }
  return {
    mode: 'progress',
    goal,
    done,
    percent: Math.max(0, Math.min(99, Math.floor((done / goal) * 100))),
    met: false,
    capDecided: false,
  }
}

/** One count per session kind would be two ledgers for one act; the goal sums every kind. */
export function sumGoalReviews(entries: { kind: string; count: number }[]): number {
  return entries.reduce((total, entry) => total + cleanCount(entry.count), 0)
}

/** Round to a number a person would pick: steps of five up to fifty, steps of ten above. */
export function roundToKindNumber(value: number): number {
  const whole = Math.max(1, Math.round(value))
  if (whole <= 50) return Math.max(5, Math.round(whole / 5) * 5)
  return Math.round(whole / 10) * 10
}

export interface GoalSuggestion {
  goal: number
  /** The window the median came from, in days, so the number never arrives unexplained. */
  windowDays: number
  /** The median daily count it was drawn from, unrounded, for the line that names the arithmetic. */
  median: number
}

/**
 * A suggestion drawn from the deck's recent throughput: the median daily review count over the last
 * {@link GOAL_WINDOW_DAYS} days, rounded to a kind number. A deck with no history suggests nothing.
 */
export function suggestDailyGoal(dailyCounts: number[]): GoalSuggestion | null {
  const window = dailyCounts.slice(-GOAL_WINDOW_DAYS).map((count) => cleanCount(count))
  if (window.length === 0) return null
  const studied = window.filter((count) => count > 0)
  if (studied.length === 0) return null
  const sorted = [...studied].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  const median =
    sorted.length % 2 === 1 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2
  return { goal: roundToKindNumber(median), windowDays: GOAL_WINDOW_DAYS, median }
}
