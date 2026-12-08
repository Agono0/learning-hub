/**
 * Practising a card without changing its schedule (spec 10.56, PRC-001 and PRC-002).
 *
 * A practice run is a real retrieval attempt whose result is deliberately thrown away. Every rule in
 * this module exists to keep that promise checkable rather than merely stated:
 *
 *  - PRC-001 rule 1: no review-log row and no scheduling field moves. `applyPracticeGrade` returns the
 *    card it was given, unchanged, and a `revlog` of `null`; there is no other code path here that
 *    could write one, which is what the "no change" test asserts field by field.
 *  - PRC-001 rule 2: the practice screen is visually distinct from the review screen in one stated way.
 *    `PRACTICE_CHROME` is that one way, and the practice page renders from it, so the marker cannot
 *    drift away from the rule.
 *  - PRC-001 rule 3: a suspended, buried or retired card can be practised, and the practice never
 *    changes that status. `practiceStatus` names the status once so the screen can say it; nothing here
 *    can clear it.
 *  - PRC-002 rule 1 and 2: the pretend intervals come from the same `previewGrades` call the real grade
 *    buttons use (`core/fsrs`), and every one of them carries the pretend marker until the run ends.
 *    The numbers are never recomputed here, so they cannot disagree with the real buttons.
 *  - PRC-002 rule 3: a practice grade is never aggregated into stats, forecasts or readiness.
 *    `PRACTICE_COUNTS_TOWARD_STATS` is the constant the surfaces read instead of hard-coding `false`.
 *
 * Pure module: no database handle, no clock of its own (callers pass `asOf`), no scheduler import. The
 * scheduler is asynchronous, so the caller runs `previewGrades` and hands the result in; keeping it that
 * way is what lets the whole rule set be tested without a database.
 */
import type { Grade } from '../types'
import type { IntervalParts } from '../fsrs'

/**
 * Where a card sits in the status family (RTD-001 owns the states; this is the read-only view practice
 * needs). `retired` is supplied by the caller: today's `cards` rows carry `suspended` and `buryUntil`
 * but no retirement column, so a card whose deck or note was retired arrives with `retired: true` from
 * whatever surface knows that, and practice treats it exactly like the other two.
 */
export type PracticeStatus = 'active' | 'suspended' | 'buried' | 'retired'

/** The minimum a card has to tell practice. DB rows satisfy this structurally. */
export interface PracticeCardRow {
  id: number
  suspended?: boolean | null
  buryUntil?: string | null
  retired?: boolean | null
}

/**
 * The scheduling fields practice must never touch (PRC-001 rule 1). The names match the `cards`
 * columns, and the test walks this list so a future column added to the family is a one-line change
 * rather than a silent hole.
 */
export const PRACTICE_UNTOUCHED_FIELDS = [
  'due',
  'stability',
  'difficulty',
  'scheduledDays',
  'state',
  'reps',
  'lapses',
  'lastReview',
  'learningStep',
] as const

/**
 * The one stated way practice chrome differs from review chrome (PRC-001 rule 2): practice is framed
 * in a neutral, dashed surface and says "practice" in its header, where a review is framed as work
 * being recorded. The page reads these flags instead of re-deciding the difference.
 */
export const PRACTICE_CHROME = {
  /** The marker the header, the document title and the interval row all carry. */
  marker: 'practice',
  /** Whether the surface is presented as one that records work. Practice never is. */
  records: false,
  /** The i18n key of the one line that says nothing will be saved. */
  noteKey: 'l6.practice.noTrace',
} as const

/** A practice grade is never counted as a rep, a review or readiness evidence (PRC-002 rule 3). */
export const PRACTICE_COUNTS_TOWARD_STATS = false

/** Read the status family for one card. Buried wins over suspended: burying is the more specific state. */
export function practiceStatus(card: PracticeCardRow, asOf: Date = new Date()): PracticeStatus {
  if (card.retired) return 'retired'
  if (card.buryUntil && card.buryUntil > asOf.toISOString()) return 'buried'
  if (card.suspended) return 'suspended'
  return 'active'
}

/**
 * Every status is practicable (PRC-001 rule 3). This exists as a function, not a constant, so the rule
 * is visible where a caller asks rather than buried in the absence of a check.
 */
export function canPractise(_card: PracticeCardRow): boolean {
  return true
}

/** One pretend interval: a real preview number that is explicitly marked as not recorded. */
export interface PretendInterval {
  grade: Grade
  dueAt: string
  scheduledDays: number
  /**
   * The interval as data, so a surface writes the badge in the reader's locale. There is no
   * preformatted label: #3222 moved the string onto the caller and `previewGrades` stopped
   * returning one, so requiring it here only asked for a field nothing set.
   */
  interval: IntervalParts
  /** Always `true`; the marker travels with the number so a copied number keeps its context. */
  pretend: true
}

/**
 * Mark every previewed interval as pretend (PRC-002 rules 1 and 2). The input is exactly what
 * `previewGrades` returned, so the intervals are the real ones the grade buttons show.
 */
export function pretendIntervals(
  preview: readonly {
    grade: Grade
    dueAt: string
    scheduledDays: number
    interval: IntervalParts
  }[],
): PretendInterval[] {
  return preview.map((interval) => ({ ...interval, pretend: true as const }))
}

/** What a self-grade in practice produces: the card unchanged, no log row, nothing recorded. */
export interface PracticeGradeOutcome<TCard extends PracticeCardRow> {
  /** The very same card object, so a caller comparing references sees the no-write contract hold. */
  card: TCard
  /** Never a row: practice writes no review log (PRC-001 rule 1). */
  revlog: null
  /** Never true: the grade is for the learner's own feedback only (PRC-002 rule 3). */
  recorded: false
  grade: Grade
}

/**
 * Grade a card in practice. The whole point of the module is that this returns the input card and no
 * log row: a practice that moved the schedule would be a review lying about being one.
 */
export function applyPracticeGrade<TCard extends PracticeCardRow>(
  card: TCard,
  grade: Grade,
): PracticeGradeOutcome<TCard> {
  return { card, revlog: null, recorded: false, grade }
}

/** Everything the practice screen needs for one card, computed once when the run starts. */
export interface PracticeRun<TCard extends PracticeCardRow = PracticeCardRow> {
  cardId: number
  status: PracticeStatus
  /** The chrome marker from `PRACTICE_CHROME`; the page reads this instead of deciding again. */
  chrome: typeof PRACTICE_CHROME.marker
  /** The status the screen names once, or `null` for an active card (PRC-001 rule 3). */
  statusLine: Exclude<PracticeStatus, 'active'> | null
  intervals: PretendInterval[]
  /** Where a learner goes when they want the grade to count (PRC-002 rule 4). */
  realAction: 'review'
  countsTowardStats: false
  card: TCard
}

/**
 * Build one practice run from a card and its `previewGrades` result. The caller supplies both, so this
 * stays pure; `asOf` decides buried-ness at the moment the run starts.
 */
export function practiceRun<TCard extends PracticeCardRow>(input: {
  card: TCard
  preview: readonly {
    grade: Grade
    dueAt: string
    scheduledDays: number
    interval: IntervalParts
  }[]
  asOf?: Date
}): PracticeRun<TCard> {
  const status = practiceStatus(input.card, input.asOf)
  return {
    cardId: input.card.id,
    status,
    chrome: PRACTICE_CHROME.marker,
    statusLine: status === 'active' ? null : status,
    intervals: pretendIntervals(input.preview),
    realAction: 'review',
    countsTowardStats: PRACTICE_COUNTS_TOWARD_STATS,
    card: input.card,
  }
}
