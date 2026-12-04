/**
 * Plan-share storage (19.14, PLN-230 to PLN-237) — the tables behind the core rules in
 * `@learning-hub/core`'s `share/plan-share` and `share/plan-invite`.
 *
 * The core decides; this module maps rows to those shapes and writes what a rule returned. Two
 * things are deliberate and belong to the spec, not to this file:
 *
 * - Nothing here deletes a share. A withdrawal sets `revoked_at`, and the row keeps its token hash
 *   so a dead link cannot come back (PLN-234 rule 1).
 * - No viewer identity is stored. `plan_share_invites` holds the handle the owner typed; there is no
 *   view count, no last-viewed time and no per-person viewer table (PLN-237 rules 2 and 5).
 */
import { and, asc, desc, eq, inArray } from 'drizzle-orm'
import type {
  PlanShare,
  PlanShareMode,
  PlanShareScope,
  PlanShareVisibility,
  ShareRevokeReason,
} from '@learning-hub/core/share/plan-share'
import type { InviteState, PlanInvite } from '@learning-hub/core/share/plan-invite'
import { getDb, type LearningHubDB } from '../index'
import { planShareInvites, planShares } from '../schema'

type ShareRow = typeof planShares.$inferSelect
type InviteRow = typeof planShareInvites.$inferSelect

/** A stored share as the core rules see it. */
function shareFromRow(row: ShareRow): PlanShare {
  return {
    id: row.id,
    planId: String(row.planId),
    ownerId: row.ownerId,
    tokenHash: row.tokenHash,
    visibility: row.visibility as PlanShareVisibility,
    groupId: row.groupId,
    scope: row.scopeJson as PlanShareScope,
    createdAt: row.createdAt,
    revokedAt: row.revokedAt,
    revokedReason: (row.revokedReason ?? null) as ShareRevokeReason | null,
    scopeChanges: (row.scopeChangesJson ?? []) as PlanShare['scopeChanges'],
  }
}

/** A stored invite as the core rules see it. */
function inviteFromRow(row: InviteRow): PlanInvite {
  return {
    id: row.id,
    shareId: row.shareId,
    recipientHandle: row.recipientHandle,
    state: row.state as InviteState,
    createdAt: row.createdAt,
    expiresAt: row.expiresAt,
    acceptedAt: row.acceptedAt,
    acceptedBy: row.acceptedBy,
    modeOverride: (row.modeOverride ?? null) as PlanShareMode | null,
  }
}

/**
 * Shares, newest first. A caller that shows one plan passes `planId`; the deletion path passes
 * `ownerId` and hands the result to the core's `withdrawForOwner`.
 */
export function listPlanShares(
  opts: { planId?: number; ownerId?: string; database?: LearningHubDB } = {},
): PlanShare[] {
  const db = opts.database ?? getDb()
  const where = []
  if (opts.planId !== undefined) where.push(eq(planShares.planId, opts.planId))
  if (opts.ownerId !== undefined) where.push(eq(planShares.ownerId, opts.ownerId))
  const rows = db
    .select()
    .from(planShares)
    .where(where.length > 0 ? and(...where) : undefined)
    .orderBy(desc(planShares.createdAt), asc(planShares.id))
    .all()
  return rows.map(shareFromRow)
}

/** One share by id, or null. */
export function getPlanShare(id: string, database?: LearningHubDB): PlanShare | null {
  const db = database ?? getDb()
  const row = db.select().from(planShares).where(eq(planShares.id, id)).get()
  return row ? shareFromRow(row) : null
}

/**
 * The share a link token belongs to, withdrawn rows included, or null. The caller hashes the token
 * with the core's `hashShareToken` and passes the hash, so the token never reaches the database.
 */
export function findPlanShareByTokenHash(
  tokenHash: string,
  database?: LearningHubDB,
): PlanShare | null {
  const db = database ?? getDb()
  const row = db.select().from(planShares).where(eq(planShares.tokenHash, tokenHash)).get()
  return row ? shareFromRow(row) : null
}

/** Store a share the core's `createShare` returned. */
export function insertPlanShare(share: PlanShare, database?: LearningHubDB): PlanShare {
  const db = database ?? getDb()
  db.insert(planShares)
    .values({
      id: share.id,
      planId: Number(share.planId),
      ownerId: share.ownerId,
      tokenHash: share.tokenHash,
      visibility: share.visibility,
      groupId: share.groupId,
      scopeJson: share.scope,
      scopeChangesJson: share.scopeChanges,
      createdAt: share.createdAt,
      revokedAt: share.revokedAt,
      revokedReason: share.revokedReason,
    })
    .run()
  return share
}

/**
 * Write back what a rule changed on an existing share: its scope (a re-scope) and its withdrawal.
 * The token hash and the owner are never rewritten.
 */
export function savePlanShare(share: PlanShare, database?: LearningHubDB): PlanShare {
  const db = database ?? getDb()
  db.update(planShares)
    .set({
      scopeJson: share.scope,
      scopeChangesJson: share.scopeChanges,
      revokedAt: share.revokedAt,
      revokedReason: share.revokedReason,
    })
    .where(eq(planShares.id, share.id))
    .run()
  return share
}

/** Every invite on the given shares, oldest first. An empty list reads nothing. */
export function listPlanInvites(
  shareIds: readonly string[],
  database?: LearningHubDB,
): PlanInvite[] {
  if (shareIds.length === 0) return []
  const db = database ?? getDb()
  const rows = db
    .select()
    .from(planShareInvites)
    .where(inArray(planShareInvites.shareId, [...shareIds]))
    .orderBy(asc(planShareInvites.createdAt), asc(planShareInvites.id))
    .all()
  return rows.map(inviteFromRow)
}

/** One invite by id, or null. */
export function getPlanInvite(id: string, database?: LearningHubDB): PlanInvite | null {
  const db = database ?? getDb()
  const row = db.select().from(planShareInvites).where(eq(planShareInvites.id, id)).get()
  return row ? inviteFromRow(row) : null
}

/** Store an invite the core's `createInvite` returned. */
export function insertPlanInvite(invite: PlanInvite, database?: LearningHubDB): PlanInvite {
  const db = database ?? getDb()
  db.insert(planShareInvites)
    .values({
      id: invite.id,
      shareId: invite.shareId,
      recipientHandle: invite.recipientHandle,
      state: invite.state,
      createdAt: invite.createdAt,
      expiresAt: invite.expiresAt,
      acceptedAt: invite.acceptedAt,
      acceptedBy: invite.acceptedBy,
      modeOverride: invite.modeOverride,
    })
    .run()
  return invite
}

/** Write back an invite's state, acceptance or mode override. The handle stays as it was typed. */
export function savePlanInvite(invite: PlanInvite, database?: LearningHubDB): PlanInvite {
  const db = database ?? getDb()
  db.update(planShareInvites)
    .set({
      state: invite.state,
      acceptedAt: invite.acceptedAt,
      acceptedBy: invite.acceptedBy,
      modeOverride: invite.modeOverride,
    })
    .where(eq(planShareInvites.id, invite.id))
    .run()
  return invite
}
