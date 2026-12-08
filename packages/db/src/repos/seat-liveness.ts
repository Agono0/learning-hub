/**
 * The one liveness rule for a `workspace_members` row (#8305).
 *
 * A seat is live while it is active, has not been removed, and its end date is still ahead
 * (MXP-001). `principalActive` applied that rule at every route gate, and three other helpers
 * answered the same question differently: `memberWorkspaces` and `memberIdForActor` asked only "not
 * removed", so a suspended or lapsed seat still supplied a write scope and still handed the admin
 * panel a `selfMemberId`; `memberActorId` asked nothing at all, so a removed row still satisfied a
 * member claim.
 *
 * One rule, one place. The four callers keep their own questions - "may this caller act", "which
 * workspace does this caller act in", "which member row is this" - and drop their own answers to
 * "is the seat live".
 */
import { and, eq, gt, isNull, or } from 'drizzle-orm'
import { workspaceMembers } from '../schema'

/**
 * The calendar day in UTC, `YYYY-MM-DD`. One definition, imported by every door that has to agree
 * about what "today" is - a second copy is how two doors come to disagree about the same member on
 * the same day. It lives here because this is the rule that reads it.
 */
export function todayUtc(now: Date | string = new Date()): string {
  return new Date(now).toISOString().slice(0, 10)
}

/**
 * The SQL condition a live seat satisfies. `today` is injectable so a test can pin the day rather
 * than race midnight.
 */
export function liveMemberRow(today: string = todayUtc()) {
  return and(
    eq(workspaceMembers.state, 'active'),
    isNull(workspaceMembers.removedAt),
    or(isNull(workspaceMembers.endsAt), gt(workspaceMembers.endsAt, today)),
  )
}
