/**
 * Exam simulator grading lifecycle and regrade (spec 24/04 ARE-040, ARE-053,
 * ARE-054). Pure: no clock, no IO, no storage.
 *
 * Two ideas hold the module together.
 *
 * First, an attempt is graded once and every later correction is a new result
 * version beside the old one, never an edit. A learner who saw a score keeps
 * seeing it as history, with the note that it changed and why.
 *
 * Second, regrading is a plan, not a write: the caller asks what would change
 * and by how much, then decides whether to commit it. That is what makes the
 * owner's action safe to offer with a count beside it.
 */

import type { DiacriticsPolicy } from './answer-policy'
import { type ExamAnswerValue, type ExamKey, type GradedQuestion, gradeQuestion } from './grading'
import { type QuestionOutcome, type ScoringRule, type SectionScore, scoreSection } from './scoring'

/** The states every attempt passes through (ARE-040 rule 1). */
export const GRADING_STATES = ['submitted', 'grading', 'graded', 'grading_failed'] as const

export type GradingState = (typeof GRADING_STATES)[number]

/** Why a result version exists, in the learner's terms. */
export const RESULT_REASONS = ['initial', 'answer_key_corrected', 'teacher_override'] as const

export type ResultReason = (typeof RESULT_REASONS)[number]

/** A grading pass may start from a fresh submission or from a failed one. */
export function canStartGrading(state: GradingState): boolean {
  return state === 'submitted' || state === 'grading_failed'
}

/**
 * Move the attempt along. A run that finished is final until someone asks for
 * a regrade, so `graded` only leaves through an explicit new version, and a
 * failure keeps the answers for the retry (ARE-040 rules 1 and 2).
 */
export function nextGradingState(
  state: GradingState,
  event: 'start' | 'finish' | 'fail',
): GradingState {
  if (event === 'start') {
    if (!canStartGrading(state)) {
      throw new Error(`grading cannot start from ${state}`)
    }
    return 'grading'
  }
  if (state !== 'grading') {
    throw new Error(`grading cannot ${event} from ${state}`)
  }
  return event === 'finish' ? 'graded' : 'grading_failed'
}

/** One question's outcome inside a stored result version. */
export interface QuestionResult {
  /** The question's stable id, so statistics survive re-edits (ARE-211). */
  stableId: string
  answered: boolean
  correctParts: number
  totalParts: number
  /** Set when a teacher overrode the machine grade (ARE-054). */
  overridden?: boolean
  /** The credit the teacher gave, from 0 to 1, when the question was overridden. */
  overrideCredit?: number
}

/** One stored result version: what the attempt scored and why it was written. */
export interface ResultVersion {
  version: number
  reason: ResultReason
  score: SectionScore
  questions: QuestionResult[]
  /** The note the learner reads on their results screen (ARE-053 rule 3). */
  note: string
  createdAt: string
}

/** A teacher's judgement on one question (ARE-054 rule 1). */
export interface ScoreOverride {
  stableId: string
  /** `correct`, `wrong`, or a fraction of the question's credit from 0 to 1. */
  credit: 'correct' | 'wrong' | number
  /** Required one-line reason; the learner reads it verbatim. */
  reason: string
}

/**
 * An override needs a real reason and a credit that means something
 * (ARE-054 rule 1). Empty text is refused rather than stored as a blank note.
 */
export function validateOverride(override: ScoreOverride): string | null {
  if (override.reason.trim() === '') return 'reason is required'
  if (override.reason.length > 280) return 'reason is longer than 280 characters'
  if (override.credit === 'correct' || override.credit === 'wrong') return null
  if (!Number.isFinite(override.credit)) return 'credit must be correct, wrong or a fraction'
  if (override.credit < 0 || override.credit > 1) return 'credit fraction must be from 0 to 1'
  return null
}

/** The fraction of a question an override earns, out of 1. */
export function overrideFraction(credit: ScoreOverride['credit']): number {
  if (credit === 'correct') return 1
  if (credit === 'wrong') return 0
  return credit
}

/** One graded question plus what the learner answered, as regrading needs it. */
export interface GradedAnswerRow {
  stableId: string
  answer: ExamAnswerValue | null
  outcome: GradedQuestion
}

/** Grade a whole paper into per-question rows, ready to be stored or regraded. */
export function gradePaper(
  items: ReadonlyArray<{ stableId: string; key: ExamKey; answer?: ExamAnswerValue | null }>,
  rule: ScoringRule,
  deckPolicy: DiacriticsPolicy = 'ignore-diacritics',
): GradedAnswerRow[] {
  return items.map((item) => ({
    stableId: item.stableId,
    answer: item.answer ?? null,
    outcome: gradeQuestion(item.key, item.answer, rule, deckPolicy),
  }))
}

/** Turn outcomes into the stored shape, carrying overrides across a regrade. */
export function toQuestionResults(
  rows: ReadonlyArray<{ stableId: string; outcome: QuestionOutcome }>,
  overrides: readonly ScoreOverride[] = [],
): QuestionResult[] {
  const byId = new Map(overrides.map((override) => [override.stableId, override]))
  return rows.map((row) => {
    const override = byId.get(row.stableId)
    return {
      stableId: row.stableId,
      answered: row.outcome.answered,
      correctParts: row.outcome.correctParts,
      totalParts: row.outcome.totalParts,
      ...(override ? { overridden: true, overrideCredit: overrideFraction(override.credit) } : {}),
    }
  })
}

/**
 * A fractional credit is expressed in thousandths for scoring only, because
 * `scoreSection` floors whole parts and half of a single-answer question has no
 * whole part to give. Display keeps the question's own part count.
 */
const OVERRIDE_SCALE = 1000

/**
 * Apply teacher overrides and rescore (ARE-054 rule 2). The override replaces
 * the question's earned credit, so the total recomputes under the profile rule
 * exactly as a machine grade would.
 */
export function applyOverrides(
  rows: ReadonlyArray<{ stableId: string; outcome: GradedQuestion }>,
  overrides: readonly ScoreOverride[],
  rule: ScoringRule,
): { outcomes: GradedQuestion[]; score: SectionScore } {
  const byId = new Map<string, ScoreOverride>()
  for (const override of overrides) {
    const bad = validateOverride(override)
    if (bad) throw new Error(`override for ${override.stableId}: ${bad}`)
    byId.set(override.stableId, override)
  }
  const outcomes: GradedQuestion[] = []
  const scored: QuestionOutcome[] = []
  for (const row of rows) {
    const override = byId.get(row.stableId)
    if (!override) {
      outcomes.push(row.outcome)
      scored.push(row.outcome)
      continue
    }
    const fraction = overrideFraction(override.credit)
    const totalParts = Math.max(1, row.outcome.totalParts)
    outcomes.push({
      ...row.outcome,
      answered: true,
      correctParts: Math.round(fraction * totalParts),
      fullyCorrect: fraction === 1,
    })
    scored.push({
      answered: true,
      correctParts: Math.round(fraction * totalParts * OVERRIDE_SCALE),
      totalParts: totalParts * OVERRIDE_SCALE,
    })
  }
  return { outcomes, score: scoreSection(scored, rule) }
}

export interface RegradeItem {
  stableId: string
  answer?: ExamAnswerValue | null
  /** The key the attempt was graded against. */
  oldKey: ExamKey
  /** The corrected key; the same key when the question did not change. */
  newKey: ExamKey
}

export interface RegradePlan {
  /** Questions whose verdict actually changed, by stable id (ARE-053 rule 1). */
  changedQuestions: string[]
  before: SectionScore
  after: SectionScore
  /** True when the total moved, which is what the owner's action counts. */
  changed: boolean
}

/**
 * Plan a regrade after an answer-key fix (ARE-053). Only questions whose
 * verdict changed are listed, and the total is recomputed under the same rule,
 * so the owner sees exactly how many scores move before committing anything.
 */
export function planRegrade(
  items: readonly RegradeItem[],
  rule: ScoringRule,
  deckPolicy: DiacriticsPolicy = 'ignore-diacritics',
): RegradePlan {
  const before = items.map((item) => gradeQuestion(item.oldKey, item.answer, rule, deckPolicy))
  const after = items.map((item) => gradeQuestion(item.newKey, item.answer, rule, deckPolicy))
  const changedQuestions: string[] = []
  for (let index = 0; index < items.length; index += 1) {
    const was = before[index]!
    const now = after[index]!
    if (was.correctParts !== now.correctParts || was.answered !== now.answered) {
      changedQuestions.push(items[index]!.stableId)
    }
  }
  const beforeScore = scoreSection(before, rule)
  const afterScore = scoreSection(after, rule)
  return {
    changedQuestions,
    before: beforeScore,
    after: afterScore,
    changed: beforeScore.final !== afterScore.final || beforeScore.gross !== afterScore.gross,
  }
}

/** The note the learner reads when their score changed (ARE-053 rule 3). */
export function regradeNote(before: SectionScore, after: SectionScore): string {
  return `Score updated after an answer key correction: ${before.final} to ${after.final}.`
}

/** The next version number for an attempt's results, starting at 1. */
export function nextResultVersion(versions: readonly { version: number }[]): number {
  return versions.reduce((highest, entry) => Math.max(highest, entry.version), 0) + 1
}

/** The version a learner should see: the newest one (ARE-053 rule 2). */
export function latestResultVersion<T extends { version: number }>(
  versions: readonly T[],
): T | null {
  if (versions.length === 0) return null
  return versions.reduce((newest, entry) => (entry.version > newest.version ? entry : newest))
}
