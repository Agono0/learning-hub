/**
 * Session ratings (spec SOC-403 rules 5 and 6). Each side rates the other 1 to 5 with an optional
 * comment, a rating can be changed inside seven days and not after, and no rating is ever shown as
 * one person's opinion: the only thing that leaves this module is an aggregate, and only once a
 * minimum number of ratings exists. Below that minimum there is nothing to show, not a zero and not
 * a count.
 */

export const RATING_MIN = 1
export const RATING_MAX = 5
export const RATING_COMMENT_MAX = 300
/** A rating can be corrected inside seven days of the session's end. */
export const RATING_EDIT_WINDOW_MS = 7 * 86_400_000
/** An aggregate is shown only from this many ratings up (SOC-403 rule 5). */
export const RATING_MIN_COUNT = 3

export type RatingError =
  | { code: 'bad_score' }
  | { code: 'comment_too_long' }
  | { code: 'not_after_session' }
  | { code: 'edit_window_closed' }

export interface RatingInput {
  score: number
  comment?: string | null
}

/** An aggregate, and nothing else: no individual score, no author, no count under the minimum. */
export interface RatingAggregate {
  average: number
  count: number
}

export function validateRating(input: RatingInput): RatingError | null {
  if (!Number.isInteger(input.score) || input.score < RATING_MIN || input.score > RATING_MAX) {
    return { code: 'bad_score' }
  }
  const comment = input.comment ?? ''
  if ([...comment].length > RATING_COMMENT_MAX) return { code: 'comment_too_long' }
  return null
}

/** Rating opens when the session ends, and never before. */
export function canRateAt(endsAt: number, now: number): boolean {
  return now >= endsAt
}

/**
 * A rating stands once written; it can be corrected inside seven days of the session's end and not
 * after, so the window does not follow the write around.
 */
export function canEditRating(endedAt: number, now: number): boolean {
  return now - endedAt <= RATING_EDIT_WINDOW_MS
}

/**
 * The only rating surface there is. Null below the minimum count, so a caller cannot render a
 * score, a count or a "not enough yet" from a number that was never handed to it.
 */
export function aggregateRating(scores: readonly number[]): RatingAggregate | null {
  if (scores.length < RATING_MIN_COUNT) return null
  const total = scores.reduce((sum, score) => sum + score, 0)
  return { average: Math.round((total / scores.length) * 10) / 10, count: scores.length }
}
