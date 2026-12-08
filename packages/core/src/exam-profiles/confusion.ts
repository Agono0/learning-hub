/**
 * ARE-144: confusion pairs inside one exam.
 *
 * The account-wide radar names pairs across every deck a learner touches, using
 * `detectConfusionPairs` in `weakness.ts`. This runs the same detection over the
 * cards one exam has actually asked, so a mix-up the exam never puts in front of
 * the learner is not named on the exam's page, and the account-wide pairs stay
 * on the general statistics screen (rule 1).
 *
 * Rules 3 and 4 are the module's own threshold and this cap: a pair that
 * happened once never shows, and the list stops at twenty with a count of the
 * rest rather than growing without a line saying so.
 */
import { detectConfusionPairs, type ConfusionPair, type RevlogReviewEntry } from '../weakness'

/** ARE-144 rule 4: the list stops here and the screen counts the rest. */
export const EXAM_CONFUSION_CAP = 20

/** The module's own minimum, passed explicitly so this call cannot drift from the radar's. */
const MIN_CO_OCCURRENCES = 2

/** The radar's window: two misses within five minutes read as one confusion. */
const TIME_WINDOW_MS = 5 * 60 * 1000

export interface ExamConfusionPairs {
  /** The pairs that show, strongest first, at most `cap` of them. */
  pairs: ConfusionPair[]
  /** Every pair this exam's own reviews produced, shown or not. */
  total: number
  /** The pairs past the cap, so the screen counts them instead of dropping them silently. */
  hidden: number
}

/**
 * The pairs one exam produced.
 *
 * `cardIds` is the exam's pool: the cards it has asked. A review of any other
 * card is not this exam's mix-up and is dropped before detection, so the answer
 * cannot pick up a pair from a deck the exam never drew on.
 */
export function examConfusionPairs(input: {
  cardIds: readonly number[]
  events: readonly RevlogReviewEntry[]
  previews: ReadonlyMap<number, string>
  cap?: number
}): ExamConfusionPairs {
  const cap = input.cap ?? EXAM_CONFUSION_CAP
  const pool = new Set(input.cardIds)
  const own = input.events.filter((event) => pool.has(event.cardId))
  const pairs = detectConfusionPairs(
    own,
    new Map(input.previews),
    MIN_CO_OCCURRENCES,
    TIME_WINDOW_MS,
  )
  return {
    pairs: pairs.slice(0, cap),
    total: pairs.length,
    hidden: Math.max(0, pairs.length - cap),
  }
}
