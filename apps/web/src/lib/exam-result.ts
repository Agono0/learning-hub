/**
 * Effects and verdicts for a graded simulator sitting.
 *
 * One decision point, because the page has four places that read a score: the
 * haptic, the notification, the pass check and the score render. A sitting with
 * no questions carries `totalQuestions === 0`, and a percentage of it is not a
 * result: 0% reads as "you failed every question" when there were none to fail.
 * These helpers make that state explicit so no consumer can compute a score
 * shaped answer from an empty sitting.
 */

export interface GradedSummary {
  score: number
  totalQuestions: number
}

export type HapticBeat = 'light' | 'heavy' | null

export interface ExamResultEffects {
  /** null means: no haptic at all for this sitting. */
  haptic: HapticBeat
  /** false means: no notification at all for this sitting. */
  notification: boolean
}

/** A sitting with no questions has no result to report. */
export function isNotGraded(report: GradedSummary): boolean {
  return report.totalQuestions === 0
}

/** The pass check never passes a sitting that was not graded. */
export function passedScore(report: GradedSummary): boolean {
  return !isNotGraded(report) && report.score >= 70
}

/**
 * Boundary feedback for a submitted sitting. A not-graded sitting produces no
 * haptic and no notification: both would announce a score that does not exist.
 */
export function examResultEffects(report: GradedSummary): ExamResultEffects {
  if (isNotGraded(report)) return { haptic: null, notification: false }
  return { haptic: report.score >= 50 ? 'light' : 'heavy', notification: true }
}
