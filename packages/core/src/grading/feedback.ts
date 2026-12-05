/**
 * Feedback a learner can act on (spec LMS-095). Pure rules: no I/O, no clock.
 * Each note is attached to its criterion, the overall comment is capped and plain, the total is
 * shown with how it was reached from the picks, and nothing is visible until the teacher releases it.
 */

export const NOTE_MAX = 2000

export interface CriterionPick {
  criterionId: string
  /** The rubric level the teacher chose, named so the learner reads it. */
  level: string
  points: number
}

export interface CriterionNote {
  criterionId: string
  note: string
}

export interface FeedbackDraft {
  submissionId: number
  picks: CriterionPick[]
  notes: CriterionNote[]
  overallNote: string
  releasedAt?: number | null
  releasedBy?: string | null
  readAt?: number | null
}

export type FeedbackError =
  | { code: 'orphan_note'; criterionId: string }
  | { code: 'note_too_long'; limit: number }
  | { code: 'no_picks' }

/** Every note belongs to a criterion that was actually picked, and no note is too long. */
export function checkFeedback(draft: FeedbackDraft): FeedbackError | null {
  if (draft.picks.length === 0) return { code: 'no_picks' }
  const picked = new Set(draft.picks.map((pick) => pick.criterionId))
  for (const note of draft.notes) {
    if (!picked.has(note.criterionId)) return { code: 'orphan_note', criterionId: note.criterionId }
    if (note.note.length > NOTE_MAX) return { code: 'note_too_long', limit: NOTE_MAX }
  }
  if (draft.overallNote.length > NOTE_MAX) return { code: 'note_too_long', limit: NOTE_MAX }
  return null
}

/** The total and the arithmetic behind it, so the learner sees how the picks add up. */
export function totalFromPicks(picks: CriterionPick[]): { total: number; arithmetic: string } {
  const total = picks.reduce((sum, pick) => sum + pick.points, 0)
  const parts = picks.map((pick) => `${pick.criterionId} ${pick.level} ${pick.points}`)
  return { total, arithmetic: `${parts.join(' + ')} = ${total}` }
}

/** Feedback is invisible to the learner until the teacher releases it. */
export function feedbackVisible(feedback: { releasedAt: number | null }): boolean {
  return feedback.releasedAt !== null
}

/** The confirm line before a release, so one action is never a slip. */
export function releaseConfirmation(learner: string, total: number): string {
  return `Release this feedback to ${learner}? The total is ${total}.`
}

/** Released feedback cannot be edited without a recorded change (LMS-096). */
export function editNeedsChange(feedback: { releasedAt: number | null }): boolean {
  return feedback.releasedAt !== null
}

/** A learner marking feedback as read is one flag, never a receipt per word. */
export function markRead(feedback: { readAt: number | null }, now: number): { readAt: number } {
  return { readAt: feedback.readAt ?? now }
}
