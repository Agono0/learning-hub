/**
 * Productive failure studio rules (spec 16.93 PFS-003).
 *
 * The studio let the learner open the canonical consolidation tab before writing anything of their
 * own, started the consolidation sliders at 85, 80 and 85 (a rating the learner never gave), and
 * assumed an impasse had happened. These pure helpers hold the order guard, the honest labels and
 * the summary wording so the component stays a view and the rules are testable on their own.
 */

/** Shown under the HUD: the score is a self rating from one session, not a measurement. */
export const PF_SUMMARY_NOTE = 'Self rated, one session, not a test.'

export const NO_IMPASSE_TEXT = 'No impasse reported'
export const NOT_ANSWERED_TEXT = 'Not answered yet'
export const RATINGS_PENDING_TEXT = 'Set all three ratings to see the consolidation gain'
export const SKIPPED_PFI_TEXT = 'Not scored'

/** The next step shown beside a low transfer score, in place of any negative word. */
export const LOW_SCORE_NEXT_STEP = 'Write one more representation, then consolidate.'

/**
 * The canonical solution opens only after the learner has written at least one representation of
 * their own, or after they explicitly chose to skip generation.
 */
export function consolidationLocked(input: {
  ownRepresentations: number
  skippedGeneration: boolean
}): boolean {
  return input.ownRepresentations < 1 && !input.skippedGeneration
}

/** True only when every rating has actually been given. */
export function allRatingsSet(ratings: readonly (number | null | undefined)[]): boolean {
  return ratings.length > 0 && ratings.every((rating) => typeof rating === 'number')
}

/** The consolidation gain figure, or the sentence saying it is not rated yet. */
export function consolidationGainText(input: { rated: boolean; cig: number }): string {
  return input.rated ? `${input.cig}%` : RATINGS_PENDING_TEXT
}

export interface ImpasseSummary {
  /** The ISS figure to show, or an em dash when the question is unanswered. */
  value: string
  /** The sentence beside it, empty when a real impasse was reported. */
  text: string
}

/**
 * A "no" is recorded as no impasse (ISS 0) and said in words, never hidden; an unanswered question
 * says so instead of pretending either answer.
 */
export function impasseSummary(input: { reported: boolean | null; iss: number }): ImpasseSummary {
  if (input.reported === null) return { value: '—', text: NOT_ANSWERED_TEXT }
  if (input.reported === false) return { value: '0', text: NO_IMPASSE_TEXT }
  return { value: `${input.iss}`, text: '' }
}

/**
 * The PFI is not scored for a session where the learner skipped generation, because the index
 * rewards exploration that never happened.
 */
export function pfiText(input: { skippedGeneration: boolean }): string | null {
  return input.skippedGeneration ? SKIPPED_PFI_TEXT : null
}

/** A low score comes with a next step, never with a negative word. */
export function nextStepForScore(score: number): string | null {
  if (score >= 60) return null
  return LOW_SCORE_NEXT_STEP
}
