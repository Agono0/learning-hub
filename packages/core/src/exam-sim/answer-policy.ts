/**
 * Exam simulator: typed Arabic answer matching under a diacritics policy
 * (spec 24/04 ARE-041, ARB-003). Pure; no clock, no IO.
 *
 * Three levels, shared with the deck setting:
 * - `strict`: every mark counts, only whitespace and tatweel are folded;
 * - `ignore-diacritics`: harakat, tanween, shadda, sukun and the superscript
 *   alef are dropped before comparing;
 * - `ignore-diacritics-and-hamza`: also folds alef variants, hamza carriers,
 *   teh marbuta and alef maqsura.
 *
 * Tasks that are about the marks themselves always grade strict, whatever the
 * deck default says, so normalization never hides the error being tested.
 */
import { matchText, type TextMatch } from '../practice/text'

export const DIACRITICS_POLICIES = [
  'strict',
  'ignore-diacritics',
  'ignore-diacritics-and-hamza',
] as const

export type DiacriticsPolicy = (typeof DIACRITICS_POLICIES)[number]

/** Question tasks that grade the marks and therefore force `strict`. */
export const MARK_TASKS = ['marks', 'spelling', 'vocalization'] as const

export type ExamTask = (typeof MARK_TASKS)[number] | 'meaning' | 'translation' | 'recall'

/** Harakat, tanween, shadda, sukun, quranic small marks and the superscript alef. */
const MARKS = /[\u064B-\u065F\u0670\u06D6-\u06ED]/g
const TATWEEL = /\u0640/g
const ALEF_VARIANTS = /[\u0622\u0623\u0625\u0671]/g
const HAMZA_CARRIERS: ReadonlyArray<readonly [RegExp, string]> = [
  [/\u0624/g, '\u0648'], // waw with hamza
  [/\u0626/g, '\u064A'], // yeh with hamza
]
const ARABIC_INDIC = '\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669'
const EXT_ARABIC_INDIC = '\u06F0\u06F1\u06F2\u06F3\u06F4\u06F5\u06F6\u06F7\u06F8\u06F9'

/** The policy that actually applies: mark tasks force strict. */
export function effectivePolicy(
  deckPolicy: DiacriticsPolicy,
  task: ExamTask = 'meaning',
  questionOverride?: DiacriticsPolicy,
): DiacriticsPolicy {
  if ((MARK_TASKS as readonly string[]).includes(task)) return 'strict'
  return questionOverride ?? deckPolicy
}

/** Fold digits to ASCII, collapse whitespace and drop tatweel (all policies). */
function baseFold(input: string): string {
  let out = input.normalize('NFC').replace(TATWEEL, '')
  out = out.replace(/[\u0660-\u0669\u06F0-\u06F9]/g, (ch) => {
    const i = ARABIC_INDIC.indexOf(ch)
    return String(i >= 0 ? i : EXT_ARABIC_INDIC.indexOf(ch))
  })
  return out
    .replace(/[\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Normalize one answer under a policy. */
export function normalizeArabicAnswer(input: string, policy: DiacriticsPolicy): string {
  let out = baseFold(input)
  if (policy === 'strict') return out
  out = out.replace(MARKS, '')
  if (policy === 'ignore-diacritics-and-hamza') {
    out = out
      .replace(ALEF_VARIANTS, '\u0627')
      .replace(/\u0629/g, '\u0647')
      .replace(/\u0649/g, '\u064A')
    for (const [re, to] of HAMZA_CARRIERS) out = out.replace(re, to)
    out = out.replace(/\u0621/g, '')
  }
  return out
}

export interface TypedAnswerResult {
  correct: boolean
  /** The policy that decided it, for the one-line note on the graded review. */
  policyApplied: DiacriticsPolicy
}

/** Grade a typed answer against the accepted answers under the effective policy. */
export function gradeTypedAnswer(
  answer: string,
  accepted: readonly string[],
  deckPolicy: DiacriticsPolicy,
  task: ExamTask = 'meaning',
  questionOverride?: DiacriticsPolicy,
): TypedAnswerResult {
  const policyApplied = effectivePolicy(deckPolicy, task, questionOverride)
  const given = normalizeArabicAnswer(answer, policyApplied)
  if (given === '') return { correct: false, policyApplied }
  const correct = accepted.some((a) => normalizeArabicAnswer(a, policyApplied) === given)
  return { correct, policyApplied }
}

/**
 * Compare a typed answer after this policy's normalisation, then the shared text
 * match (ARE-041). The same fold has to happen before any comparison, or an
 * answer that is right but unvocalised is marked wrong for the marks it omitted.
 * `fuzzy` keeps the shared typo budget; the MCQ branch does not use it.
 */
export function matchTypedAnswer(
  answer: string,
  accepted: readonly string[],
  policy: DiacriticsPolicy = 'ignore-diacritics',
  fuzzy = true,
): TextMatch {
  return matchText(
    normalizeArabicAnswer(answer, policy),
    accepted.map((candidate) => normalizeArabicAnswer(candidate, policy)),
    fuzzy,
  )
}
