/**
 * A paper built from a profile, and its grading (spec 24/02 ARE-010 to ARE-012,
 * 24/03 ARE-024 to ARE-026, 24/04 ARE-040 to ARE-043). Pure: the seed, the
 * clock instants and the deck policy are all injected.
 *
 * `buildPaper` turns a profile plus a card pool into the sections and questions
 * one sitting shows, and returns the assembly report so a short pool is
 * reported rather than hidden. `gradePaper` scores the answers against the same
 * paper with the profile's rule, keeps answers saved after the end instant out
 * of the score, and returns the per-question lines the review screen needs.
 *
 * A question with no key is refused in both places (ARE-056 rule 1). `buildPaper`
 * will not build a paper around one, because a pack would seal it and the refusal
 * would never reach anyone; `gradePaper` refuses it again for a paper that reached
 * it another way. A refused question is never answered and never wrong, so it
 * earns nothing and deducts nothing (ARE-042 rule 3).
 *
 * The paper is stored with the attempt, so a resumed sitting and a later review
 * both see exactly the questions that were asked.
 */
import { applyExpiryCutoff } from '../exam-sim/timing'
import type { AssemblyReport } from '../exam-sim/plan'
import type { PoolCard } from '../exam-sim/assemble'
import { assemblePaper } from '../exam-sim/plan'
import { gradeTypedAnswer, type DiacriticsPolicy, type ExamTask } from '../exam-sim/answer-policy'
import { examSeededRandom } from '../exam-sim/assemble'
import { scorePaper, type PaperScore } from './scoring'
import { sectionSpecs, sectionOrder } from './sections'
import type { ExamProfileConfig, ExamQuestionOutcome } from './types'

/** A card the paper can draw on, with the fields the exam screen and grading need. */
export interface ExamPoolCard extends PoolCard {
  prompt: string
  /** Choice questions: the options in order. */
  options?: readonly string[]
  /** Choice questions: index of the correct option. */
  answerIndex?: number
  /** Typed questions: every answer the grader accepts. */
  accepted?: readonly string[]
}

/** One question as it was asked in a sitting. */
export interface ExamPaperQuestion {
  cardId: number
  sectionId: string
  type: string
  prompt: string
  options?: string[]
  /** Kept server-side for grading and stripped from the sitting response. */
  answerIndex?: number
  accepted?: string[]
}

export interface ExamPaperSection {
  id: string
  questions: ExamPaperQuestion[]
}

export interface ExamPaper {
  seed: number
  /** Section ids in the order they are presented (ARE-002 rule 1). */
  order: string[]
  sections: ExamPaperSection[]
  report: AssemblyReport
  /**
   * The decks this paper drew on, when the sitting recorded them. A drill reads
   * them so practising one section uses the pool the sitting actually used;
   * sittings stored before this field existed have none.
   */
  sourceDeckIds?: number[]
}

export interface BuildPaperOptions {
  seed: number
  /** `scale` shrinks a section to the cards that exist; `refuse` fails. */
  smallPool?: 'scale' | 'refuse'
  /** Deck or topic count, for the assembly precondition check. */
  sourceCount: number
}

/** Build the paper for one sitting. Sections never share a card. */
export function buildPaper(
  config: ExamProfileConfig,
  pool: readonly ExamPoolCard[],
  opts: BuildPaperOptions,
): ExamPaper {
  // Partial credit is NOT IMPLEMENTED for the paper: `gradePaper` emits one part
  // per question, so a `per_part` profile would be graded all-or-nothing with no
  // sign that its rule was ignored. A configuration that cannot be honoured is
  // refused here, at the one gate every paper passes through, before any assembly
  // work runs (ARE-042 rule 3).
  if (config.scoring.partialCredit === 'per_part') {
    throw new Error(
      'Assembly failed: partial_credit_not_implemented (scoring.partialCredit is per_part; the paper grades each question whole)',
    )
  }
  const rand = examSeededRandom(opts.seed)
  const specs = sectionSpecs(config, rand)
  const { check, results, report } = assemblePaper(pool, specs, opts.seed, {
    sourceCount: opts.sourceCount,
    smallPool: opts.smallPool ?? 'refuse',
  })
  if (!check.ok) {
    const first = check.failures[0]
    // The detail is the sentence a person can act on ("No cards of the allowed types
    // (mcq) are in the pool."), and it used to be dropped here, so the 409 a learner
    // saw carried a code and nothing else (#3088).
    throw new Error(
      `Assembly failed: ${first.code}${first.sectionId ? ` (${first.sectionId})` : ''}: ${first.detail}`,
    )
  }
  const byId = new Map(pool.map((c) => [c.id, c]))
  const sections: ExamPaperSection[] = specs.map((spec) => {
    const ids = results[spec.id]?.cardIds ?? []
    return {
      id: spec.id,
      questions: ids.map((cardId) => {
        const card = byId.get(cardId)
        return {
          cardId,
          sectionId: spec.id,
          type: card?.type ?? 'basic',
          prompt: card?.prompt ?? '',
          options: card?.options ? [...card.options] : undefined,
          answerIndex: card?.answerIndex,
          accepted: card?.accepted ? [...card.accepted] : undefined,
        }
      }),
    }
  })
  // A keyless question is refused here, at build time, because this is the only
  // moment every consumer passes through: a sitting opens through the attempt repo
  // and a pack is sealed through the packs handler, and a sealed pack can never be
  // graded correctly afterwards (ARE-056 rule 1). The refusal names the question.
  for (const section of sections) {
    const keyless = section.questions.find(isKeyless)
    if (keyless) {
      throw new Error(`Assembly failed: keyless_question (card ${keyless.cardId} in ${section.id})`)
    }
  }
  return { seed: opts.seed, order: sectionOrder(config, rand), sections, report }
}

/** The question the sitting shows: no answer key. */
export type ExamPublicQuestion = Omit<ExamPaperQuestion, 'answerIndex' | 'accepted'>

/** A question the paper could not grade, named so the editor can find it. */
export interface RefusedQuestion {
  cardId: number
  sectionId: string
  /** The card type as it was asked, for the editor's search. */
  type: string
  reason: 'keyless_question'
}

/** One answer the learner saved. `value` is the option index for choices, text otherwise. */
export interface ExamAnswerRecord {
  cardId: number
  value: string | number | null
  /** When the server stored the answer, epoch ms. */
  savedAtMs: number
  /**
   * When this question first appeared on the sitting screen, on the same device
   * clock as `savedAtMs` (ARE-407). The difference is the time the learner had
   * that question open. Absent on answers saved before it was recorded, so an
   * old sitting reports no time rather than a zero.
   */
  firstSeenAtMs?: number
  /** Times the answer was changed after the first save (ARE-409). Absent when unrecorded. */
  changes?: number
}

export interface GradedQuestion {
  cardId: number
  sectionId: string
  answered: boolean
  correct: boolean
  /** Policy that decided a typed answer, for the one-line note on review. */
  policyApplied?: DiacriticsPolicy
  /** Set when the question carries no key: refused, so neither answered nor wrong. */
  refused?: 'keyless_question'
}

export interface GradedPaper {
  score: PaperScore
  lines: GradedQuestion[]
  /** Questions whose answer arrived after the end instant: kept, never graded. */
  excludedCardIds: number[]
  /** Questions refused for having no key, named. Empty on a clean paper. */
  refused: RefusedQuestion[]
}

export interface GradePaperOptions {
  /** Server end instant, epoch ms (ARE-026). */
  endsAtMs: number
  /** Deck policy for typed answers (ARE-041). */
  deckPolicy: DiacriticsPolicy
  /** Task used for typed answers; mark tasks force the strict policy. */
  task?: ExamTask
}

/** Public view of a paper: everything the exam screen needs, nothing it must not see. */
export function publicPaper(paper: ExamPaper): {
  seed: number
  order: string[]
  sections: Array<{ id: string; questions: ExamPublicQuestion[] }>
  report: AssemblyReport
} {
  return {
    seed: paper.seed,
    order: paper.order,
    sections: paper.sections.map((s) => ({
      id: s.id,
      questions: s.questions.map((q) => ({
        cardId: q.cardId,
        sectionId: q.sectionId,
        type: q.type,
        prompt: q.prompt,
        options: q.options,
      })),
    })),
    report: paper.report,
  }
}

/**
 * A question is keyless when the paper holds nothing to grade it against: a
 * choice question with no option index, or a question with no accepted answers.
 * No key is ever defaulted in its place, not an empty list and not the prompt.
 */
function isKeyless(question: ExamPaperQuestion): boolean {
  if (question.options && question.options.length > 0) {
    return typeof question.answerIndex !== 'number'
  }
  return !question.accepted || question.accepted.length === 0
}

function isCorrect(
  question: ExamPaperQuestion,
  value: string | number | null,
  deckPolicy: DiacriticsPolicy,
  task: ExamTask,
): { correct: boolean; policyApplied?: DiacriticsPolicy } {
  if (value === null) return { correct: false }
  if (question.options && typeof question.answerIndex === 'number') {
    const picked = typeof value === 'number' ? value : Number.parseInt(value, 10)
    return { correct: Number.isInteger(picked) && picked === question.answerIndex }
  }
  // Keyless questions never reach this point: gradePaper refuses them first.
  const accepted = question.accepted
  if (!accepted) return { correct: false }
  const graded = gradeTypedAnswer(String(value), accepted, deckPolicy, task)
  return { correct: graded.correct, policyApplied: graded.policyApplied }
}

/**
 * A profile that asks for credit per part, which the paper cannot apply.
 *
 * `buildPaper` refuses such a profile before it becomes a paper, so this is only
 * reachable when something builds a paper itself and hands it to `gradePaper`: a
 * fixture, a migration, a new caller. No production path does that, so this is a
 * programming error rather than a user-facing refusal, and it is typed and named
 * so it cannot be mistaken for a scoring result.
 */
export class PartialCreditNotImplementedError extends Error {
  readonly code = 'partial_credit_not_implemented'
  constructor() {
    super(
      'partial_credit_not_implemented: scoring.partialCredit is per_part; the paper grades each question whole',
    )
    this.name = 'PartialCreditNotImplementedError'
  }
}

/** Grade every answer against the paper with the profile's rule. */
export function gradePaper(
  config: ExamProfileConfig,
  paper: ExamPaper,
  answers: readonly ExamAnswerRecord[],
  opts: GradePaperOptions,
): GradedPaper {
  // Same rule as the build guard, at the second entrance: a hand-built paper under
  // a per-part profile would otherwise be scored all-or-nothing and report nothing.
  if (config.scoring.partialCredit === 'per_part') throw new PartialCreditNotImplementedError()
  // The card id is the question id in a sitting, so the expiry cutoff (ARE-026) applies unchanged.
  const cutoff = applyExpiryCutoff(
    answers.map((a) => ({ questionId: a.cardId, savedAtMs: a.savedAtMs })),
    opts.endsAtMs,
  )
  const kept = new Set(cutoff.graded.map((a) => a.questionId))
  const graded = answers.filter((a) => kept.has(a.cardId))
  const excluded = cutoff.excluded
  const byCard = new Map(graded.map((a) => [a.cardId, a]))
  const task = opts.task ?? 'meaning'
  const lines: GradedQuestion[] = []
  const refused: RefusedQuestion[] = []
  const outcomes: Array<{ id: string; outcomes: ExamQuestionOutcome[] }> = []

  for (const section of paper.sections) {
    const sectionOutcomes: ExamQuestionOutcome[] = []
    for (const question of section.questions) {
      const keyless = isKeyless(question)
      if (keyless) {
        refused.push({
          cardId: question.cardId,
          sectionId: question.sectionId,
          type: question.type,
          reason: 'keyless_question',
        })
      }
      const answer = byCard.get(question.cardId)
      // A refused question is never answered, whatever the learner wrote: it cannot
      // be graded, so it must not earn points and must not be marked wrong, which
      // is what carries the negative-marking deduction (ARE-042 rule 3).
      const answered =
        !keyless && answer !== undefined && answer.value !== null && answer.value !== ''
      const { correct, policyApplied } = answered
        ? isCorrect(question, answer.value, opts.deckPolicy, task)
        : { correct: false, policyApplied: undefined }
      lines.push({
        cardId: question.cardId,
        sectionId: question.sectionId,
        answered,
        correct,
        policyApplied,
        ...(keyless ? { refused: 'keyless_question' as const } : {}),
      })
      sectionOutcomes.push({
        answered,
        correctParts: correct ? 1 : 0,
        totalParts: 1,
      })
    }
    outcomes.push({ id: section.id, outcomes: sectionOutcomes })
  }

  return {
    score: scorePaper(config, outcomes),
    lines,
    excludedCardIds: excluded.map((a) => a.questionId),
    refused,
  }
}
