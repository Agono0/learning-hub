/**
 * What counts as a correct answer, in one place.
 *
 * A grade of 3 (Good) or 4 (Easy) is a correct recall; 1 (Again) and 2 (Hard) are not. That rule
 * was written as the literal `rating >= 3` in nine places across core and in the review route, so
 * changing the threshold — a one-character edit — would have moved whichever copy the author
 * happened to be looking at and left the rest reporting a different notion of "correct": an
 * accuracy, a streak, a fatigue curve and a metacognition outcome all disagreeing about the same
 * review.
 */
import type { Grade } from './types'

/** The lowest grade that counts as a correct answer (Good). */
export const CORRECT_GRADE: Grade = 3

/** True for a grade that counts as a correct recall. Takes a number because revlog rows are ints. */
export function isCorrectGrade(rating: number): boolean {
  return rating >= CORRECT_GRADE
}
