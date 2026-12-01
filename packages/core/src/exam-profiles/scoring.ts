/**
 * Paper scoring under a profile's rule (spec 24/04 ARE-042, ARE-043, 24/01
 * ARE-004 and ARE-005). Pure.
 *
 * Section scores come from `exam-sim/scoring.ts` (one question rule, thousandths
 * of a point, rounding once per section). This module combines the sections into
 * the paper total, applies the profile's section weights, and classifies the
 * result into a pass value and a band.
 *
 * The rule that produced a score is stored with the attempt, so editing the
 * profile later never rewrites history (ARE-006).
 */
import { scoreSection, type ScoringRule } from '../exam-sim/scoring'
import type { ExamBand, ExamProfileConfig, ExamQuestionOutcome } from './types'

export interface SectionOutcome {
  id: string
  outcomes: readonly ExamQuestionOutcome[]
}

export interface SectionScoreLine {
  id: string
  /** Points earned, deductions already applied, never below zero. */
  score: number
  /** Points the section could earn at best. */
  max: number
  /** `score / max`, 0 when the section has no questions. */
  fraction: number
  gross: number
  deductions: number
}

export interface PaperScore {
  perSection: SectionScoreLine[]
  points: number
  maxPoints: number
  /** Weighted fraction of the total, 0 to 1. */
  fraction: number
  /** Band the fraction falls in, or null when the profile declares none. */
  band: ExamBand | null
  /** Pass value under the profile's threshold, or null when it has none. */
  passed: boolean | null
}

/** The single-question rule the profile implies. */
export function scoringRuleFor(config: ExamProfileConfig): ScoringRule {
  return {
    pointsPerQuestion: config.scoring.pointsPerQuestion,
    negativeFraction: config.scoring.negativeFraction,
    partialCredit: config.scoring.partialCredit,
  }
}

/** The band containing `fraction`, or null when no band matches. */
export function classifyBand(fraction: number, bands: readonly ExamBand[]): ExamBand | null {
  if (bands.length === 0) return null
  const clamped = Math.min(1, Math.max(0, fraction))
  return bands.find((b) => clamped >= b.from && clamped <= b.to) ?? null
}

/** Score every section and combine them into the paper total. */
export function scorePaper(
  config: ExamProfileConfig,
  sections: readonly SectionOutcome[],
): PaperScore {
  const rule = scoringRuleFor(config)
  const perSection: SectionScoreLine[] = sections.map((s) => {
    const scored = scoreSection(s.outcomes, rule)
    const max = Math.round(rule.pointsPerQuestion * s.outcomes.length * 1000) / 1000
    return {
      id: s.id,
      score: scored.final,
      max,
      fraction: max > 0 ? scored.final / max : 0,
      gross: scored.gross,
      deductions: scored.deductions,
    }
  })

  const weights = config.scoring.sectionWeights
  const points = perSection.reduce((acc, s) => acc + s.score, 0)
  const maxPoints = perSection.reduce((acc, s) => acc + s.max, 0)
  const fraction = weights
    ? perSection.reduce((acc, s) => acc + (weights[s.id] ?? 0) * s.fraction, 0)
    : maxPoints > 0
      ? points / maxPoints
      : 0

  const rounded = Math.round(Math.min(1, Math.max(0, fraction)) * 1000) / 1000
  const passFraction = config.scoring.passFraction
  return {
    perSection,
    points: Math.round(points * 100) / 100,
    maxPoints: Math.round(maxPoints * 100) / 100,
    fraction: rounded,
    band: classifyBand(rounded, config.scoring.bands),
    passed: passFraction === null ? null : rounded >= passFraction,
  }
}
