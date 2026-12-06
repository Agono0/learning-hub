import { type DailyTarget } from '@learning-hub/core/planner/daily-target'

export interface DailyTargetView {
  title: string
  /** Fraction of the day's target, 0..1, for the ring. Only meaningful when total > 0. */
  lessonShare: number
  reviewShare: number
  lines: string[]
}

/** Text for the daily target card (PLN-130 UI): rest state, plan state, review-over-capacity. */
export function dailyTargetView(t: DailyTarget): DailyTargetView {
  if (t.state === 'rest') {
    return {
      title: 'Rest day: nothing planned and nothing due.',
      lessonShare: 0,
      reviewShare: 0,
      lines: [],
    }
  }
  const lines = [`Lessons ${t.lessonMinutes} min`, `Review ${t.reviewMinutes} min`]
  if (t.reason === 'review-fills-capacity')
    lines.push(`Reviews fill your ${t.capacityMinutes} min for today, so lessons are paused.`)
  if (t.reason === 'trimmed-to-capacity')
    lines.push(`Lessons are trimmed to fit your ${t.capacityMinutes} min per day.`)
  const total = t.totalMinutes || 1
  return {
    title: `Today: ${t.totalMinutes} min of ${t.capacityMinutes}`,
    lessonShare: t.lessonMinutes / total,
    reviewShare: t.reviewMinutes / total,
    lines,
  }
}
