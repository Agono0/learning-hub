/**
 * Session notes and follow-up proposals (spec SOC-404). The rules live here; the database repo only
 * reads and writes. A note belongs to the two sides of one session and to nobody else. A follow-up
 * arrives as a proposal: nothing is added to the learner's planner until the learner accepts it, and
 * the tutor is never shown whether it was accepted, only that the note was delivered.
 */

/** A note is up to 1000 characters and is never empty (SOC-404 rule 1). */
export const NOTE_MAX = 1000
/** At most three follow-ups per session (SOC-404, what it does). */
export const FOLLOWUP_MAX = 3
export const FOLLOWUP_TITLE_MAX = 200

export type FollowupState = 'proposed' | 'accepted' | 'declined'
export type FollowupAction = 'accept' | 'decline'

export type FollowupError =
  | { code: 'empty_note' }
  | { code: 'note_too_long' }
  | { code: 'bad_title' }
  | { code: 'too_many_followups' }
  | { code: 'already_decided' }

export interface FollowupRecord {
  id: string
  sessionId: string
  learnerId: string
  taskId: number | null
  state: FollowupState
  title: string
  dueAt: number | null
  link: string | null
}

/** What the tutor is allowed to see: the proposal as it was sent, never its outcome (rule 4). */
export interface TutorFollowupView {
  id: string
  title: string
  dueAt: number | null
  link: string | null
}

export function validateSessionNote(body: string): FollowupError | null {
  const text = body.trim()
  if (!text) return { code: 'empty_note' }
  if ([...text].length > NOTE_MAX) return { code: 'note_too_long' }
  return null
}

export function validateFollowup(input: {
  title: string
  dueAt?: number | null
  link?: string | null
}): FollowupError | null {
  const title = input.title.trim()
  if (!title || [...title].length > FOLLOWUP_TITLE_MAX) return { code: 'bad_title' }
  if (input.dueAt != null && !Number.isFinite(input.dueAt)) return { code: 'bad_title' }
  return null
}

export function canAddFollowup(existingCount: number): boolean {
  return existingCount < FOLLOWUP_MAX
}

/**
 * Accepting creates a task; declining leaves nothing. Either way the proposal is decided once, and a
 * second decision is refused rather than silently overwriting the first (rule 3).
 */
export function decideFollowup(
  state: FollowupState,
  action: FollowupAction,
): { ok: true; state: FollowupState } | { ok: false; error: FollowupError } {
  if (state !== 'proposed') return { ok: false, error: { code: 'already_decided' } }
  return { ok: true, state: action === 'accept' ? 'accepted' : 'declined' }
}

/** A task exists in the learner's planner only after acceptance. */
export function createsTask(state: FollowupState): boolean {
  return state === 'accepted'
}

/** The tutor's projection: no state, no task id, nothing that would reveal acceptance. */
export function tutorFollowupView(f: FollowupRecord): TutorFollowupView {
  return { id: f.id, title: f.title, dueAt: f.dueAt, link: f.link }
}
