import type { PaceResult } from '@learning-hub/core/exam-prep/pace'

export type PaceTone = 'ok' | 'warn' | 'neutral'

/** The one-line pace text and its tone for each state (PLN-121 UI). Numbers come first. */
export function paceLine(p: PaceResult): { tone: PaceTone; text: string; detail: string | null } {
  const est =
    p.estimatedLessons > 0
      ? `${p.estimatedLessons} lesson${p.estimatedLessons === 1 ? '' : 's'} estimated at ${p.medianMinutes || 30} min`
      : null
  const moved =
    p.change === null || p.change === 0
      ? ''
      : p.change < 0
        ? ` (${Math.abs(p.change)} min/day lower than before)`
        : ` (${p.change} min/day higher than before)`
  switch (p.state) {
    case 'past':
      return { tone: 'neutral', text: 'This exam has passed.', detail: null }
    case 'review-only':
      return { tone: 'ok', text: 'All lessons are done. Only review remains.', detail: null }
    case 'no-time':
      return {
        tone: 'warn',
        text: `No study days left for ${p.remainingMinutes} min of lessons.`,
        detail: est,
      }
    case 'on-pace':
      return {
        tone: 'ok',
        text: `On pace: ${p.minutesPerDay} min per study day for ${p.studyDaysLeft} days${moved}.`,
        detail: est,
      }
    case 'behind':
      return {
        tone: 'warn',
        text: `Behind by ${p.deficitPerDay} min per day (${p.overPercent}% over your ${p.capacityPerDay} min): ${p.minutesPerDay} min per study day for ${p.studyDaysLeft} days${moved}.`,
        detail: est,
      }
  }
}
