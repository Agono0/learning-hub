/**
 * Submission states and teacher actions (spec 20.02 LMS-002).
 *
 * A submission moves through draft, submitted, locked and reopened. With
 * "require submit" on, a learner edits a draft freely and cannot edit after
 * submitting. A teacher may revert a submission to draft, and that is refused
 * while the grade is locked. Every transition produces an event row with the
 * actor and the time, so history is shown. Bulk actions return a result per
 * row, so a partial failure is visible. Reverting a draft is idempotent: it
 * changes nothing and says so. A group assignment can require every member to
 * contribute before the group counts as submitted, and the outstanding
 * members are listed.
 *
 * Pure: the caller persists the events.
 */

export type SubmissionState = 'draft' | 'submitted' | 'locked' | 'reopened'

export interface Submission {
  id: string
  state: SubmissionState
  /** Set when a teacher locked it. */
  lockedBy?: string
  gradeLocked?: boolean
  /** Member ids for a group assignment, each with whether they contributed. */
  group?: readonly { memberId: string; contributed: boolean }[]
}

export interface Transition {
  id: string
  from: SubmissionState
  to: SubmissionState
  actor: string
  at: number
  /** True when nothing changed, as a revert of a draft does. */
  noop?: boolean
}

export type TransitionResult =
  | { ok: true; transition: Transition; state: SubmissionState }
  | { ok: false; refused: 'grade-locked' | 'not-a-teacher' | 'invalid-transition' }

const TEACHER_TARGETS: Record<'revert' | 'lock' | 'reopen', SubmissionState[]> = {
  revert: ['submitted', 'locked', 'reopened'],
  lock: ['submitted', 'reopened'],
  reopen: ['locked'],
}

/** A learner may edit a draft, and with require-submit on that is the only editable state. */
export function canLearnerEdit(input: { state: SubmissionState; requireSubmit: boolean }): boolean {
  return input.requireSubmit
    ? input.state === 'draft'
    : input.state === 'draft' || input.state === 'reopened'
}

/** Teacher actions in one place, so the refusal reason is the same everywhere. */
export function teacherAction(input: {
  submission: Submission
  action: 'revert' | 'lock' | 'reopen'
  actor: string
  at: number
  isTeacher: boolean
}): TransitionResult {
  const s = input.submission
  if (!input.isTeacher) return { ok: false, refused: 'not-a-teacher' }
  if (input.action === 'revert' && s.gradeLocked) return { ok: false, refused: 'grade-locked' }
  if (input.action === 'revert' && s.state === 'draft')
    return {
      ok: true,
      state: 'draft',
      transition: {
        id: s.id,
        from: 'draft',
        to: 'draft',
        actor: input.actor,
        at: input.at,
        noop: true,
      },
    }
  if (!TEACHER_TARGETS[input.action].includes(s.state))
    return { ok: false, refused: 'invalid-transition' }
  const to: SubmissionState =
    input.action === 'revert' ? 'draft' : input.action === 'lock' ? 'locked' : 'reopened'
  return {
    ok: true,
    state: to,
    transition: { id: s.id, from: s.state, to, actor: input.actor, at: input.at },
  }
}

/** A learner submits; only a draft or a reopened submission can be submitted. */
export function learnerSubmit(input: {
  submission: Submission
  actor: string
  at: number
}): TransitionResult {
  const s = input.submission
  if (s.state !== 'draft' && s.state !== 'reopened')
    return { ok: false, refused: 'invalid-transition' }
  return {
    ok: true,
    state: 'submitted',
    transition: { id: s.id, from: s.state, to: 'submitted', actor: input.actor, at: input.at },
  }
}

export interface BulkResult {
  id: string
  ok: boolean
  refused?: string
}

/** A bulk action reports one row per submission, so a partial failure is visible. */
export function bulk(
  submissions: readonly Submission[],
  action: (s: Submission) => TransitionResult,
): { results: BulkResult[]; changed: number; failed: number } {
  const results = submissions.map((s) => {
    const r = action(s)
    return r.ok ? { id: s.id, ok: true } : { id: s.id, ok: false, refused: r.refused }
  })
  return {
    results,
    changed: results.filter((r) => r.ok).length,
    failed: results.filter((r) => !r.ok).length,
  }
}

/** A group counts as submitted only when every member contributed, and the outstanding ones are named. */
export function groupState(group: readonly { memberId: string; contributed: boolean }[]): {
  complete: boolean
  outstanding: string[]
} {
  const outstanding = group.filter((m) => !m.contributed).map((m) => m.memberId)
  return { complete: outstanding.length === 0, outstanding }
}
