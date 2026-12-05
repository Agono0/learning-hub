/**
 * Sitting over sitting for one paper (spec 24/31 ARE-146 attempt-over-attempt
 * trend, ARE-408 section-level trend, ARE-412 analytics empty states). Pure:
 * the caller passes the stored attempts.
 *
 * A learner's real question after a mock is not "what did I score" but "is this
 * getting better, and where". The stored attempts already answer it: each one
 * keeps its score per section and its answers with their timings, so the series
 * here is read, never re-graded.
 *
 * A drill is practice on one section, so it is counted and left out of the
 * series: mixing a twenty-question drill into a paper's trend would show a jump
 * that is an artefact of the shorter paper.
 */
import type { ExamAnswerRecord } from './paper'
import { answerTimings } from './analytics'
import { drillMark } from './drill'
import type { ExamProfileConfig } from './types'

/** One stored sitting, in the shape the trend reads. */
export interface TrendAttemptInput {
  id: number
  startedAt: string
  status: 'running' | 'submitted' | 'expired'
  config: ExamProfileConfig
  /** The paper fraction, 0 to 1, or null while the sitting is open. */
  fraction: number | null
  passed: boolean | null
  /** Per-section fractions, as stored with the score. */
  perSection: readonly { id: string; fraction: number }[]
  answers: readonly ExamAnswerRecord[]
}

export interface TrendPoint {
  attemptId: number
  startedAt: string
  fraction: number | null
  passed: boolean | null
  /** Section id to fraction, for the sections this sitting actually had. */
  sections: Record<string, number>
  /** Median recorded time per question, null when the sitting recorded none. */
  medianMs: number | null
  /** Answers the learner changed at least once. */
  changedAnswers: number
  drill: boolean
}

export interface SectionTrendPoint {
  attemptId: number
  fraction: number
}

export interface SectionTrend {
  id: string
  nameEn: string
  nameAr: string
  points: SectionTrendPoint[]
  latest: number | null
  /** Latest minus the point before it; null with fewer than two points. */
  delta: number | null
  /** The section with the lowest latest fraction, when a caller needs to point at one. */
  weakest: boolean
}

export interface AttemptTrend {
  /** Closed paper sittings, oldest first. Drills are not in here. */
  points: TrendPoint[]
  sections: SectionTrend[]
  /** Latest paper fraction minus the one before it; null with fewer than two. */
  overallDelta: number | null
  /** True once two paper sittings can be compared at all. */
  comparable: boolean
  /** Drills left out of the series, so the count is never silently smaller. */
  drillsExcluded: number
  /** Points that carry a median question time. */
  timedPoints: number
}

function median(values: readonly number[]): number | null {
  if (values.length === 0) return null
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 1 ? sorted[mid]! : Math.round((sorted[mid - 1]! + sorted[mid]!) / 2)
}

/** The series for one paper: its closed sittings, oldest first, drills left out. */
export function buildAttemptTrend(attempts: readonly TrendAttemptInput[]): AttemptTrend {
  const closed = attempts
    .filter((a) => a.status !== 'running')
    .sort((a, b) => a.startedAt.localeCompare(b.startedAt) || a.id - b.id)
  const drills = closed.filter((a) => drillMark(a.config) !== null)
  const papers = closed.filter((a) => drillMark(a.config) === null)

  const points: TrendPoint[] = papers.map((attempt) => {
    const timings = answerTimings(attempt.answers)
    const sections: Record<string, number> = {}
    for (const section of attempt.perSection) sections[section.id] = section.fraction
    return {
      attemptId: attempt.id,
      startedAt: attempt.startedAt,
      fraction: attempt.fraction,
      passed: attempt.passed,
      sections,
      medianMs: median([...timings.values()].map((t) => t.ms)),
      changedAnswers: [...timings.values()].filter((t) => t.changes > 0).length,
      drill: false,
    }
  })

  // Names come from the newest paper, so a renamed section reads as it is now.
  const newest = papers[papers.length - 1]
  const names = new Map<string, { nameEn: string; nameAr: string }>()
  for (const section of newest?.config.sections ?? []) {
    names.set(section.id, { nameEn: section.nameEn, nameAr: section.nameAr })
  }
  const sectionIds = [...new Set(points.flatMap((p) => Object.keys(p.sections)))]

  const sections: SectionTrend[] = sectionIds.map((id) => {
    const sectionPoints = points
      .filter((p) => typeof p.sections[id] === 'number')
      .map((p) => ({ attemptId: p.attemptId, fraction: p.sections[id]! }))
    const latest =
      sectionPoints.length > 0 ? sectionPoints[sectionPoints.length - 1]!.fraction : null
    const previous =
      sectionPoints.length > 1 ? sectionPoints[sectionPoints.length - 2]!.fraction : null
    const named = names.get(id)
    return {
      id,
      nameEn: named?.nameEn ?? id,
      nameAr: named?.nameAr ?? named?.nameEn ?? id,
      points: sectionPoints,
      latest,
      delta: latest !== null && previous !== null ? latest - previous : null,
      weakest: false,
    }
  })

  const latestFractions = sections
    .map((s) => s.latest)
    .filter((f): f is number => typeof f === 'number')
  if (latestFractions.length > 0) {
    const lowest = Math.min(...latestFractions)
    for (const section of sections) section.weakest = section.latest === lowest
  }

  const fractions = points.map((p) => p.fraction).filter((f): f is number => typeof f === 'number')
  const overallDelta =
    fractions.length >= 2
      ? fractions[fractions.length - 1]! - fractions[fractions.length - 2]!
      : null

  return {
    points,
    sections,
    overallDelta,
    comparable: points.length >= 2,
    drillsExcluded: drills.length,
    timedPoints: points.filter((p) => p.medianMs !== null).length,
  }
}
