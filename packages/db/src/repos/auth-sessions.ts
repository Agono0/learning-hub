/**
 * Session rows (PRM-350, PRM-353, PRM-354, PRM-356). The rules live in
 * `@learning-hub/core/auth`; this file reads and writes `user_sessions`.
 *
 * As built: there is no sign-in yet, so `startSession` is called by whatever issues a session
 * later. What it does today is hold the two clocks, the device label and the revocation stamp, so
 * the list and the per-request check have real rows to work with.
 */
import { and, desc, eq, isNull } from 'drizzle-orm'
import {
  SESSION_ABSOLUTE_DAYS,
  adminEndMemberSessions,
  adminSessionSummary,
  canEndSession,
  membershipEffect,
  sessionsEndedByRemoval,
  sessionsToRevoke,
  type MembershipChange,
  type SessionKind,
  type AuthSession,
} from '@learning-hub/core/auth/index'
import { getDb, type LearningHubDB } from '../client'
import { ValidationError } from '../review-service'
import { userSessions, workspaceMembers, workspaces } from '../schema'

const DAY_MS = 86_400_000

export interface StartAuthSessionInput {
  id?: string
  actorId: string
  kind: SessionKind
  deviceLabel: string
  region?: string | null
  /** The workspace the session started in, when one is known (PRM-355 rule 3). */
  workspaceId?: string | null
  persistent?: boolean
}

/** Create a session. The absolute expiry is fixed here and never moves (PRM-350 rule 1). */
export function startSession(
  input: StartAuthSessionInput,
  opts: { db?: LearningHubDB; now?: string; newId?: () => string } = {},
): AuthSession {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  const id = input.id ?? (opts.newId ?? (() => crypto.randomUUID()))()
  const absoluteExpiresAt = new Date(Date.parse(now) + SESSION_ABSOLUTE_DAYS * DAY_MS).toISOString()
  db.insert(userSessions)
    .values({
      id,
      actorId: input.actorId,
      kind: input.kind,
      deviceLabel: input.deviceLabel.trim().slice(0, 120) || input.kind,
      region: input.region ?? null,
      workspaceId: input.workspaceId ?? null,
      createdAt: now,
      lastSeenAt: now,
      absoluteExpiresAt,
      persistent: input.persistent ?? false,
    })
    .run()
  return getSession(id, { db })!
}

export function getSession(id: string, opts: { db?: LearningHubDB } = {}): AuthSession | null {
  const db = opts.db ?? getDb()
  const row = db.select().from(userSessions).where(eq(userSessions.id, id)).all()[0]
  return row ? (row as AuthSession) : null
}

/** Every session this person owns, newest use first. The list rules sort and cap in core. */
export function listUserSessions(
  actorId: string,
  opts: { db?: LearningHubDB } = {},
): AuthSession[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(userSessions)
    .where(eq(userSessions.actorId, actorId))
    .orderBy(desc(userSessions.lastSeenAt))
    .all() as AuthSession[]
}

/**
 * Note activity on a session (PRM-350 rule 2). A revoked session is not touched: it is already
 * ended, and moving its clock would only confuse the list.
 */
export function touchSession(
  id: string,
  opts: { db?: LearningHubDB; now?: string } = {},
): AuthSession | null {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  db.update(userSessions)
    .set({ lastSeenAt: now })
    .where(and(eq(userSessions.id, id), isNull(userSessions.revokedAt)))
    .run()
  return getSession(id, { db })
}

/**
 * End one session (PRM-354 rule 1). Only the account owner may end it (rule 5); an ended session
 * stays in the table so the list can show it, and nothing restores it (rule 4).
 */
export function revokeSession(
  input: { sessionId: string; actorId: string; reason?: string },
  opts: { db?: LearningHubDB; now?: string } = {},
): { sessionId: string; revokedAt: string } {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  const session = getSession(input.sessionId, { db })
  if (!session) throw new ValidationError('that session does not exist')
  if (!canEndSession(session, input.actorId)) {
    throw new ValidationError('only the account owner can end a session')
  }
  if (!session.revokedAt) {
    db.update(userSessions)
      .set({ revokedAt: now, revokedReason: input.reason ?? 'ended' })
      .where(eq(userSessions.id, input.sessionId))
      .run()
  }
  return { sessionId: input.sessionId, revokedAt: session.revokedAt ?? now }
}

/**
 * End every other session of this person and keep the current one (PRM-354 rule 2). Returns the
 * ids that changed, so the screen can say the count.
 */
export function revokeOtherSessions(
  input: { actorId: string; keepSessionId: string; reason?: string },
  opts: { db?: LearningHubDB; now?: string } = {},
): { revoked: string[] } {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  const all = listUserSessions(input.actorId, { db })
  const ids = sessionsToRevoke(all, input.actorId, input.keepSessionId)
  for (const id of ids) {
    db.update(userSessions)
      .set({ revokedAt: now, revokedReason: input.reason ?? 'all_others' })
      .where(eq(userSessions.id, id))
      .run()
  }
  return { revoked: ids }
}

/**
 * The "stay signed in" choice (PRM-356 rule 2). It is stored on the session, so it can be undone
 * from another device, and it never touches the absolute expiry.
 */
export function setSessionPersistent(
  input: { sessionId: string; actorId: string; persistent: boolean },
  opts: { db?: LearningHubDB } = {},
): AuthSession {
  const db = opts.db ?? getDb()
  const session = getSession(input.sessionId, { db })
  if (!session) throw new ValidationError('that session does not exist')
  if (!canEndSession(session, input.actorId)) {
    throw new ValidationError('only the account owner can change a session')
  }
  db.update(userSessions)
    .set({ persistent: input.persistent })
    .where(eq(userSessions.id, input.sessionId))
    .run()
  return getSession(input.sessionId, { db })!
}

/**
 * A membership change under the person's sessions (PRM-355). A downgrade, a promotion and an owner
 * transfer change nothing here; a removal ends every session that can act in that workspace, stores
 * the workspace name so the sign-out line can say it, and leaves sessions bound to other workspaces
 * alone (rule 3).
 *
 * As built: this is called by the member-removal route. A role change route calls it with
 * 'downgrade' or 'promotion' and gets an empty list back, which is the rule stated in code.
 */
export function applyMembershipChangeToSessions(
  input: {
    actorId: string
    workspaceId: string
    workspaceName: string
    change: MembershipChange
  },
  opts: { db?: LearningHubDB; now?: string } = {},
): { revoked: string[]; noticeKey: string | null } {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  const effect = membershipEffect(input.change, input.workspaceName)
  if (!effect.revoke) return { revoked: [], noticeKey: null }
  const all = listUserSessions(input.actorId, { db })
  const ids = sessionsEndedByRemoval(all, {
    actorId: input.actorId,
    workspaceId: input.workspaceId,
  })
  for (const id of ids) {
    db.update(userSessions)
      .set({
        revokedAt: now,
        revokedReason: effect.reason ?? 'membership_removed',
        revokedNote: input.workspaceName,
      })
      .where(eq(userSessions.id, id))
      .run()
  }
  return { revoked: ids, noticeKey: effect.notice?.key ?? null }
}

/**
 * The workspace name the sign-out line shows (PRM-355 rule 2). Falls back to null, and the caller
 * shows the id rather than an empty sentence.
 */
export function workspaceLabel(
  workspaceId: string,
  opts: { db?: LearningHubDB } = {},
): string | null {
  const db = opts.db ?? getDb()
  const row = db.select().from(workspaces).where(eq(workspaces.id, workspaceId)).all()[0]
  return row?.name ?? null
}

export interface MemberSessionSummary {
  memberId: string
  displayName: string
  role: string
  activeCount: number
  lastActiveAt: string | null
}

/**
 * Admin console: every live member of ONE workspace, with their active session count and last
 * activity (DVC-003 rule 2).
 *
 * The workspace predicate is in the query and the workspace id is a required argument, so a
 * caller that forgets its own seat check cannot read another workspace's counts by passing an
 * id: the rows simply are not selected. The route still does its own check; this function does
 * not depend on it.
 *
 * Counts and times only. The member's actor id is read to find the sessions and is never
 * returned, and neither is a place or a device - the same rule the console shows under.
 */
export function memberSessionSummaries(
  workspaceId: string,
  opts: { db?: LearningHubDB } = {},
): MemberSessionSummary[] {
  const db = opts.db ?? getDb()
  const members = db
    .select({
      memberId: workspaceMembers.id,
      displayName: workspaceMembers.displayName,
      role: workspaceMembers.role,
      actorId: workspaceMembers.actorId,
    })
    .from(workspaceMembers)
    .where(and(eq(workspaceMembers.workspaceId, workspaceId), isNull(workspaceMembers.removedAt)))
    .all()
  return members.map((m) => {
    const sessions = m.actorId
      ? (db
          .select()
          .from(userSessions)
          .where(eq(userSessions.actorId, m.actorId))
          .all() as AuthSession[])
      : []
    const summary = adminSessionSummary({ actorId: m.actorId ?? '', sessions })
    return {
      memberId: m.memberId,
      displayName: m.displayName,
      role: m.role,
      activeCount: summary.activeCount,
      lastActiveAt: summary.lastActiveAt,
    }
  })
}

/**
 * The caller's role in one workspace, or null when they hold no seat there.
 *
 * The workspace predicate is in the query, not in the caller: a route that asks about another
 * workspace gets null rather than an answer about someone else's members.
 */
export function workspaceRoleOf(
  workspaceId: string,
  actorId: string,
  opts: { db?: LearningHubDB } = {},
): string | null {
  const db = opts.db ?? getDb()
  const row = db
    .select({ role: workspaceMembers.role })
    .from(workspaceMembers)
    .where(
      and(
        eq(workspaceMembers.workspaceId, workspaceId),
        eq(workspaceMembers.actorId, actorId),
        isNull(workspaceMembers.removedAt),
      ),
    )
    .all()[0]
  return row?.role ?? null
}

export type EndMemberSessionsOutcome =
  | { ok: true; endedCount: number; displayName: string }
  | {
      ok: false
      refusal: 'not_admin' | 'unknown_member' | 'reason_required' | 'last_owner'
      displayName: string | null
      message: string
    }

/**
 * End every active session a member holds, from the admin console (DVC-003 rules 1, 3, 4 and 5).
 *
 * Owner and admin only, decided here from the caller's own member row in this workspace, so the
 * rule holds even for a caller that reached this without a route gate. The rules themselves -
 * reason required, never the last owner, the audit record and the member's email line - stay in
 * `adminEndMemberSessions` in core; this function only supplies the rows and does the write.
 *
 * The workspace is a required argument and the member lookup is scoped to it, so a member id from
 * another workspace reads as unknown rather than being ended from here.
 */
export function endMemberSessions(input: {
  workspaceId: string
  adminActorId: string
  memberId: string
  reason: string
  at?: string
  db?: LearningHubDB
}): EndMemberSessionsOutcome {
  const db = input.db ?? getDb()
  const at = input.at ?? new Date().toISOString()
  const members = db
    .select()
    .from(workspaceMembers)
    .where(
      and(eq(workspaceMembers.workspaceId, input.workspaceId), isNull(workspaceMembers.removedAt)),
    )
    .all()
  const admin = members.find((m) => m.actorId === input.adminActorId)
  const target = members.find((m) => m.id === input.memberId)
  if (!admin || (admin.role !== 'owner' && admin.role !== 'admin')) {
    return {
      ok: false,
      refusal: 'not_admin',
      displayName: target?.displayName ?? null,
      message: "Only an owner or an admin can end a member's sessions.",
    }
  }
  if (!target) {
    return {
      ok: false,
      refusal: 'unknown_member',
      displayName: null,
      message: 'That member is not in this workspace.',
    }
  }
  const workspace = db
    .select({ name: workspaces.name })
    .from(workspaces)
    .where(eq(workspaces.id, input.workspaceId))
    .all()[0]
  const ownerCount = members.filter((m) => m.role === 'owner').length
  const sessions = target.actorId
    ? (db
        .select()
        .from(userSessions)
        .where(eq(userSessions.actorId, target.actorId))
        .all() as AuthSession[])
    : []
  const outcome = adminEndMemberSessions({
    workspaceName: workspace?.name ?? 'this workspace',
    adminId: input.adminActorId,
    targetMemberId: target.actorId ?? '',
    targetIsLastOwner: target.role === 'owner' && ownerCount === 1,
    reason: input.reason,
    at,
    sessions,
  })
  if (!outcome.ok) {
    return {
      ok: false,
      refusal: input.reason.trim() === '' ? 'reason_required' : 'last_owner',
      displayName: target.displayName,
      message: outcome.reason,
    }
  }
  db.update(userSessions)
    .set({ revokedAt: at, revokedReason: 'admin_ended' })
    .where(and(eq(userSessions.actorId, target.actorId ?? ''), isNull(userSessions.revokedAt)))
    .run()
  return { ok: true, endedCount: outcome.endedCount, displayName: target.displayName }
}
