/**
 * Exam simulator per-type grading (spec 24/04 ARE-044 to ARE-051).
 *
 * Pure: no clock, no IO, no shuffling. Assembly records the option order and
 * the column order the learner actually saw (ARE-012 seed), so grading
 * compares ids only and never positions.
 *
 * Every type answers the same question the scorer asks in `scoring.ts`: how
 * many parts were earned out of how many, and whether the learner touched the
 * question at all. `answered` is the one thing the scorer cannot infer from a
 * fraction: an untouched question never subtracts (ARE-045 rule 3), while a
 * question the learner touched and got fully wrong does.
 *
 * Keys are read from the snapshot frozen at the end instant (ARE-026), so a
 * card edited or deleted after assembly still grades against what was shown.
 */

import {
  type DiacriticsPolicy,
  type ExamTask,
  effectivePolicy,
  normalizeArabicAnswer,
} from './answer-policy'
import { type QuestionOutcome, type ScoringRule, type SectionScore, scoreSection } from './scoring'

export type ExamQuestionType =
  | 'choice'
  | 'multi-choice'
  | 'true-false'
  | 'typed'
  | 'dictation'
  | 'matching'
  | 'ordering'
  | 'fill-blank'
  | 'numeric'

/** A blank in a fill-the-blank question: its own accepted answers and task. */
export interface BlankKey {
  id: string
  accepted: readonly string[]
  task?: ExamTask
  override?: DiacriticsPolicy
}

/** A typed answer key: any accepted answer passes, the first one is canonical. */
export interface TypedKey {
  accepted: readonly string[]
  task?: ExamTask
  override?: DiacriticsPolicy
}

/** The answer key as stored on the frozen question snapshot. */
export type ExamKey =
  | { type: 'choice'; optionId: string }
  | { type: 'multi-choice'; optionIds: readonly string[] }
  | { type: 'true-false'; value: boolean }
  | ({ type: 'typed' } & TypedKey)
  | ({ type: 'dictation' } & TypedKey)
  | { type: 'matching'; pairs: Readonly<Record<string, string>> }
  | { type: 'ordering'; order: readonly string[] }
  | { type: 'fill-blank'; blanks: readonly BlankKey[] }
  | {
      type: 'numeric'
      value: number
      /** Inclusive distance from `value` that still counts as correct. */
      tolerance: number
      unit?: string
      /** Per-question unit aliases; never a global guess (ARE-050 rule 3). */
      acceptedUnits?: readonly string[]
    }

/** What the learner left on the answer row for one question. */
export type ExamAnswerValue =
  | { type: 'choice'; optionId: string | null }
  | { type: 'multi-choice'; optionIds: readonly string[] }
  | { type: 'true-false'; value: boolean | null }
  | { type: 'typed'; text: string }
  | { type: 'dictation'; text: string }
  | { type: 'matching'; pairs: Readonly<Record<string, string | null>> }
  | { type: 'ordering'; order: readonly string[] }
  | { type: 'fill-blank'; blanks: Readonly<Record<string, string>> }
  | { type: 'numeric'; raw: string; unit?: string }

/** One graded question, in the shape the section scorer consumes. */
export interface GradedQuestion extends QuestionOutcome {
  /** Every part right; the review row reads this directly. */
  fullyCorrect: boolean
  /** The policy that decided a typed part (ARE-041), for the one-line note. */
  policyApplied?: DiacriticsPolicy
  /** Set when the answer row and the key disagree on type: a data fault. */
  mismatch?: string
}

const ARABIC_INDIC = '٠١٢٣٤٥٦٧٨٩'
const EXTENDED_ARABIC_INDIC = '۰۱۲۳۴۵۶۷۸۹'
const BIDI_MARKS = /[\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g
/** Grouping separators in both families: comma, Arabic thousands, spaces. */
const GROUP_SEPARATORS = /[,\u066C\s]/g
/** Decimal separator in both families: full stop and Arabic decimal separator. */
const ARABIC_DECIMAL = /\u066B/g

/**
 * Latin case folds; Arabic letters carry no case, so they pass through
 * untouched (ARE-046 rule 2). Applied after normalization, never instead of it.
 */
function foldLatinCase(input: string): string {
  return input.replace(/[A-Z]/g, (ch) => ch.toLowerCase())
}

/**
 * Read a number the learner typed in either digit family (ARE-050 rule 1).
 * Grouping separators are dropped; the two decimal separators are the full
 * stop and U+066B, as CLDR has them, so a comma never turns 1,5 into 1.5.
 * Anything after the number is returned as the typed unit, unfurled.
 */
export function parseExamNumber(raw: string): { value: number; unit: string } | null {
  let text = raw.replace(BIDI_MARKS, '').trim()
  if (text === '') return null
  text = text.replace(/[٠-٩۰-۹]/g, (ch) => {
    const arabic = ARABIC_INDIC.indexOf(ch)
    return String(arabic >= 0 ? arabic : EXTENDED_ARABIC_INDIC.indexOf(ch))
  })
  const match = /^([+-]?)(\d[\d.,\u066B\u066C\s]*)(.*)$/.exec(text)
  if (!match) return null
  const digits = match[2].replace(GROUP_SEPARATORS, '').replace(ARABIC_DECIMAL, '.')
  if (!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(digits)) return null
  const value = (match[1] === '-' ? -1 : 1) * Number(digits)
  if (!Number.isFinite(value)) return null
  return { value, unit: match[3].trim() }
}

/** Compare a typed unit against the key's unit and its per-question aliases. */
function sameUnit(given: string, expected: string, accepted: readonly string[]): boolean {
  const fold = (unit: string) =>
    foldLatinCase(normalizeArabicAnswer(unit, 'ignore-diacritics-and-hamza'))
  const left = fold(given)
  if (left === '') return false
  return [expected, ...accepted].some((unit) => fold(unit) === left)
}

/** One typed comparison under the effective policy (ARE-041, ARE-046). */
function matchTyped(
  text: string,
  key: TypedKey,
  deckPolicy: DiacriticsPolicy,
): { correct: boolean; policyApplied: DiacriticsPolicy } {
  const policyApplied = effectivePolicy(deckPolicy, key.task ?? 'meaning', key.override)
  const given = foldLatinCase(normalizeArabicAnswer(text, policyApplied))
  if (given === '') return { correct: false, policyApplied }
  const correct = key.accepted.some(
    (accepted) => foldLatinCase(normalizeArabicAnswer(accepted, policyApplied)) === given,
  )
  return { correct, policyApplied }
}

function sameSet(a: readonly string[], b: readonly string[]): boolean {
  const left = new Set(a)
  const right = new Set(b)
  if (left.size !== right.size) return false
  for (const value of left) if (!right.has(value)) return false
  return true
}

function unanswered(totalParts: number, mismatch?: string): GradedQuestion {
  return {
    answered: false,
    correctParts: 0,
    totalParts,
    fullyCorrect: false,
    ...(mismatch ? { mismatch } : {}),
  }
}

/** Single-answer choice grades by exact option id (ARE-044 rule 1). */
export function gradeChoice(
  key: Extract<ExamKey, { type: 'choice' }>,
  answer: Extract<ExamAnswerValue, { type: 'choice' }>,
): GradedQuestion {
  const chosen = answer.optionId ?? ''
  const answered = chosen !== ''
  const correct = answered && chosen === key.optionId
  return { answered, correctParts: correct ? 1 : 0, totalParts: 1, fullyCorrect: correct }
}

/**
 * Multi-select choice (ARE-044 rule 2). All-or-nothing wants the exact set;
 * per-part mode credits each right option and lets a wrong selection cancel a
 * right one, never going below zero.
 */
export function gradeMultiChoice(
  key: Extract<ExamKey, { type: 'multi-choice' }>,
  answer: Extract<ExamAnswerValue, { type: 'multi-choice' }>,
  perPart: boolean,
): GradedQuestion {
  const totalParts = Math.max(1, key.optionIds.length)
  const chosen = [...new Set(answer.optionIds.filter((id) => id !== ''))]
  if (chosen.length === 0) return unanswered(totalParts)
  if (!perPart) {
    const correct = sameSet(chosen, key.optionIds)
    return {
      answered: true,
      correctParts: correct ? totalParts : 0,
      totalParts,
      fullyCorrect: correct,
    }
  }
  const keyed = new Set(key.optionIds)
  let earned = 0
  for (const id of chosen) earned += keyed.has(id) ? 1 : -1
  const correctParts = Math.min(Math.max(0, earned), totalParts)
  return { answered: true, correctParts, totalParts, fullyCorrect: correctParts === totalParts }
}

/** True or false grades by exact boolean; a blank answer is unanswered (ARE-045). */
export function gradeTrueFalse(
  key: Extract<ExamKey, { type: 'true-false' }>,
  answer: Extract<ExamAnswerValue, { type: 'true-false' }>,
): GradedQuestion {
  const answered = typeof answer.value === 'boolean'
  const correct = answered && answer.value === key.value
  return { answered, correctParts: correct ? 1 : 0, totalParts: 1, fullyCorrect: correct }
}

/** Typed answer under the deck's policy (ARE-046); dictation grades the same way. */
export function gradeTyped(
  key: TypedKey,
  text: string,
  deckPolicy: DiacriticsPolicy,
): GradedQuestion {
  const answered = text.trim() !== ''
  const { correct, policyApplied } = matchTyped(text, key, deckPolicy)
  return {
    answered,
    correctParts: correct ? 1 : 0,
    totalParts: 1,
    fullyCorrect: answered && correct,
    policyApplied,
  }
}

/**
 * Matching grades each pair by its pair id, so shuffled columns grade right
 * (ARE-047 rule 1). A source left unpaired is wrong in all-or-nothing mode and
 * earns nothing per part; the question as a whole was still attempted.
 */
export function gradeMatching(
  key: Extract<ExamKey, { type: 'matching' }>,
  answer: Extract<ExamAnswerValue, { type: 'matching' }>,
  perPart: boolean,
): GradedQuestion {
  const sources = Object.keys(key.pairs)
  const totalParts = Math.max(1, sources.length)
  const answered = sources.some((source) => (answer.pairs[source] ?? '') !== '')
  if (!answered) return unanswered(totalParts)
  let correctParts = 0
  for (const source of sources) if (answer.pairs[source] === key.pairs[source]) correctParts += 1
  const fullyCorrect = correctParts === sources.length
  if (!perPart) {
    return {
      answered: true,
      correctParts: fullyCorrect ? totalParts : 0,
      totalParts,
      fullyCorrect,
    }
  }
  return {
    answered: true,
    correctParts: Math.min(correctParts, totalParts),
    totalParts,
    fullyCorrect,
  }
}

/**
 * Ordering grades the exact sequence all-or-nothing, or counts items sitting in
 * their absolute correct position per part (ARE-048 rules 1 and 2).
 */
export function gradeOrdering(
  key: Extract<ExamKey, { type: 'ordering' }>,
  answer: Extract<ExamAnswerValue, { type: 'ordering' }>,
  perPart: boolean,
): GradedQuestion {
  const expected = key.order
  const totalParts = Math.max(1, expected.length)
  const given = answer.order.filter((id) => id !== '')
  if (given.length === 0) return unanswered(totalParts)
  const exact =
    given.length === expected.length && expected.every((id, index) => given[index] === id)
  if (!perPart) {
    return { answered: true, correctParts: exact ? totalParts : 0, totalParts, fullyCorrect: exact }
  }
  let inPlace = 0
  for (let index = 0; index < expected.length; index += 1) {
    if (given[index] === expected[index]) inPlace += 1
  }
  return {
    answered: true,
    correctParts: Math.min(inPlace, totalParts),
    totalParts,
    fullyCorrect: exact,
  }
}

/** Each blank grades as its own typed answer, per blank credit (ARE-049). */
export function gradeFillBlank(
  key: Extract<ExamKey, { type: 'fill-blank' }>,
  answer: Extract<ExamAnswerValue, { type: 'fill-blank' }>,
  perPart: boolean,
  deckPolicy: DiacriticsPolicy,
): GradedQuestion {
  const totalParts = Math.max(1, key.blanks.length)
  const answered = key.blanks.some((blank) => (answer.blanks[blank.id] ?? '').trim() !== '')
  if (!answered) return unanswered(totalParts)
  let policyApplied: DiacriticsPolicy | undefined
  let correctParts = 0
  for (const blank of key.blanks) {
    const match = matchTyped(answer.blanks[blank.id] ?? '', blank, deckPolicy)
    policyApplied = match.policyApplied
    if (match.correct) correctParts += 1
  }
  const fullyCorrect = correctParts === key.blanks.length
  const earned = perPart ? correctParts : fullyCorrect ? totalParts : 0
  return {
    answered: true,
    correctParts: Math.min(earned, totalParts),
    totalParts,
    fullyCorrect,
    ...(policyApplied ? { policyApplied } : {}),
  }
}

/**
 * Numeric answers parse in both digit families, then compare inside the
 * inclusive tolerance; a unit key compares the folded unit too (ARE-050).
 */
export function gradeNumeric(
  key: Extract<ExamKey, { type: 'numeric' }>,
  answer: Extract<ExamAnswerValue, { type: 'numeric' }>,
): GradedQuestion {
  const parsed = parseExamNumber(answer.raw)
  const answered = answer.raw.trim() !== ''
  if (!answered || !parsed) return { answered, correctParts: 0, totalParts: 1, fullyCorrect: false }
  const within = Math.abs(parsed.value - key.value) <= Math.abs(key.tolerance)
  const unitOk = key.unit
    ? sameUnit(parsed.unit || (answer.unit ?? ''), key.unit, key.acceptedUnits ?? [])
    : true
  const correct = within && unitOk
  return { answered: true, correctParts: correct ? 1 : 0, totalParts: 1, fullyCorrect: correct }
}

type Grader = (
  key: ExamKey,
  answer: ExamAnswerValue,
  perPart: boolean,
  deckPolicy: DiacriticsPolicy,
) => GradedQuestion

type KeyOf<T extends ExamQuestionType> = Extract<ExamKey, { type: T }>
type AnswerOf<T extends ExamQuestionType> = Extract<ExamAnswerValue, { type: T }>

/** One grader per type; each cast names the member it hands to its grader. */
const GRADERS: Record<ExamQuestionType, Grader> = {
  choice: (key, answer) => gradeChoice(key as KeyOf<'choice'>, answer as AnswerOf<'choice'>),
  'multi-choice': (key, answer, perPart) =>
    gradeMultiChoice(key as KeyOf<'multi-choice'>, answer as AnswerOf<'multi-choice'>, perPart),
  'true-false': (key, answer) =>
    gradeTrueFalse(key as KeyOf<'true-false'>, answer as AnswerOf<'true-false'>),
  typed: (key, answer, _perPart, deckPolicy) =>
    gradeTyped(key as KeyOf<'typed'>, (answer as AnswerOf<'typed'>).text, deckPolicy),
  dictation: (key, answer, _perPart, deckPolicy) =>
    gradeTyped(key as KeyOf<'dictation'>, (answer as AnswerOf<'dictation'>).text, deckPolicy),
  matching: (key, answer, perPart) =>
    gradeMatching(key as KeyOf<'matching'>, answer as AnswerOf<'matching'>, perPart),
  ordering: (key, answer, perPart) =>
    gradeOrdering(key as KeyOf<'ordering'>, answer as AnswerOf<'ordering'>, perPart),
  'fill-blank': (key, answer, perPart, deckPolicy) =>
    gradeFillBlank(
      key as KeyOf<'fill-blank'>,
      answer as AnswerOf<'fill-blank'>,
      perPart,
      deckPolicy,
    ),
  numeric: (key, answer) => gradeNumeric(key as KeyOf<'numeric'>, answer as AnswerOf<'numeric'>),
}

/**
 * Grade one question. `rule` supplies the partial-credit mode, so the same call
 * site works for a section graded all-or-nothing and one graded per part.
 */
export function gradeQuestion(
  key: ExamKey,
  answer: ExamAnswerValue | null | undefined,
  rule: ScoringRule,
  deckPolicy: DiacriticsPolicy = 'ignore-diacritics',
): GradedQuestion {
  if (!answer) return unanswered(1)
  if (answer.type !== key.type) {
    return unanswered(1, `key is ${key.type}, answer is ${answer.type}`)
  }
  return GRADERS[key.type](key, answer, rule.partialCredit === 'per_part', deckPolicy)
}

export interface GradedSection {
  outcomes: GradedQuestion[]
  score: SectionScore
}

/** Grade a whole section and score it, in one pass over the frozen answers. */
export function gradeSection(
  items: ReadonlyArray<{ key: ExamKey; answer?: ExamAnswerValue | null }>,
  rule: ScoringRule,
  deckPolicy: DiacriticsPolicy = 'ignore-diacritics',
): GradedSection {
  const outcomes = items.map((item) => gradeQuestion(item.key, item.answer, rule, deckPolicy))
  return { outcomes, score: scoreSection(outcomes, rule) }
}
