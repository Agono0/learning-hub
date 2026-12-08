import { type DailyTarget } from '@learning-hub/core/planner/daily-target'

/** One translated line: the key its lane owns, and the numbers it reads. */
export interface DailyTargetViewLine {
  key: string
  params: Record<string, number>
}

export interface DailyTargetView {
  /** The headline, as a key and its numbers - the card renders it in the reader's language. */
  title: DailyTargetViewLine
  /** Fraction of the day's target, 0..1, for the ring. Only meaningful when total > 0. */
  lessonShare: number
  reviewShare: number
  lines: DailyTargetViewLine[]
}

/**
 * Text for the daily target card (PLN-130 UI): rest state, plan state, review-over-capacity.
 *
 * It used to return English prose, so an Arabic learner read "Today: 120 min of 120" and "Lessons 90
 * min" on an Arabic page. The words now come from the `l11b-planner-day` lane and this module only
 * decides which line and which numbers; the card translates.
 */
export function dailyTargetView(t: DailyTarget): DailyTargetView {
  if (t.state === 'rest') {
    return {
      title: { key: 'planner.day.targetRest', params: {} },
      lessonShare: 0,
      reviewShare: 0,
      lines: [],
    }
  }
  const lines: DailyTargetViewLine[] = [
    { key: 'planner.day.targetLessons', params: { minutes: t.lessonMinutes } },
    { key: 'planner.day.targetReview', params: { minutes: t.reviewMinutes } },
  ]
  if (t.reason === 'review-fills-capacity')
    lines.push({ key: 'planner.day.targetReviewFills', params: { minutes: t.capacityMinutes } })
  if (t.reason === 'trimmed-to-capacity')
    lines.push({ key: 'planner.day.targetTrimmed', params: { minutes: t.capacityMinutes } })
  const total = t.totalMinutes || 1
  return {
    title: {
      key: 'planner.day.targetTitle',
      params: { total: t.totalMinutes, capacity: t.capacityMinutes },
    },
    lessonShare: t.lessonMinutes / total,
    reviewShare: t.reviewMinutes / total,
    lines,
  }
}
