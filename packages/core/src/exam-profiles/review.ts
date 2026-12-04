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

/**
 * Practising what a sitting got wrong (spec 24/04 review, 24/03 ARE-026).
 *
 * The review of a closed sitting lists every question with what the learner
 * answered. Until now that was the end of the road: the list names a card, but
 * nothing turned the misses back into cards the learner could work through.
 * These helpers are the bridge: they pick the missed questions out of a review
 * and say which of them the ordinary review queue can still take. Pure, so the
 * server can call them per request and the tests can pin every edge.
 */

/**
 * Most cards one practice link may name. It is the explicit-list ceiling of the
 * review queue (`cardIds`), so a practice set is never longer than the queue
 * accepts; a sitting that missed more says so instead of splitting silently.
 */
export const MAX_MISSED_PRACTICE_CARDS = 100

/**
 * Why a question counts as missed:
 * `blank` was never answered, `late` was answered after the end instant and so
 * kept out of the score, `wrong` was answered and not fully correct. A late
 * answer is a miss even when the text was right: the sitting never credited it,
 * and the review already says so on the line.
 */
export type MissedReason = 'wrong' | 'blank' | 'late'

/** One missed question, tied to the section it was asked in. */
export interface MissedCard {
  cardId: number
  sectionId: string
  reason: MissedReason
}

/** A missed list trimmed to what one practice link may name. */
export interface CappedPracticeList {
  /** Distinct card ids in the order they were missed, at most MAX_MISSED_PRACTICE_CARDS. */
  cardIds: number[]
  /** Distinct missed cards, before the cap. */
  total: number
  /** True when more cards were missed than one practice link may name. */
  capped: boolean
}

/**
 * De-duplicate an ordered missed list and cap it. A card asked in two sections
 * is one card to practise, and its first appearance fixes its place. The cap is
 * counted in cards, not questions, so `total` and `cardIds.length` agree until
 * the cap applies.
 */
export function capPracticeCards(ids: readonly number[]): CappedPracticeList {
  const seen = new Set<number>()
  const unique: number[] = []
  for (const id of ids) {
    if (seen.has(id)) continue
    seen.add(id)
    unique.push(id)
  }
  const cardIds = unique.slice(0, MAX_MISSED_PRACTICE_CARDS)
  return { cardIds, total: unique.length, capped: unique.length > cardIds.length }
}

/** The missed questions of a closed sitting, plus their breakdown by reason. */
export interface MissedPractice extends CappedPracticeList {
  /** Distinct missed cards per reason, before the cap. */
  counts: Record<MissedReason, number>
  /** The missed questions behind `cardIds`, in paper order, capped the same way. */
  cards: MissedCard[]
}

/**
 * Every question the sitting did not get fully right, in the order the paper
 * asked them. An answer that arrived after the end instant is a miss whatever
 * it said: grading drops it, so the sitting never credited it. Counts and
 * `total` are per card, so a repeated card is counted once.
 */
export function collectMissedPractice(review: AttemptReview): MissedPractice {
  const counts: Record<MissedReason, number> = { wrong: 0, blank: 0, late: 0 }
  const all: MissedCard[] = []
  const seen = new Set<number>()
  for (const section of review.sections) {
    for (const line of section.lines) {
      if (line.correct) continue
      // A late answer is dropped by grading, so the line reads as unanswered
      // while `given` still holds what was written: `given` is what tells the
      // two apart.
      const wrote = line.given !== null && String(line.given).trim() !== ''
      const reason: MissedReason =
        line.excluded && wrote ? 'late' : !line.answered ? 'blank' : 'wrong'
      if (seen.has(line.cardId)) continue
      seen.add(line.cardId)
      counts[reason]++
      all.push({ cardId: line.cardId, sectionId: line.sectionId, reason })
    }
  }
  const capped = capPracticeCards(all.map((c) => c.cardId))
  return {
    ...capped,
    counts,
    cards: all.slice(0, capped.cardIds.length),
  }
}

/** Why the review queue would refuse a missed card right now. */
export type PracticeUnavailableReason = 'missing' | 'suspended' | 'buried'

/** The card fields the queue's eligibility check reads. */
export interface PracticeCardRow {
  id: number
  suspended?: boolean | null
  /** ISO instant; a card buried past now is not reviewable yet. */
  buryUntil?: string | null
}

/** A practice set split into the cards the queue can take and the ones it cannot. */
export interface ResolvedPracticeCards {
  /** Reviewable card ids, in the order they were missed. */
  cardIds: number[]
  /** Missed cards the queue would reject, with the reason, in the same order. */
  unavailable: Array<{ cardId: number; reason: PracticeUnavailableReason }>
}

/**
 * Split a missed list against the live card rows. The review queue rejects a
 * whole `cardIds` request when any id is unknown, suspended or buried, so a
 * link built from a review must leave those out: one deleted card would turn
 * the learner's practice set into a 400. `buryUntil` is compared the way the
 * queue compares it (ISO strings against now), so this never offers a card the
 * queue itself would refuse.
 */
export function partitionPracticeCards(
  missedIds: readonly number[],
  rows: readonly PracticeCardRow[],
  nowMs: number,
): ResolvedPracticeCards {
  const byId = new Map(rows.map((row) => [row.id, row]))
  const nowIso = new Date(nowMs).toISOString()
  const cardIds: number[] = []
  const unavailable: ResolvedPracticeCards['unavailable'] = []
  for (const id of missedIds) {
    const row = byId.get(id)
    if (!row) unavailable.push({ cardId: id, reason: 'missing' })
    else if (row.suspended) unavailable.push({ cardId: id, reason: 'suspended' })
    else if (row.buryUntil != null && row.buryUntil > nowIso)
      unavailable.push({ cardId: id, reason: 'buried' })
    else cardIds.push(id)
  }
  return { cardIds, unavailable }
}
