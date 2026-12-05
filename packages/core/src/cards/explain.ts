/**
 * Why this card is due (spec 10.36, DBG-001/DBG-002). A short chain built from recorded rows only:
 * the last grade and its date, the interval that grade produced, the day boundary that placed the due
 * day, and the conclusion. It never re-runs the scheduler to check the past, and every number in the
 * chain names the field it came from, so the surface teaches the model instead of asserting a verdict.
 */

/** FSRS card states, as stored in `cards.state`. */
export const CARD_STATE = { new: 0, learning: 1, review: 2, relearning: 3 } as const

export interface ExplainCardRow {
  id: number
  state: number
  /** `cards.due`, ISO. */
  due: string
  /** `cards.suspended`. */
  suspended: boolean
  /** `cards.bury_until`, ISO or null. */
  buryUntil: string | null
  /** `cards.learning_step`. */
  learningStep: number
  /** `cards.reps`. */
  reps: number
  /** `cards.lapses`. */
  lapses: number
  /** `cards.last_review`, ISO or null. */
  lastReview: string | null
  /** `cards.scheduled_days`. */
  scheduledDays: number
  /** `cards.elapsed_days`. */
  elapsedDays: number
  /** `cards.stability`. */
  stability: number
  /** `cards.difficulty`. */
  difficulty: number
}

/** The newest revlog row for the card, when one exists. */
export interface ExplainReviewRow {
  /** `revlog.rating`: 1 Again, 2 Hard, 3 Good, 4 Easy. */
  rating: number
  /** `revlog.reviewed_at`, ISO. */
  reviewedAt: string
  /** `revlog.scheduled_days`. */
  scheduledDays: number
  /** `revlog.elapsed_days`. */
  elapsedDays: number
  /** `revlog.retrievability`, or null when the scheduler did not record it. */
  retrievability: number | null
  /** `revlog.state`, the state before the review. */
  state: number
}

export interface ExplainInput {
  card: ExplainCardRow
  lastReview: ExplainReviewRow | null
  /** The learner's UTC offset in minutes (TZP-001), from `getTimezoneOffset()`. */
  offsetMinutes: number
  /** "Now", ISO. Injected so the answer is testable. */
  nowIso: string
  /** The deck's pause (`decks.paused_until`), a filter that leaves card rows alone. */
  deckPausedUntil?: string | null
  /** The scheduler version stamp recorded with the decision (SCH-013), when the app has one. */
  schedulerVersion?: string | null
}

export type ExplainVerdict =
  'due' | 'not-due' | 'learning' | 'suspended' | 'buried' | 'new' | 'deck-paused' | 'unknown'

/**
 * One step of the chain. `field` names the source column the numbers came from, and `key` is the
 * catalog key the surface renders; a step with `field: null` states a rule rather than a number.
 */
export interface ExplainStep {
  key: string
  field: string | null
  values: Record<string, string | number>
}

export interface Explanation {
  verdict: ExplainVerdict
  /** The day the card is due, in the learner's own day boundary. */
  dueDay: string | null
  steps: ExplainStep[]
}

/** The calendar day an instant falls on for a learner at `offsetMinutes` (JS `getTimezoneOffset`). */
export function localDay(iso: string, offsetMinutes: number): string | null {
  const ms = Date.parse(iso)
  if (Number.isNaN(ms)) return null
  // getTimezoneOffset is minutes behind UTC (Cairo is -120), so subtracting it moves us forward.
  return new Date(ms - offsetMinutes * 60_000).toISOString().slice(0, 10)
}

const RATING_KEY: Record<number, string> = {
  1: 'l6.explain.ratingAgain',
  2: 'l6.explain.ratingHard',
  3: 'l6.explain.ratingGood',
  4: 'l6.explain.ratingEasy',
}

/**
 * Builds the chain. Order matters: the states that stop a card from being due are answered first,
 * because telling someone the interval of a suspended card answers a question they did not ask.
 */
export function explainCard(input: ExplainInput): Explanation {
  const { card, lastReview } = input
  const steps: ExplainStep[] = []
  const dueDay = localDay(card.due, input.offsetMinutes)

  if (input.deckPausedUntil && input.deckPausedUntil > input.nowIso) {
    steps.push({ key: 'l6.explain.paused', field: 'decks.paused_until', values: {} })
    return { verdict: 'deck-paused', dueDay, steps }
  }

  if (card.suspended) {
    steps.push({ key: 'l6.explain.suspended', field: 'cards.suspended', values: {} })
    return { verdict: 'suspended', dueDay, steps }
  }

  if (card.buryUntil && card.buryUntil > input.nowIso) {
    steps.push({ key: 'l6.explain.buried', field: 'cards.bury_until', values: {} })
    return { verdict: 'buried', dueDay, steps }
  }

  if (card.state === CARD_STATE.new || card.reps === 0 || !lastReview) {
    steps.push({ key: 'l6.explain.new', field: 'cards.reps', values: { reps: card.reps } })
    if (dueDay)
      steps.push({ key: 'l6.explain.dueDay', field: 'cards.due', values: { day: dueDay } })
    return { verdict: 'new', dueDay, steps }
  }

  // The last grade, named with its source fields.
  steps.push({
    key: RATING_KEY[lastReview.rating] ?? 'l6.explain.ratingUnknown',
    field: 'revlog.rating',
    values: { rating: lastReview.rating, reviewedAt: lastReview.reviewedAt.slice(0, 10) },
  })
  steps.push({
    key: 'l6.explain.interval',
    field: 'revlog.scheduled_days',
    values: { days: lastReview.scheduledDays, elapsed: lastReview.elapsedDays },
  })
  if (input.schedulerVersion) {
    steps.push({
      key: 'l6.explain.scheduler',
      field: 'scheduler.version',
      values: { version: input.schedulerVersion },
    })
  }

  if (card.state === CARD_STATE.learning || card.state === CARD_STATE.relearning) {
    steps.push({
      key: 'l6.explain.learningStep',
      field: 'cards.learning_step',
      values: { step: card.learningStep, due: card.due.slice(0, 16).replace('T', ' ') },
    })
    return { verdict: 'learning', dueDay, steps }
  }

  if (dueDay) steps.push({ key: 'l6.explain.dueDay', field: 'cards.due', values: { day: dueDay } })
  const today = localDay(input.nowIso, input.offsetMinutes)
  const verdict: ExplainVerdict =
    today === null || dueDay === null ? 'unknown' : dueDay <= today ? 'due' : 'not-due'
  steps.push({
    key: verdict === 'due' ? 'l6.explain.dueToday' : 'l6.explain.notYet',
    field: null,
    values: { dueDay: dueDay ?? '—', today: today ?? '—' },
  })
  return { verdict, dueDay, steps }
}
