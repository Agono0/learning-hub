/**
 * Sessions for people who are not the install owner (spec 11 PRM-002 rule 5, PRM-007).
 *
 * `resolvePrincipal` can now admit a member's session, and #1414 proved what such a session can and
 * cannot do. Nothing issued one, which made the whole layer dormant. This file is the issuer, and it
 * answers the four questions that decide whether an issued session is safe:
 *
 *   What issues one?   `issueMemberSession`, called when a person is admitted to a workspace. Today
 *                      the one caller is invite acceptance for a tenant workspace; the page-workspace
 *                      path has no issuer yet, deliberately: a page seat is granted by an admin, and
 *                      issuing at grant time would hand the new member's token to the admin. It
 *                      belongs on that person's own sign-in. Never a route a member can call for
 *                      themselves.
 *   What is it bound to? The actor on the member row that justified it, and - on the session row -
 *                      the workspace it was issued for. The workspace binding does not by itself
 *                      limit reach: what limits reach is the seat check, which admits the session
 *                      only where the actor has an active member row (`principalActive`), so roles
 *                      stay per workspace (PRM-355 rule 2). What the binding does is scope
 *                      revocation: `sessionsEndedByRemoval` ends a session started in the workspace
 *                      being left, and leaves one started elsewhere alone.
 *   How is it revoked? `revokeMemberSessions` sets `revoked_at`, and the resolver refuses a revoked
 *                      session on the very next request. Called from every removal path.
 *   What stops it outliving the seat? Two things, deliberately independent: the seat check on every
 *                      page route (`requireWorkspaceMember` -> `principalActive`) refuses a session
 *                      whose member row is gone, and removal also revokes the sessions so a dead
 *                      session cannot be presented at all.
 */
import { and, eq, gt, isNull, or } from 'drizzle-orm'
import { todayUtc } from './owner-auth'
import type { SessionKind } from '@learning-hub/core/auth/session'
import { getDb, type LearningHubDB } from '../client'
import { pageWorkspaceMembers, userSessions, workspaceMembers } from '../schema'
import { createVerifiedSession } from './owner-auth'

type Opts = { db?: LearningHubDB; now?: number }

export interface IssuedMemberSession {
  sessionId: string
  /** Returned once; only its hash is stored. */
  token: string
  expiresAt: string
  actorId: string
  workspaceId: string
}

/**
 * Issue a session to a member of a workspace. Exactly one of `memberId` (a tenant workspace member
 * row) or `principalId` (a page workspace member row) names the seat; the actor comes from that row,
 * never from the caller, so a member cannot ask for a session as someone else.
 *
 * Refused when the seat is not there, is not active, or carries no actor: a session with no seat
 * behind it is the thing this whole design exists to prevent.
 */
export function issueMemberSession(
  input: {
    workspaceId: string
    memberId?: string
    principalId?: string
    kind?: SessionKind
    deviceLabel?: string
  },
  opts: Opts = {},
): IssuedMemberSession {
  const db = opts.db ?? getDb()
  const actorId = input.memberId
    ? tenantMemberActor(db, input.workspaceId, input.memberId)
    : input.principalId
      ? pageMemberActor(db, input.workspaceId, input.principalId)
      : null
  if (actorId === null)
    throw new Error('No active seat with an actor in this workspace for that member')
  const session = createVerifiedSession(
    {
      actorId,
      kind: input.kind ?? 'browser',
      deviceLabel: input.deviceLabel ?? 'member',
      workspaceId: input.workspaceId,
    },
    { db, now: opts.now },
  )
  return {
    sessionId: session.sessionId,
    token: session.token,
    expiresAt: session.expiresAt,
    actorId,
    workspaceId: input.workspaceId,
  }
}

/**
 * Whether this member's seat has ended by date (MXP-001 rule 4). The accept route asks before it
 * issues a session, so a lapsed seat is refused with the invite's own refusal instead of a 500
 * from the issuer.
 */
export function memberSeatLapsed(
  input: { workspaceId: string; memberId: string },
  opts: { db?: LearningHubDB; today?: string } = {},
): boolean {
  const db = opts.db ?? getDb()
  const row = db
    .select({ endsAt: workspaceMembers.endsAt })
    .from(workspaceMembers)
    .where(
      and(
        eq(workspaceMembers.workspaceId, input.workspaceId),
        eq(workspaceMembers.id, input.memberId),
      ),
    )
    .get()
  if (!row || row.endsAt === null || row.endsAt === undefined) return false
  return row.endsAt <= (opts.today ?? todayUtc())
}

function tenantMemberActor(
  db: LearningHubDB,
  workspaceId: string,
  memberId: string,
): string | null {
  const row = db
    .select({
      actorId: workspaceMembers.actorId,
      state: workspaceMembers.state,
      endsAt: workspaceMembers.endsAt,
    })
    .from(workspaceMembers)
    .where(
      and(
        eq(workspaceMembers.workspaceId, workspaceId),
        eq(workspaceMembers.id, memberId),
        isNull(workspaceMembers.removedAt),
        // MXP-001 rule 4: the end date is the removal. A member whose day has arrived holds no
        // seat, whether or not the lapse sweep has run yet - the same predicate the access gate
        // applies, so the two doors cannot disagree about the same member on the same day.
        or(isNull(workspaceMembers.endsAt), gt(workspaceMembers.endsAt, todayUtc())),
      ),
    )
    .get()
  if (!row || row.state !== 'active' || !row.actorId) return null
  return row.actorId
}

function pageMemberActor(
  db: LearningHubDB,
  workspaceId: string,
  principalId: string,
): string | null {
  const row = db
    .select({ principalId: pageWorkspaceMembers.principalId, state: pageWorkspaceMembers.state })
    .from(pageWorkspaceMembers)
    .where(
      and(
        eq(pageWorkspaceMembers.workspaceId, workspaceId),
        eq(pageWorkspaceMembers.principalId, principalId),
      ),
    )
    .get()
  if (!row || row.state !== 'active') return null
  return row.principalId
}

/**
 * Revoke every live session this actor holds for this workspace. Removal calls it, so a removed
 * member's sessions stop being accepted at all rather than being refused one seat check at a time.
 */
export function revokeMemberSessions(
  input: { workspaceId: string; actorId: string },
  opts: { db?: LearningHubDB; now?: number } = {},
): number {
  const db = opts.db ?? getDb()
  const nowIso = new Date(opts.now ?? Date.now()).toISOString()
  const live = db
    .select({ id: userSessions.id })
    .from(userSessions)
    .where(
      and(
        eq(userSessions.workspaceId, input.workspaceId),
        eq(userSessions.actorId, input.actorId),
        isNull(userSessions.revokedAt),
      ),
    )
    .all()
  if (live.length === 0) return 0
  db.update(userSessions)
    .set({ revokedAt: nowIso })
    .where(
      and(
        eq(userSessions.workspaceId, input.workspaceId),
        eq(userSessions.actorId, input.actorId),
        isNull(userSessions.revokedAt),
      ),
    )
    .run()
  return live.length
}
