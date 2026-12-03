/**
 * Learning HUB: how a running prep plan compares with what was planned
 * (ARE-138) and how it closes when the exam passes (ARE-141).
 *
 * Both are read-only views over what already happened. Nothing here rewrites a
 * past day, and nothing scolds: a missed day is a fact with an option beside it.
 */
import { PREP_DEFAULTS } from './model'

export interface AdherenceDay {
  /** YYYY-MM-DD. */
  date: string
  /** Reviews the plan asked for that day. */
  planned: number
  /** Reviews actually completed that day. */
  completed: number
}

export interface AdherenceState {
  /** Completed over planned across the window, 0 when nothing was planned. */
  completion: number
  /** True when completion is under the drift threshold. */
  drift: boolean
  /** Days considered, the most recent last. */
  windowDays: number
  threshold: number
  /** Reviews still owed across the window. */
  missed: number
  /** The rescale the banner offers: a per-day figure that clears the backlog. */
  suggestedPerDay: number | null
}

/**
 * Adherence over the most recent days (ARE-138 rule 2). Under the threshold the
 * state is `drift` and carries a suggested per-day figure that would clear the
 * missed reviews over the days that remain, so the banner offers a number
 * instead of only a complaint.
 */
export function adherenceState(
  days: readonly AdherenceDay[],
  options: { windowDays?: number; threshold?: number; remainingStudyDays?: number } = {},
): AdherenceState {
  const windowDays = Math.max(1, Math.floor(options.windowDays ?? 7))
  const threshold = options.threshold ?? 0.7
  const window = days.slice(-windowDays)
  const planned = window.reduce((total, day) => total + Math.max(0, day.planned), 0)
  const completed = window.reduce((total, day) => total + Math.max(0, day.completed), 0)
  const completion = planned === 0 ? 0 : completed / planned
  const missed = Math.max(0, planned - completed)
  const remaining = Math.max(1, Math.floor(options.remainingStudyDays ?? windowDays))
  return {
    completion,
    drift: planned > 0 && completion < threshold,
    windowDays,
    threshold,
    missed,
    suggestedPerDay: missed === 0 ? null : Math.ceil(missed / remaining),
  }
}

export interface RollForward {
  /** Reviews carried into the remaining days. */
  carried: number
  /** Extra reviews per remaining day. */
  perDayAdded: number
  /** True when the per-card review limit stopped the roll from growing. */
  cappedByReviewLimit: boolean
}

/**
 * What happens to missed reviews (ARE-138 rule 1): they roll into the days that
 * remain, and the per-card review limit still holds, so a badly missed plan does
 * not turn one card into ten reviews. When the limit bites, the state says so.
 */
export function rollMissedReviews(
  state: Pick<AdherenceState, 'missed'>,
  options: { remainingStudyDays: number; maxReviewsPerCard?: number; plannedPerDay?: number },
): RollForward {
  const limit = options.maxReviewsPerCard ?? PREP_DEFAULTS.maxReviewsPerCard
  const remaining = Math.max(1, Math.floor(options.remainingStudyDays))
  const perDay = Math.max(1, Math.floor(options.plannedPerDay ?? PREP_DEFAULTS.perDay))
  const capacity = limit * remaining * perDay
  const carried = Math.min(state.missed, capacity)
  return {
    carried,
    perDayAdded: Math.ceil(carried / remaining),
    cappedByReviewLimit: state.missed > capacity,
  }
}

export interface WindDownInput {
  examDate: string
  /** Today, YYYY-MM-DD or a full ISO timestamp. */
  now: string
  /** Planned reviews nobody completed. */
  leftoverReviews: number
  plannedTotal: number
  doneTotal: number
  /** The learner's recorded outcome, when the exam reports one (ARE-084). */
  recordedOutcome?: string | null
  /** The plan's own estimate for the exam day, for the side-by-side. */
  estimatedRecall?: number | null
}

export interface WindDown {
  /** True once the exam day has passed or arrived. */
  closed: boolean
  /** Leftovers go back to normal scheduling, not one lump on the next day. */
  leftoverToNormalQueue: number
  asBacklog: false
  retrospective: {
    plannedTotal: number
    doneTotal: number
    /** Recorded outcome as text, or null when the exam has not reported one. */
    recordedOutcome: string | null
    /** The plan's estimate, kept apart from the outcome on purpose. */
    estimatedRecall: number | null
    /** Always stated: the estimate is a recall model output, not a score. */
    estimateIsNotAScore: true
  }
}

/**
 * Closing a plan (ARE-141). The leftover reviews return to ordinary scheduling
 * rather than arriving as a backlog, and the retrospective puts what was planned
 * beside what was done, with the plan's estimate kept visibly apart from any
 * recorded outcome because one is a memory model and the other is a result.
 */
export function windDown(input: WindDownInput): WindDown {
  const examDay = Date.parse(`${input.examDate.slice(0, 10)}T00:00:00.000Z`)
  const today = Date.parse(`${input.now.slice(0, 10)}T00:00:00.000Z`)
  return {
    closed: today >= examDay,
    leftoverToNormalQueue: Math.max(0, Math.floor(input.leftoverReviews)),
    asBacklog: false,
    retrospective: {
      plannedTotal: Math.max(0, Math.floor(input.plannedTotal)),
      doneTotal: Math.max(0, Math.floor(input.doneTotal)),
      recordedOutcome: input.recordedOutcome ?? null,
      estimatedRecall: input.estimatedRecall ?? null,
      estimateIsNotAScore: true,
    },
  }
}
