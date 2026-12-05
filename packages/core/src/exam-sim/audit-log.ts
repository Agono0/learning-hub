/**
 * ARE-058: the attempt audit log. Every grading-relevant event on an attempt is appended here, so a
 * disputed cutoff is decidable from the log alone (ARE-026) without asking anyone to remember.
 * Append-only, server timestamps only, and the log lives and dies with its attempt.
 */
export type AttemptEventKind =
  | 'start'
  | 'save'
  | 'submit'
  | 'expiry'
  | 'grading_run'
  | 'regrade'
  | 'override'
  | 'teacher_release'

export interface AttemptEvent {
  attemptId: string
  kind: AttemptEventKind
  /** Server clock, milliseconds since the epoch. A client clock never sets this. */
  at: number
  /** Who caused it: the learner, a teacher id, or the scheduler for expiry. */
  actor: string
  /** Free-form detail for the expander, such as the question ids saved in this event. */
  detail?: string
}

export interface LoggedAttempt {
  events: readonly AttemptEvent[]
}

/** Rule 1: append only. Nothing in this module mutates or removes a row except the attempt itself. */
export function appendEvent(log: LoggedAttempt, event: AttemptEvent): LoggedAttempt {
  if (event.kind !== 'expiry' && event.kind !== 'teacher_release' && event.actor.trim() === '') {
    throw new Error('an attempt event needs an actor')
  }
  return { events: [...log.events, event] }
}

/** Rule 3: was this answer saved before time ran out, or after? */
export function savedBeforeCutoff(
  log: LoggedAttempt,
  cutoffAt: number,
  questionId?: string,
): { savedBefore: boolean; lastSaveAt: number | null; cutoffAt: number } {
  const saves = log.events.filter(
    (e) => e.kind === 'save' && (questionId === undefined || (e.detail ?? '').includes(questionId)),
  )
  const last = saves.length === 0 ? null : Math.max(...saves.map((e) => e.at))
  return { savedBefore: last !== null && last <= cutoffAt, lastSaveAt: last, cutoffAt }
}

/** Rule 2: rows are ordered by server time, so the timeline reads the same for everyone. */
export function attemptTimeline(log: LoggedAttempt): AttemptEvent[] {
  return [...log.events].sort((a, b) => a.at - b.at)
}

/** Rule 4: retention follows the attempt. Deleting the attempt deletes its log. */
export function deleteAttemptLog(attemptId: string, log: LoggedAttempt): LoggedAttempt {
  return { events: log.events.filter((e) => e.attemptId !== attemptId) }
}
