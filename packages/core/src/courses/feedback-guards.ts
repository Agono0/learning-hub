/**
 * Feedback is never a public score (spec 20.22 LMS-220).
 *
 * The product publishes no rating of a course or an author. This file makes that checkable: a scan
 * that finds any rating-shaped field in a response, a check that a course export carries no learner
 * note, and the list of notes that go when a learner's account is deleted. The scan is what a test
 * runs over every course route's response; a route that starts returning `rating` fails it.
 *
 * Pure.
 */
import type { Note } from './feedback'

/** Key names that mean a rating, a score or a rank of a course or an author. */
const RATING_KEY =
  /^(rating|ratings|stars?|starRating|avgRating|averageRating|score|rank|ranking|leaderboard)$/i

/** Every path in a value whose key is rating-shaped. Empty means the value is clean. */
export function findRatingFields(value: unknown, path = '$'): string[] {
  if (value === null || typeof value !== 'object') return []
  if (Array.isArray(value)) return value.flatMap((v, i) => findRatingFields(v, `${path}[${i}]`))
  const found: string[] = []
  for (const [key, inner] of Object.entries(value as Record<string, unknown>)) {
    if (RATING_KEY.test(key)) found.push(`${path}.${key}`)
    found.push(...findRatingFields(inner, `${path}.${key}`))
  }
  return found
}

/** Keys under which a learner note could ride along in an export. */
const NOTE_KEY = /^(feedback|feedbackNotes|unitFeedback|learnerNotes|notes)$/i

/**
 * Paths in a course export that carry feedback. `notes` is a name other things use too, so a hit is
 * a path to look at: the export check passes only when there are none.
 */
export function findFeedbackInExport(value: unknown, path = '$'): string[] {
  if (value === null || typeof value !== 'object') return []
  if (Array.isArray(value)) return value.flatMap((v, i) => findFeedbackInExport(v, `${path}[${i}]`))
  const found: string[] = []
  for (const [key, inner] of Object.entries(value as Record<string, unknown>)) {
    if (NOTE_KEY.test(key)) found.push(`${path}.${key}`)
    found.push(...findFeedbackInExport(inner, `${path}.${key}`))
  }
  return found
}

/** The notes that go with a learner's account. Their own, and no one else's. */
export function notesDeletedWithAccount(notes: readonly Note[], learnerId: string): string[] {
  return notes.filter((n) => n.learnerId === learnerId).map((n) => n.id)
}

/** Feedback text never leaves for a model or an outside service: only these destinations are allowed. */
export const FEEDBACK_DESTINATIONS = ['learner', 'course-author', 'local-queue'] as const
export type FeedbackDestination = (typeof FEEDBACK_DESTINATIONS)[number]

export function mayReceiveFeedbackText(destination: string): destination is FeedbackDestination {
  return (FEEDBACK_DESTINATIONS as readonly string[]).includes(destination)
}
