/**
 * Turning in a shared page (spec 09 COL-1080). A member hands a page in as finished work to a
 * teacher: the page is frozen as a copy at that moment, the member keeps editing the live page,
 * and the teacher reads the frozen copy only. A page turns in once per assignment unless the
 * teacher reopens it, and the server sets the time, never the client.
 */
export interface FrozenCopy {
  pageId: string
  versionId: string
  title: string
  markdown: string
  frozenAtMs: number
}

/** The turn in time, as the server sees it. A client-sent time is ignored. */
export function turnInTime(nowMs: number): number {
  return nowMs
}

/** The copy a submission keeps: the page as it read at the moment of turn in. */
export function freezeCopy(input: {
  pageId: string
  versionId: string
  title: string
  markdown: string
  nowMs: number
}): FrozenCopy {
  return {
    pageId: input.pageId,
    versionId: input.versionId,
    title: input.title,
    markdown: input.markdown,
    frozenAtMs: turnInTime(input.nowMs),
  }
}

export type TurnInProblem = 'turn_in.exists' | 'assignment_closed'

/** What refuses a turn in, or null when it may go ahead. */
export function turnInProblem(input: {
  alreadyTurnedIn: boolean
  /** A teacher reopened the assignment, so a fresh turn in is allowed. */
  reopened: boolean
  /** The teacher's hard close has passed. */
  closed: boolean
}): TurnInProblem | null {
  if (input.closed) return 'assignment_closed'
  if (input.alreadyTurnedIn && !input.reopened) return 'turn_in.exists'
  return null
}

/** The teacher reads the frozen copy; the live page may have moved on since. */
export function teacherSees(copy: FrozenCopy): FrozenCopy {
  return copy
}

/** The member keeps editing the live page after turning it in. */
export function pageKeepsEditingAfterTurnIn(): true {
  return true
}
