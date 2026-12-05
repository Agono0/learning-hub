/**
 * What a teacher may and may not see about a learner (spec 20.04 LMS-053).
 *
 * A teacher sees progress, submissions, grades, exam attempts and attendance
 * for their own cohort. They never see the learner's journal, notes, decks,
 * review history outside the course, time outside course lessons, or another
 * course. A deck request is a question, not access: nothing is shared until
 * the learner accepts. A teacher cannot reach another teacher's cohort even
 * for the same course, and a learner who leaves the cohort disappears from the
 * list while their grades stay in the record as withdrawn.
 *
 * Pure: the caller passes the requester and the record it may hold.
 */

/** The keys a teacher may see for a learner in their cohort. */
export const TEACHER_VISIBLE = [
  'lessonProgress',
  'projectProgress',
  'submissions',
  'grades',
  'examAttempts',
  'attendance',
] as const

/** The keys that are never part of a teacher response. */
export const TEACHER_HIDDEN = [
  'journal',
  'notes',
  'deckCards',
  'reviewHistoryOutsideCourse',
  'timeOutsideCourse',
  'otherCourses',
] as const

export type Refusal = 'not-a-teacher-of-this-cohort' | 'cohort-mismatch' | 'withdrawn'

export interface TeacherScope {
  teacherId: string
  /** Cohorts the teacher teaches, by id. */
  cohortIds: readonly string[]
}

/** The one line shown to the teacher and to the learner, so both know the scope. */
export const VISIBILITY_LINE =
  'A teacher sees your progress, submissions, grades, exam attempts and attendance for this course only.'

/** Strips anything hidden before a learner record leaves a teaching handler. */
export function forTeacher<T extends Record<string, unknown>>(record: T): Partial<T> {
  const out: Record<string, unknown> = {}
  for (const key of TEACHER_VISIBLE) if (key in record) out[key] = record[key]
  return out as Partial<T>
}

export function mayReadLearner(input: {
  scope: TeacherScope
  cohortId: string
  learnerCohortId: string
  withdrawn?: boolean
}): { ok: true } | { ok: false; refused: Refusal } {
  if (input.learnerCohortId !== input.cohortId) return { ok: false, refused: 'cohort-mismatch' }
  if (!input.scope.cohortIds.includes(input.cohortId))
    return { ok: false, refused: 'not-a-teacher-of-this-cohort' }
  if (input.withdrawn) return { ok: false, refused: 'withdrawn' }
  return { ok: true }
}

export interface DeckRequest {
  learnerId: string
  teacherId: string
  deckId: string
  state: 'requested' | 'accepted' | 'declined'
  at: number
}

/** A request is not access; only an accepted request opens the deck. */
export function deckAccess(request: DeckRequest | null): boolean {
  return request?.state === 'accepted'
}

/** Course deck review is reported as a total, never as individual cards. */
export function reviewSummary(perCard: readonly { cardId: string; reviews: number }[]): {
  total: number
} {
  return { total: perCard.reduce((sum, c) => sum + c.reviews, 0) }
}
