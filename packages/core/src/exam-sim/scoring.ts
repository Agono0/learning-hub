/**
 * Exam simulator scoring math (spec 24/04 ARE-042 negative marking, ARE-043
 * partial credit). Pure. Scores are kept in thousandths of a point so
 * fractions such as one third never drift through float sums.
 */

export interface ScoringRule {
  /** Points each correct question is worth. */
  pointsPerQuestion: number
  /** Fraction subtracted for a fully wrong answer: 0 up to but excluding 1. */
  negativeFraction: number
  /** Per type: `per_part` credits each correct part, `none` is all or nothing. */
  partialCredit: 'none' | 'per_part'
}

export interface QuestionOutcome {
  /** Unanswered questions never subtract. */
  answered: boolean
  /** Parts answered correctly, and parts in all (1 and 1 for a single answer). */
  correctParts: number
  totalParts: number
}

export interface SectionScore {
  gross: number
  deductions: number
  final: number
}

const MILLI = 1000

export function validateScoringRule(rule: ScoringRule): string | null {
  if (!Number.isFinite(rule.pointsPerQuestion) || rule.pointsPerQuestion <= 0) {
    return 'pointsPerQuestion must be above 0'
  }
  if (
    !Number.isFinite(rule.negativeFraction) ||
    rule.negativeFraction < 0 ||
    rule.negativeFraction >= 1
  ) {
    return 'negativeFraction must be from 0 up to, not including, 1'
  }
  return null
}

/** Earned fraction (0 to 1) for one question under the rule. */
export function earnedFraction(q: QuestionOutcome, rule: ScoringRule): number {
  if (!q.answered || q.totalParts < 1) return 0
  const correct = Math.min(Math.max(0, Math.floor(q.correctParts)), q.totalParts)
  if (correct === q.totalParts) return 1
  if (rule.partialCredit === 'per_part') return correct / q.totalParts
  return 0
}

/**
 * Score a section: gross points, deductions and the final score. Negative
 * marking applies to fully wrong answered questions only (never to partly
 * right ones), and the section never falls below zero.
 */
export function scoreSection(
  questions: readonly QuestionOutcome[],
  rule: ScoringRule,
): SectionScore {
  const bad = validateScoringRule(rule)
  if (bad) throw new Error(bad)
  const unit = Math.round(rule.pointsPerQuestion * MILLI)
  let gross = 0
  let deductions = 0
  for (const q of questions) {
    const fraction = earnedFraction(q, rule)
    gross += fraction * unit
    const fullyWrong =
      q.answered && fraction === 0 && !(rule.partialCredit === 'per_part' && q.correctParts > 0)
    if (fullyWrong) deductions += unit * rule.negativeFraction
  }
  // Round once, after summing, so thirds do not drift question by question.
  gross = Math.round(gross)
  deductions = Math.round(deductions)
  const final = Math.max(0, gross - deductions)
  return {
    gross: gross / MILLI,
    deductions: Math.min(deductions, gross) / MILLI,
    final: final / MILLI,
  }
}
