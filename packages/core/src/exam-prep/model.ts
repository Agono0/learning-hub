/**
 * Exam prep sprint: a day-by-day review schedule toward an exam date.
 *
 * It is a model run over the learner's real card state. Nothing here changes
 * the scheduler or writes a review. Every figure is an estimate under stated
 * assumptions, and the schedule is a greedy heuristic, not an optimal plan.
 */
import type { ReadinessCard, ReadinessConfidence } from '../readiness/model'

export interface PrepOptions {
  /** Most reviews to plan on a study day. Default 30. */
  perDay?: number
  /** UTC weekdays with no planned reviews, 0 = Sunday. */
  restWeekdays?: readonly number[]
  /** A card is only added to a day when one more review lifts its exam-day recall by at least this much. Default 0.01. */
  minGain?: number
  /** Most times one card may appear in the whole plan. Default 3. */
  maxReviewsPerCard?: number
  /** Most studied cards the planner will consider, lowest exam-day recall first. Default 4000. Keeps a large collection fast. */
  maxCards?: number
  /** Learner's desired retention for the simulated scheduler. */
  desiredRetention?: number
  weights?: readonly number[] | null
  /**
   * Order candidates by exam-day gain per minute of review time instead of raw gain. Default 'gain'.
   * Cram mode (PLN-124) is the only caller that changes it.
   */
  rankBy?: 'gain' | 'gainPerMinute'
  /**
   * Median answer seconds per card id, used by 'gainPerMinute'. A card with no entry is ranked as if
   * its review took one minute, so the order falls back to raw gain for that card.
   */
  answerSeconds?: Readonly<Record<number, number>>
  /**
   * Seconds used for a card with no entry in `answerSeconds`. Cram mode passes the overall median of
   * the measured cards, so an unmeasured card is ranked on a real speed, not a made-up one.
   */
  answerFallbackSeconds?: number
}

/** How a cram plan was ranked, and what it will not promise (PLN-124). */
export interface CramSummary {
  windowDays: number
  daysToExam: number | null
  rankedBy: 'gain-per-minute'
  /** Cards with no usable review time, ranked on the overall median instead. */
  estimatedCards: number
  /** The median those cards used, in seconds. */
  fallbackSeconds: number
  /** The per-day ceiling the plan used. Cram mode never raises it. */
  perDay: number
  honestLine: string
}

export const PREP_DEFAULTS = {
  /** Target recall the plan aims at when the caller names none. */
  targetRecall: 0.85,
  perDay: 30,
  minGain: 0.01,
  maxReviewsPerCard: 3,
  maxPerDay: 500,
  maxCards: 4000,
  /** Hard ceiling on maxCards, whatever a caller asks for. */
  maxCardsCeiling: 8000,
  /** Farthest exam the planner accepts. Longer horizons are refused, not silently shortened. */
  maxHorizonDays: 366,
  /** Upper bound on (cards considered x study days), about 3.5 s of CPU in one request. */
  maxCardDays: 300_000,
} as const

/** One card on one day, in the order to review it. */
export interface PlannedReview {
  cardId: number
  deckId: number
  /** Recall just before this review, as the model expects it that day. */
  recallBefore: number
  /** This card's exam-day recall if this review is made and remembered. */
  examRecallAfter: number
  /** Gain from this review alone, on exam day. */
  gain: number
  /** 1 for the card's first review in the plan, 2 for its second, ... */
  nth: number
}

export interface PlanDay {
  /** UTC calendar date, YYYY-MM-DD. */
  date: string
  rest: boolean
  reviews: PlannedReview[]
  /** Mean exam-day recall over seen cards after this day's reviews, if every planned review so far is made and remembered. */
  meanExamRecallAfter: number
}

export interface PrepSummary {
  studyDays: number
  restDays: number
  plannedReviews: number
  distinctCards: number
  /** Mean exam-day recall if nothing more is reviewed. */
  baseline: number
  /** Mean exam-day recall if the whole plan is followed and every review is remembered. */
  planned: number
  /** Seen cards still below the target on exam day after the plan. */
  belowTarget: number
  seenCards: number
  unseenCards: number
  /** True when days ran out of capacity while reviews with gain >= minGain remained. */
  capacityBound: boolean
  /** True when more studied cards exist than `maxCards`: only the weakest were considered, the rest are counted at their no-review figure. */
  truncated: boolean
  consideredCards: number
}

export interface PrepPlan {
  exam: string
  /** First study day (the day containing `now`). */
  from: string
  targetRecall: number
  days: PlanDay[]
  summary: PrepSummary
  confidence: ReadinessConfidence
  options: Required<Pick<PrepOptions, 'perDay' | 'minGain' | 'maxReviewsPerCard' | 'maxCards'>> & {
    restWeekdays: number[]
  }
  /** True when the exam date is today or past: there is nothing to plan. */
  expired: boolean
  assumptions: string[]
  /** Absent on a normal plan. 'cram' when planCramPrep built it. */
  mode?: 'normal' | 'cram'
  cram?: CramSummary
}

export const PREP_ASSUMPTIONS: readonly string[] = [
  'Recall figures are estimates from the FSRS memory model applied to your review history. They are not validated exam scores and carry no statistical interval.',
  'The schedule assumes every planned review is made on its day and answered Good. A lapse would change later days, and the plan is not re-forecast for you.',
  'Each day is filled greedily with the cards whose review lifts exam-day recall the most. This is a heuristic and not an optimal schedule.',
  'Figures measure recall on the exam day only. A review made earlier or later can show a slightly different number on that one day, so a smaller plan is not evidence of better learning.',
  'Study days run from today up to the day before the exam. A bare exam date counts through the end of that day (UTC).',
  'New cards you have not studied are counted separately and are not planned or treated as forgotten.',
  'Following the plan means doing real reviews, which change your card schedule. Nothing in this plan is applied for you.',
]

export type PrepCard = ReadinessCard
