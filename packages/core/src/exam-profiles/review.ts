/**
 * Review of a closed sitting (spec 24/04 grading, 24/31 history). Pure.
 *
 * While a sitting runs the answer key stays on the server (`publicPaper`).
 * Once it is closed the key is part of the review: what was asked, what the
 * learner answered, what the grader accepted. `buildAttemptReview` refuses a
 * running sitting rather than leaking the key.
 */
import { gradePaper, type ExamAnswerRecord, type ExamPaper } from './paper'
import type { ExamProfileConfig } from './types'
import type { DiacriticsPolicy } from '../exam-sim/answer-policy'

export interface ReviewLine {
  cardId: number
  sectionId: string
  type: string
  prompt: string
  /** Choice questions: the options in order. */
  options: string[] | null
  /** What the learner saved: option index for choices, text otherwise; null when blank. */
  given: string | number | null
  answered: boolean
  correct: boolean
  /** Choice questions: index of the correct option; null for typed questions. */
  correctIndex: number | null
  /** Typed questions: every answer the grader accepts. */
  accepted: string[]
  /** True when the answer arrived after the end instant and was kept out of the score. */
  excluded: boolean
  policyApplied: DiacriticsPolicy | null
}

export interface ReviewSection {
  id: string
  total: number
  answered: number
  correct: number
  lines: ReviewLine[]
}

export interface AttemptReview {
  sections: ReviewSection[]
  total: number
  answered: number
  correct: number
  /** Questions whose answer arrived after the end instant. */
  excluded: number
}

export class RunningSittingError extends Error {
  constructor() {
    super('A running sitting has no review')
    this.name = 'RunningSittingError'
  }
}

export interface ReviewInput {
  status: 'running' | 'submitted' | 'expired'
  config: ExamProfileConfig
  paper: ExamPaper
  answers: readonly ExamAnswerRecord[]
  endsAtMs: number
  deckPolicy?: DiacriticsPolicy
}

/** Sections in the order the paper presented them, one line per question. */
export function buildAttemptReview(input: ReviewInput): AttemptReview {
  if (input.status === 'running') throw new RunningSittingError()
  const graded = gradePaper(input.config, input.paper, input.answers, {
    endsAtMs: input.endsAtMs,
    deckPolicy: input.deckPolicy ?? 'ignore-diacritics',
  })
  const lineByCard = new Map(graded.lines.map((l) => [l.cardId, l]))
  const given = new Map(input.answers.map((a) => [a.cardId, a.value]))
  const excluded = new Set(graded.excludedCardIds)
  const byId = new Map(input.paper.sections.map((s) => [s.id, s]))
  const sections: ReviewSection[] = []
  for (const id of input.paper.order) {
    const section = byId.get(id)
    if (!section) continue
    const lines: ReviewLine[] = section.questions.map((q) => {
      const g = lineByCard.get(q.cardId)
      return {
        cardId: q.cardId,
        sectionId: q.sectionId,
        type: q.type,
        prompt: q.prompt,
        options: q.options ? [...q.options] : null,
        given: given.get(q.cardId) ?? null,
        answered: g?.answered ?? false,
        correct: g?.correct ?? false,
        correctIndex: q.options && typeof q.answerIndex === 'number' ? q.answerIndex : null,
        accepted: q.accepted ? [...q.accepted] : [],
        excluded: excluded.has(q.cardId),
        policyApplied: g?.policyApplied ?? null,
      }
    })
    sections.push({
      id,
      total: lines.length,
      answered: lines.filter((l) => l.answered).length,
      correct: lines.filter((l) => l.correct).length,
      lines,
    })
  }
  return {
    sections,
    total: sections.reduce((n, s) => n + s.total, 0),
    answered: sections.reduce((n, s) => n + s.answered, 0),
    correct: sections.reduce((n, s) => n + s.correct, 0),
    excluded: excluded.size,
  }
}
