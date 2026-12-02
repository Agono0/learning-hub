/**
 * A member's own data request (MDR-001, spec 15.17): a member asks what one
 * workspace holds about them and gets an answer scoped to that workspace and
 * that person.
 *
 * Invariants:
 * - The request is made for the requester's own identity and cannot be made
 *   for another person (rule 1). {@link canRequestFor} is the only gate.
 * - The answer carries the requester's membership period and role, content
 *   attributed to them, their review history, their comments and the audit
 *   entries that name them as an actor (rule 2).
 * - Another member's rows never travel, even where the requester can read
 *   them in the app (rule 3); they are counted, not returned.
 * - Rows written before attribution existed are reported as unattributed
 *   rather than guessed at (rule 4).
 * - A person who is no longer a member is answered for the period they were
 *   a member, and the answer states that period (rule 8).
 */

/** Kinds of record an answer can carry. */
export type MemberRecordKind =
  'membership' | 'attributed_content' | 'review_history' | 'comment' | 'audit'

/** One row the answer may carry. */
export interface MemberRecordRow {
  readonly id: string
  readonly kind: MemberRecordKind
  readonly workspaceId: string
  /**
   * The principal the row is attributed to. `null` means the row predates
   * attribution, which is reported rather than guessed (rule 4).
   */
  readonly principalId: string | null
}

/** The membership the answer is scoped to. */
export interface MembershipPeriod {
  readonly role: string
  /** ISO date the membership began. */
  readonly joinedAt: string
  /** ISO date the membership ended, when the person has left. */
  readonly leftAt?: string
}

/** What the answer is about: one workspace, one person. */
export interface AnswerScope {
  readonly workspaceId: string
  readonly principalId: string
  readonly period: MembershipPeriod
}

/** The answer to one request. */
export interface ScopedAnswer {
  readonly scope: AnswerScope
  readonly rows: readonly MemberRecordRow[]
  /** Rows in this workspace that name nobody (rule 4). */
  readonly unattributed: number
  /** Rows belonging to other members, counted and withheld (rule 3). */
  readonly excludedOtherMembers: number
  /** One sentence stating the period the answer covers (rule 8). */
  readonly periodStatement: string
}

/** A refusal carries the reason the member is shown. */
export interface RequestRefusal {
  readonly allowed: false
  readonly reason: 'not-own-identity'
}

export type RequestPermission = { readonly allowed: true } | RequestRefusal

/**
 * Rule 1: a request can only be made for the requester's own identity.
 *
 * @param requesterId the principal making the request
 * @param subjectId the principal the request is about
 */
export function canRequestFor(requesterId: string, subjectId: string): RequestPermission {
  if (requesterId === subjectId) return { allowed: true }
  return { allowed: false, reason: 'not-own-identity' }
}

/**
 * Rule 8: the period sentence. A current member is answered for the time they
 * have been a member; a former member is answered for the window they were.
 */
export function periodStatement(period: MembershipPeriod): string {
  if (period.leftAt === undefined) {
    return `member since ${period.joinedAt} as ${period.role}`
  }
  return `member from ${period.joinedAt} to ${period.leftAt} as ${period.role}`
}

/**
 * Rules 2, 3, 4 and 8: build the answer for one workspace and one person.
 *
 * @param scope the workspace, principal and membership the answer is for
 * @param rows every candidate row in that workspace
 */
export function scopeAnswer(scope: AnswerScope, rows: readonly MemberRecordRow[]): ScopedAnswer {
  const inWorkspace = rows.filter((row) => row.workspaceId === scope.workspaceId)
  const own: MemberRecordRow[] = []
  let unattributed = 0
  let excludedOtherMembers = 0
  for (const row of inWorkspace) {
    if (row.principalId === null) {
      unattributed += 1
      continue
    }
    if (row.principalId === scope.principalId) {
      own.push(row)
      continue
    }
    excludedOtherMembers += 1
  }
  return {
    scope,
    rows: own,
    unattributed,
    excludedOtherMembers,
    periodStatement: periodStatement(scope.period),
  }
}
