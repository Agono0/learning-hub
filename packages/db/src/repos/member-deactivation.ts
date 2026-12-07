/**
 * Deactivate and reactivate a workspace member (spec 15.55, DAC-001 to DAC-003).
 *
 * One transaction per change: the member row, the audit entry and the end of the member's sessions in
 * this workspace. Content, history and the membership record are never touched (DAC-001 rule 1), so a
 * reactivation restores the member exactly (DAC-003 rule 1) with no rebuild. The actor is the verified
 * session's member, passed in by the route; there is no client-supplied actor.
 */
import { and, eq, or } from 'drizzle-orm'
import { sessionsEndedByRemoval } from '@learning-hub/core/auth/index'
import { decideDeactivation, decideReactivation } from '@learning-hub/core/workspace'
import { getDb, type LearningHubDB } from '../client'
import { ValidationError } from '../review-service'
import { userSessions, workspaceAuditLog, workspaceMembers, workspaces } from '../schema'
import { listUserSessions } from './auth-sessions'
import { withTransaction } from '../transaction'

/** The reason stored on a session ended by a deactivation (a free-text column). */
export const SESSION_DEACTIVATED_REASON = 'membership_deactivated'

type MemberRowDb = typeof workspaceMembers.$inferSelect

function load(tx: LearningHubDB, workspaceId: string, memberId: string): MemberRowDb {
  const row = tx
    .select()
    .from(workspaceMembers)
    .where(and(eq(workspaceMembers.workspaceId, workspaceId), eq(workspaceMembers.id, memberId)))
    .get()
  if (!row) throw new ValidationError(`no member ${memberId} in workspace ${workspaceId}`)
  return row
}

/**
 * The acting member's row (#4862).
 *
 * The route hands over the session's ACCOUNT actor id, which is what the other workspace-admin repos
 * take (`requireCapability` resolves it the same way); `workspace_members.id` is a different column,
 * so resolving by id alone found no row and every deactivation answered 400. Matching either column
 * keeps a caller that already passes a member row id working, the same way `principalLookup`
 * resolves its principal (`owner-auth.ts`).
 */
function loadActor(tx: LearningHubDB, workspaceId: string, actorId: string): MemberRowDb {
  const row = tx
    .select()
    .from(workspaceMembers)
    .where(
      and(
        eq(workspaceMembers.workspaceId, workspaceId),
        or(eq(workspaceMembers.actorId, actorId), eq(workspaceMembers.id, actorId)),
      ),
    )
    .get()
  if (!row) throw new ValidationError(`no member ${actorId} in workspace ${workspaceId}`)
  return row
}

function audit(
  tx: LearningHubDB,
  e: {
    workspaceId: string
    actor: string
    action: 'member.deactivated' | 'member.reactivated'
    target: string
    oldValue: unknown
    newValue: unknown
    at: string
  },
) {
  tx.insert(workspaceAuditLog).values(e).run()
}

export function deactivateMember(
  input: { workspaceId: string; actorId: string; memberId: string; reason?: string | null },
  opts: { db?: LearningHubDB; now?: string } = {},
): { memberId: string; deactivatedAt: string; sessionsRevoked: number } {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  return withTransaction((tx) => {
    const t = tx as unknown as LearningHubDB
    const actor = loadActor(t, input.workspaceId, input.actorId)
    const target = load(t, input.workspaceId, input.memberId)
    const decision = decideDeactivation({ actor, target, reason: input.reason })
    if (!decision.ok) throw new ValidationError(decision.reason)
    tx.update(workspaceMembers)
      .set({
        state: 'suspended',
        deactivatedAt: now,
        deactivatedBy: input.actorId,
        deactivationReason: decision.reason,
      })
      .where(eq(workspaceMembers.id, target.id))
      .run()
    // Every session of that person that can act in this workspace ends now; sessions bound to
    // another workspace are untouched (roles are per workspace).
    const name =
      tx
        .select({ name: workspaces.name })
        .from(workspaces)
        .where(eq(workspaces.id, input.workspaceId))
        .get()?.name ?? input.workspaceId
    const ids = sessionsEndedByRemoval(listUserSessions(target.id, { db: t }), {
      actorId: target.id,
      workspaceId: input.workspaceId,
    })
    for (const id of ids) {
      tx.update(userSessions)
        .set({ revokedAt: now, revokedReason: SESSION_DEACTIVATED_REASON, revokedNote: name })
        .where(eq(userSessions.id, id))
        .run()
    }
    audit(t, {
      workspaceId: input.workspaceId,
      actor: input.actorId,
      action: 'member.deactivated',
      target: target.id,
      oldValue: { state: target.state },
      newValue: { state: 'suspended', reason: decision.reason },
      at: now,
    })
    return { memberId: target.id, deactivatedAt: now, sessionsRevoked: ids.length }
  }, db)
}

export function reactivateMember(
  input: { workspaceId: string; actorId: string; memberId: string },
  opts: { db?: LearningHubDB; now?: string } = {},
): { memberId: string } {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  return withTransaction((tx) => {
    const t = tx as unknown as LearningHubDB
    const actor = loadActor(t, input.workspaceId, input.actorId)
    const target = load(t, input.workspaceId, input.memberId)
    const decision = decideReactivation({ actor, target })
    if (!decision.ok) throw new ValidationError(decision.reason)
    tx.update(workspaceMembers)
      .set({ state: 'active', deactivatedAt: null, deactivatedBy: null, deactivationReason: null })
      .where(eq(workspaceMembers.id, target.id))
      .run()
    audit(t, {
      workspaceId: input.workspaceId,
      actor: input.actorId,
      action: 'member.reactivated',
      target: target.id,
      oldValue: { state: 'suspended', deactivatedAt: target.deactivatedAt },
      newValue: { state: 'active' },
      at: now,
    })
    return { memberId: target.id }
  }, db)
}
