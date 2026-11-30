/**
 * Daily study target from the weekly template (PLN-130). Pure and recomputed on every read:
 * nothing is stored, so two devices with the same inputs show the same numbers (rule 6).
 */
import type { WeeklyPlan } from '../study-plan'

/** Minutes one due review takes. An assumption, shown in the UI copy; not a measured value. */
export const REVIEW_MINUTES_PER_CARD = 0.5

export interface DailyTargetInput {
  plan: WeeklyPlan | null
  /** 0 (Sunday) to 6. */
  weekday: number
  /** Cards due today, overdue included. */
  reviewDue: number
  weeklyMinutes: number
  restDay: number | null
  minutesPerCard?: number
}

export type DailyTargetState = 'rest' | 'plan' | 'review-over-capacity'

export interface DailyTarget {
  state: DailyTargetState
  lessonMinutes: number
  reviewMinutes: number
  /** Lessons plus review. Never above capacity (PLN-126). */
  totalMinutes: number
  /** Minutes per study day: the weekly minutes spread over the study days. */
  capacityMinutes: number
  /** Why the lesson part is smaller than the template, or null. */
  reason: 'review-fills-capacity' | 'trimmed-to-capacity' | null
}

export function dailyCapacity(weeklyMinutes: number, restDay: number | null): number {
  const weekly = Math.max(30, Math.round(weeklyMinutes)) // same floor as buildStudyPlan (rule 3)
  return Math.round(weekly / (restDay === null ? 7 : 6))
}

export function computeDailyTarget(input: DailyTargetInput): DailyTarget {
  const capacity = dailyCapacity(input.weeklyMinutes, input.restDay)
  const perCard = input.minutesPerCard ?? REVIEW_MINUTES_PER_CARD
  const isRestDay = input.restDay !== null && input.weekday === input.restDay
  const template = isRestDay
    ? 0
    : (input.plan?.blocks ?? [])
        .filter((b) => b.day === input.weekday)
        .reduce((sum, b) => sum + b.minutes, 0)
  const wantedReview = Math.round(Math.max(0, input.reviewDue) * perCard)
  const base = { capacityMinutes: capacity }
  if (template === 0 && wantedReview === 0) {
    return {
      ...base,
      state: 'rest',
      lessonMinutes: 0,
      reviewMinutes: 0,
      totalMinutes: 0,
      reason: null,
    }
  }
  if (wantedReview >= capacity) {
    return {
      ...base,
      state: 'review-over-capacity',
      lessonMinutes: 0,
      reviewMinutes: capacity,
      totalMinutes: capacity,
      reason: template > 0 ? 'review-fills-capacity' : null,
    }
  }
  const room = capacity - wantedReview
  const lessons = Math.min(template, room)
  return {
    ...base,
    state: 'plan',
    lessonMinutes: lessons,
    reviewMinutes: wantedReview,
    totalMinutes: lessons + wantedReview,
    reason: lessons < template ? 'trimmed-to-capacity' : null,
  }
}
