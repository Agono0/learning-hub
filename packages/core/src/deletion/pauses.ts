/**
 * A deletion the app cannot complete on its own (spec 22.17, REL-1908).
 *
 * Three cases need a person: a course with enrolled learners and no co-author, a group with members
 * and no co-leader, and an account that holds the only copy of a shared plan. Each names what the
 * app does instead, so the statement on the request screen is not only a list of blockers (rule 5).
 * A paused request keeps the account intact and raises an item for a person (rule 2), the person is
 * told plainly and offered the cancel (rule 3), and the pause has a stated maximum after which the
 * fallback runs and the deletion proceeds (rule 4).
 *
 * Which of the three this tree can actually detect is a fact about the schema, not a choice: a plan
 * share records who owns it and how many times it was copied, and a guild membership records the
 * alias and the role, so both are provable. A course records its owner in `owner_actor_id` (set from
 * the verified principal when it is created), so the case fires for owned courses. A course made
 * before that column has NULL there: it is unowned and unresolved, and the case does not fire for it
 * until someone claims it. Nothing infers an owner.
 */

export const MAX_PAUSE_DAYS = 14

export type PauseReason =
  | 'course-with-learners-no-coauthor'
  | 'group-with-members-no-coleader'
  | 'shared-plan-copied-by-others'

export interface PauseCase {
  readonly reason: PauseReason
  /** What the app does instead, as the request screen states it (rule 5). */
  readonly fallback: string
  /** The sentence the person reads (rule 3). */
  readonly line: string
  /** Whether this tree can detect the case at all (see the header). */
  readonly detectable: boolean
}

export const PAUSE_CASES: readonly PauseCase[] = [
  {
    reason: 'course-with-learners-no-coauthor',
    fallback: 'unpublish',
    line: 'A course you teach has learners and no co-author, so it is unpublished rather than deleted, and the deletion waits for a person.',
    detectable: true,
  },
  {
    reason: 'group-with-members-no-coleader',
    fallback: 'close',
    line: 'A group you lead has members and no co-leader, so it is closed with a notice to its members and the deletion waits for a person.',
    detectable: true,
  },
  {
    reason: 'shared-plan-copied-by-others',
    fallback: 'withdraw-share',
    line: 'A plan you shared has been copied by someone else, so the share is withdrawn and their copy stays theirs, and the deletion waits for a person.',
    detectable: true,
  },
]

/**
 * The line the statement shows for courses that record no owner at all (#3991).
 *
 * A course made before `owner_actor_id` existed has NULL there. Nothing in this tree can say who
 * made it with enough authority to pause a deletion on their behalf, so those courses pause nothing:
 * the run proceeds, the course stays exactly as it is, and the statement says so rather than leaving
 * the person to find out afterwards. Whoever can edit the course can claim it, and a claimed course
 * pauses its owner's deletion from then on. This is a count about the install, not about the
 * account, which is why it is not part of `AccountHoldings`.
 */
export function unownedCoursesLine(count: number): string | null {
  if (count <= 0) return null
  if (count === 1) {
    return 'A course with learners has no recorded owner, so nothing pauses for it. It stays as it is until someone who can edit it claims it.'
  }
  return `${count} courses with learners have no recorded owner, so nothing pauses for them. They stay as they are until someone who can edit them claims them.`
}

/** What a run can read about an account before it deletes anything. */
export interface AccountHoldings {
  readonly coursesWithLearnersNoCoAuthor: number
  readonly groupsLedWithoutCoLeader: number
  readonly sharedPlansCopied: number
}

/**
 * Rule 2: the first case that holds, in the order the statement lists them. `null` means nothing
 * blocks the run. A case this tree cannot detect is never returned, whatever its count says.
 */
export function pauseFor(holdings: AccountHoldings): PauseCase | null {
  const counts: Record<PauseReason, number> = {
    'course-with-learners-no-coauthor': holdings.coursesWithLearnersNoCoAuthor,
    'group-with-members-no-coleader': holdings.groupsLedWithoutCoLeader,
    'shared-plan-copied-by-others': holdings.sharedPlansCopied,
  }
  for (const entry of PAUSE_CASES) {
    if (entry.detectable && counts[entry.reason] > 0) return entry
  }
  return null
}

/** Rule 4: the stated maximum, as a date the person can read. */
export function pauseDeadline(raisedAt: string, days: number = MAX_PAUSE_DAYS): string {
  return new Date(Date.parse(raisedAt) + days * 86_400_000).toISOString()
}

/** Rule 4: after the maximum the fallback runs and the deletion proceeds. */
export function pauseExpired(
  raisedAt: string,
  now: string,
  days: number = MAX_PAUSE_DAYS,
): boolean {
  return Date.parse(now) >= Date.parse(pauseDeadline(raisedAt, days))
}

/** Rule 5: every case names its own outcome, so a statement can say what happens rather than only what blocks. */
export function fallbackFor(reason: PauseReason): string {
  const found = PAUSE_CASES.find((entry) => entry.reason === reason)
  if (!found) throw new Error(`unknown pause reason: ${reason}`)
  return found.fallback
}

/** Rule 1: the three cases with what happens instead, for the statement above the confirm action. */
export function pauseStatement(): readonly string[] {
  return PAUSE_CASES.map((entry) =>
    entry.detectable ? entry.line : `${entry.line} This tree cannot detect this case yet.`,
  )
}

/** Rule 3: the message a paused person reads, including the cancel they still hold. */
export function pausedNotice(input: {
  readonly reason: PauseReason
  readonly raisedAt: string
  readonly scheduledFor: string
}): string {
  const entry = PAUSE_CASES.find((candidate) => candidate.reason === input.reason)
  const line = entry?.line ?? 'A shared record needs a person before this deletion can run.'
  return [
    line,
    `Your account is intact and the deletion is paused until ${pauseDeadline(input.raisedAt)}.`,
    `You can cancel the deletion, and nothing is deleted until then. The date it would have run was ${input.scheduledFor}.`,
  ].join(' ')
}
