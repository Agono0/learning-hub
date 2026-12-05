/**
 * The guardian report (spec 20.04 LMS-055).
 *
 * A guardian receives a short report for one period: what was completed, what
 * is overdue with dates, the last graded item with its mark, and one sentence
 * from the teacher if the teacher wrote one. It carries no ranking, no
 * percentile, no class average and no predicted grade, and the teacher's
 * sentence is written by a person and never generated. A period with no
 * activity at all sends a quiet notice instead of an empty report. The learner
 * can read every report sent about them, and a guardian can stop reports at
 * any time.
 *
 * Pure: the caller sends and stores the report.
 */

export const DEFAULT_PERIOD_DAYS = 14
export const SENTENCE_MAX = 300

export interface PeriodReport {
  periodStart: number
  periodEnd: number
  completed: number
  overdue: { itemId: string; label: string; dueAt: number }[]
  lastGrade: { itemId: string; label: string; mark: number; outOf: number } | null
  teacherSentence?: string
}

export type GuardianReport =
  | { kind: 'report'; periodStart: number; periodEnd: number; body: PeriodReport }
  | { kind: 'quiet'; periodStart: number; periodEnd: number }

/** A period with nothing in it sends a quiet notice, not an empty report. */
export function buildReport(report: PeriodReport): GuardianReport {
  const quiet = report.completed === 0 && report.overdue.length === 0 && report.lastGrade === null
  if (quiet) return { kind: 'quiet', periodStart: report.periodStart, periodEnd: report.periodEnd }
  return {
    kind: 'report',
    periodStart: report.periodStart,
    periodEnd: report.periodEnd,
    body: report,
  }
}

/** A teacher sentence is optional and cut at 300 characters; it is never generated. */
export function teacherSentence(text: string | undefined): string | undefined {
  const trimmed = text?.trim()
  if (!trimmed) return undefined
  return trimmed.length <= SENTENCE_MAX ? trimmed : trimmed.slice(0, SENTENCE_MAX).trimEnd()
}

/** Words that would turn a short report into a comparison or a prediction. */
const BANNED = [
  'percentile',
  'class average',
  'rank',
  'ranking',
  'predicted grade',
  'top of the class',
]

export function containsRanking(text: string): boolean {
  const lower = text.toLowerCase()
  return BANNED.some((word) => lower.includes(word))
}

/** A guardian can stop reports at any time; the learner sees the setting. */
export interface ReportSetting {
  learnerId: string
  guardianId: string
  enabled: boolean
  changedAt: number
}

export function reportsAllowed(setting: ReportSetting | null): boolean {
  return setting?.enabled ?? false
}
