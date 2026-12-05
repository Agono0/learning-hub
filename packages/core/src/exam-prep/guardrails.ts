/**
 * Learning HUB: the prep planner's guardrails as visible states (ARE-135), its
 * rest-day rhythm (ARE-136) and the final-days cram switch (ARE-139).
 *
 * The planner already refuses or truncates at its limits; these functions turn
 * each limit into a state a page can show, so nothing is silently shortened and
 * no review lands on a day the learner keeps free without saying so.
 */
import { PREP_DEFAULTS } from './model'

const DAY_MS = 86_400_000

function utcDay(value: string): number {
  return Math.floor(Date.parse(`${value.slice(0, 10)}T00:00:00.000Z`) / DAY_MS)
}

/** Whole days from `now` to the exam date, counting calendar days in UTC. */
export function daysUntil(examDate: string, now: string): number {
  return utcDay(examDate) - utcDay(now)
}

export interface PerDayBounds {
  min: number
  max: number
  /** What the planner uses when the learner has not chosen. */
  defaultValue: number
}

/** The per-day cap a learner may choose (ARE-135 rule 4). */
export function perDayBounds(): PerDayBounds {
  return { min: 1, max: PREP_DEFAULTS.maxPerDay, defaultValue: PREP_DEFAULTS.perDay }
}

/** A chosen cap, held inside the bounds the planner accepts. */
export function clampPerDay(value: number): number {
  const bounds = perDayBounds()
  if (!Number.isFinite(value)) return bounds.defaultValue
  return Math.min(bounds.max, Math.max(bounds.min, Math.round(value)))
}

export type PrepRefusal = 'horizon-too-long'

export interface GuardrailInput {
  /** The exam date, YYYY-MM-DD. */
  examDate: string
  /** Today, YYYY-MM-DD or a full ISO timestamp. */
  now: string
  /** Studied cards the pool would hold before any reduction. */
  cardsConsidered: number
  /** Study days the plan would use, after rest days are taken out. */
  studyDays: number
  /** The learner's per-day cap, if they chose one. */
  perDay?: number
}

export interface GuardrailState {
  /** False only for a horizon the planner refuses outright. */
  planAllowed: boolean
  refusal?: PrepRefusal
  /** Days from today to the exam; negative once it has passed. */
  daysLeft: number
  /** Today or past: there is no plan to make, only the retrospective. */
  expired: boolean
  /** Same-day cram is offered in the expired state (rule 3). */
  cramOffered: boolean
  /** True when the pool was cut to fit the card-day budget (rule 2). */
  poolReduced: boolean
  /** Cards the plan will actually consider. */
  consideredCards: number
  /** The cap in force after clamping. */
  perDay: number
  perDayBounds: PerDayBounds
}

/**
 * The three guardrails in one answer (ARE-135).
 *
 * A horizon past the planner's limit is refused, never shortened: the message
 * says why and no plan is produced. An expired exam returns the expired state
 * with the same-day cram offer instead of an empty plan. A pool too large for
 * the card-day budget is reduced to the weakest cards, and the state says so
 * with the count that will be considered.
 */
export function prepGuardrails(input: GuardrailInput): GuardrailState {
  const daysLeft = daysUntil(input.examDate, input.now)
  const bounds = perDayBounds()
  const perDay = clampPerDay(input.perDay ?? bounds.defaultValue)
  const expired = daysLeft <= 0
  const base: GuardrailState = {
    planAllowed: true,
    daysLeft,
    expired,
    cramOffered: expired,
    poolReduced: false,
    consideredCards: Math.max(0, Math.floor(input.cardsConsidered)),
    perDay,
    perDayBounds: bounds,
  }
  if (expired) return base
  if (daysLeft > PREP_DEFAULTS.maxHorizonDays) {
    return { ...base, planAllowed: false, refusal: 'horizon-too-long', cramOffered: false }
  }
  const studyDays = Math.max(1, Math.floor(input.studyDays))
  const cardDayBudget = PREP_DEFAULTS.maxCardDays
  if (base.consideredCards * studyDays <= cardDayBudget) return base
  const affordable = Math.max(1, Math.floor(cardDayBudget / studyDays))
  return { ...base, poolReduced: true, consideredCards: Math.min(base.consideredCards, affordable) }
}

export interface PlanDayMark {
  date: string
  /** 0 = Sunday, as the planner stores weekdays. */
  weekday: number
  rest: boolean
}

/**
 * The day list with its rest markers (ARE-136 rules 1 and 4). Rest weekdays are
 * marked, never dropped: the page shows the learner which days are free rather
 * than pretending the plan is shorter than it is.
 */
export function markRestDays(
  dates: readonly string[],
  restWeekdays: readonly number[],
): PlanDayMark[] {
  const rest = new Set(restWeekdays.filter((day) => Number.isInteger(day) && day >= 0 && day <= 6))
  return dates.map((date) => {
    const weekday = new Date(`${date.slice(0, 10)}T00:00:00.000Z`).getUTCDay()
    return { date, weekday, rest: rest.has(weekday) }
  })
}

export interface MovedReview {
  /** The date the planner wanted. */
  from: string
  /** The next study day it actually uses. */
  to: string
}

/**
 * Where a review that fell on a rest day goes (rule 3). It moves forward to the
 * next study day and the move is returned, so the day list can show the
 * redistribution instead of quietly changing the date.
 */
export function redistributeFromRest(
  dates: readonly string[],
  restWeekdays: readonly number[],
): MovedReview[] {
  const marks = markRestDays(dates, restWeekdays)
  const moves: MovedReview[] = []
  for (let index = 0; index < marks.length; index += 1) {
    if (!marks[index].rest) continue
    const next = marks.slice(index + 1).find((mark) => !mark.rest)
    if (next) moves.push({ from: marks[index].date, to: next.date })
  }
  return moves
}

export interface CramInput {
  examDate: string
  now: string
  /** Reviews per day during cram. Raised toward the ceiling, never past it. */
  perDay?: number
  /** Days before the exam the switch appears. Default 3. */
  windowDays?: number
}

export interface CramState {
  /** True inside the window before the exam. */
  available: boolean
  /** Whole days left, in the learner's own calendar. */
  daysLeft: number
  /** The cap cram uses, clamped to the planner's ceiling. */
  perDay: number
  /** Cram draws the weakest cards first (ARE-013). */
  draw: 'weakest_first'
  /** It ignores the daily review cap setting, and the page says so (rule 2). */
  ignoresDailyReviewCap: true
  /** Cram never introduces new cards (rule 1). */
  includesNewCards: false
}

/**
 * The final-days switch (ARE-139). Inside the window it offers a higher cap
 * drawn weakest-first, states that it overrides the daily review cap setting,
 * and never brings in new cards. Outside the window it is simply unavailable.
 */
export function cramState(input: CramInput): CramState {
  const windowDays = Math.max(1, Math.floor(input.windowDays ?? 3))
  const daysLeft = daysUntil(input.examDate, input.now)
  const bounds = perDayBounds()
  const requested = Math.max(input.perDay ?? bounds.max, bounds.defaultValue)
  return {
    available: daysLeft >= 0 && daysLeft <= windowDays,
    daysLeft,
    perDay: Math.min(bounds.max, Math.max(bounds.defaultValue, requested)),
    draw: 'weakest_first',
    ignoresDailyReviewCap: true,
    includesNewCards: false,
  }
}
