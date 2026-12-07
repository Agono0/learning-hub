/**
 * Group invites, join requests, the waiting list and a checked leave (spec SOC-1601 to SOC-1607).
 * The rules live in `@learning-hub/core/groups`; this file stores digests and rows and applies
 * them. The hash and the random numbers are passed in, so the caller picks the platform crypto and
 * tests stay deterministic. An invite code is returned once, at creation, and never read back.
 */
import { and, eq, isNull } from 'drizzle-orm'
import {
  codeFromRandom,
  decideJoin,
  decideRequest,
  inviteListRows,
  lookupInvite,
  pruneInvites,
  revokeInvite,
  validateInviteRequest,
  createRequest,
  canLeave,
  type GroupInvite,
  type GroupRole,
  type InviteListRow,
  type InviteRequestError,
  type JoinRequest,
  type LeaveError,
  type RequestError,
  type WaitEntry,
} from '@learning-hub/core/groups'
import { getDb, type LearningHubDB } from '../client'
import {
  guildInvites,
  guildJoinRequests,
  guildMembers,
  guildWaitlist,
  guilds,
  planShares,
} from '../schema'
import type { GuildInviteRow, GuildJoinRequestRow } from '../schema'
import { normalizeHandle } from '@learning-hub/core/share/plan-invite'
import { ownerHandleOrNull } from './plan-shares'
import { withTransaction } from '../transaction'

/** Kept for readers of the repo: errors an invite call can return. */
export type GuildInviteError = InviteRequestError | { code: 'not_allowed' } | { code: 'no_guild' }

function toInvite(r: GuildInviteRow): GroupInvite {
  return { ...r, groupId: String(r.guildId), codeDigest: r.codeDigest }
}

function roleOf(alias: string, guildId: number, db: LearningHubDB): GroupRole | null {
  const m = db
    .select()
    .from(guildMembers)
    .where(and(eq(guildMembers.guildId, guildId), eq(guildMembers.alias, alias)))
    .get()
  return m ? m.role : null
}

const canManage = (role: GroupRole | null) => role === 'leader' || role === 'officer'

export type CreateInviteResult =
  { ok: true; code: string; inviteId: string } | { ok: false; error: GuildInviteError }

/** Creates an invite. Only a leader or officer may. The code is returned here and nowhere else. */
export function createGuildInvite(
  input: {
    guildId: number
    byAlias: string
    lifetimeMs: number
    maxUses?: number
    role?: 'member' | 'officer'
    id: string
    randoms: number[]
    digest: (code: string) => string
    now: number
  },
  database?: LearningHubDB,
): CreateInviteResult {
  const db = database ?? getDb()
  if (!db.select({ id: guilds.id }).from(guilds).where(eq(guilds.id, input.guildId)).get()) {
    return { ok: false, error: { code: 'no_guild' } }
  }
  if (!canManage(roleOf(input.byAlias, input.guildId, db))) {
    return { ok: false, error: { code: 'not_allowed' } }
  }
  const existing = db
    .select()
    .from(guildInvites)
    .where(eq(guildInvites.guildId, input.guildId))
    .all()
    .map(toInvite)
  const err = validateInviteRequest(
    { lifetimeMs: input.lifetimeMs, maxUses: input.maxUses },
    existing,
    input.now,
  )
  if (err) return { ok: false, error: err }
  const code = codeFromRandom(input.randoms)
  db.insert(guildInvites)
    .values({
      id: input.id,
      guildId: input.guildId,
      codeDigest: input.digest(code),
      role: input.role ?? 'member',
      maxUses: input.maxUses ?? 1,
      usedCount: 0,
      expiresAt: input.now + input.lifetimeMs,
      createdBy: input.byAlias,
      createdAt: input.now,
    })
    .run()
  // Drop tombstones past 7 days and cap the stored rows.
  const keep = new Set(
    pruneInvites(
      [
        ...existing,
        toInvite(db.select().from(guildInvites).where(eq(guildInvites.id, input.id)).get()!),
      ],
      input.now,
    ).map((i) => i.id),
  )
  for (const old of existing) {
    if (!keep.has(old.id)) db.delete(guildInvites).where(eq(guildInvites.id, old.id)).run()
  }
  return { ok: true, code, inviteId: input.id }
}

/** The list the owner sees: no code, last use to the minute. Leaders and officers only. */
export function listGuildInvites(
  guildId: number,
  byAlias: string,
  now: number,
  database?: LearningHubDB,
): InviteListRow[] | null {
  const db = database ?? getDb()
  if (!canManage(roleOf(byAlias, guildId, db))) return null
  return inviteListRows(
    db.select().from(guildInvites).where(eq(guildInvites.guildId, guildId)).all().map(toInvite),
    now,
  )
}

export function revokeGuildInvite(
  inviteId: string,
  byAlias: string,
  now: number,
  database?: LearningHubDB,
): boolean {
  const db = database ?? getDb()
  const row = db.select().from(guildInvites).where(eq(guildInvites.id, inviteId)).get()
  if (!row || !canManage(roleOf(byAlias, row.guildId, db))) return false
  const next = revokeInvite(toInvite(row), byAlias, now)
  db.update(guildInvites)
    .set({ revokedAt: next.revokedAt, revokedBy: next.revokedBy ?? null })
    .where(eq(guildInvites.id, inviteId))
    .run()
  return true
}

export type JoinByCodeResult =
  | { result: 'not_found' }
  | { result: 'already_member' }
  | { result: 'joined'; guildId: number }
  | { result: 'pending'; requestId: string }
  | { result: 'already_pending'; requestId: string }
  | { result: 'waiting'; position: number }

/**
 * Joins by a typed code. Every bad code, expired, used up or revoked invite returns the same
 * `not_found`. A guild that needs approval makes a request. A full guild makes a waiting entry.
 */
/**
 * Puts an alias in a guild. A person belongs to one guild: if they are in another, that row moves
 * (as joinGuild and the request and waitlist paths do) instead of a second row being added, which
 * left getMyGuildMembership to pick one of two (#3804).
 */
function placeMember(
  tx: Parameters<Parameters<typeof withTransaction>[0]>[0],
  guildId: number,
  alias: string,
  role: GroupRole,
): void {
  const elsewhere = tx.select().from(guildMembers).where(eq(guildMembers.alias, alias)).get()
  if (elsewhere) {
    if (elsewhere.guildId === guildId) return
    tx.update(guildMembers)
      .set({ guildId, role, xpContributed: 0 })
      .where(eq(guildMembers.id, elsewhere.id))
      .run()
    return
  }
  tx.insert(guildMembers).values({ guildId, alias, role, xpContributed: 0 }).run()
}

export function joinGuildByCode(
  input: {
    alias: string
    typedCode: string
    digest: (code: string) => string
    requestId: string
    now: number
  },
  database?: LearningHubDB,
): JoinByCodeResult {
  const db = database ?? getDb()
  return withTransaction((tx) => {
    const invites = tx.select().from(guildInvites).all().map(toInvite)
    const hit = lookupInvite(input.typedCode, invites, input.digest, input.now)
    if (!hit.found) return { result: 'not_found' } as const
    const inv = hit.invite
    const guildId = Number(inv.groupId)
    const guild = tx.select().from(guilds).where(eq(guilds.id, guildId)).get()
    if (!guild) return { result: 'not_found' } as const
    if (roleOf(input.alias, guildId, tx as unknown as LearningHubDB)) {
      return { result: 'already_member' } as const
    }
    const useUp = () =>
      tx
        .update(guildInvites)
        .set({ usedCount: inv.usedCount + 1, lastUsedAt: input.now })
        .where(eq(guildInvites.id, inv.id))
        .run()

    if (guild.joinApproval) {
      const requests = tx
        .select()
        .from(guildJoinRequests)
        .where(eq(guildJoinRequests.guildId, guildId))
        .all()
        .map(toRequest)
      const made = createRequest(
        {
          id: input.requestId,
          groupId: String(guildId),
          userId: input.alias,
          inviteId: inv.id,
          role: inv.role,
        },
        requests,
        input.now,
      )
      if (!made.ok) {
        return {
          result: 'already_pending',
          requestId: (made.error as { requestId: string }).requestId,
        } as const
      }
      tx.insert(guildJoinRequests)
        .values({
          id: made.request.id,
          guildId,
          alias: input.alias,
          inviteId: inv.id,
          role: inv.role,
          requestedAt: input.now,
        })
        .run()
      useUp()
      return { result: 'pending', requestId: made.request.id } as const
    }

    const memberCount = tx
      .select()
      .from(guildMembers)
      .where(eq(guildMembers.guildId, guildId))
      .all().length
    const waitlist: WaitEntry[] = tx
      .select()
      .from(guildWaitlist)
      .where(eq(guildWaitlist.guildId, guildId))
      .all()
      .map((w) => ({ userId: w.alias, joinedAt: w.joinedAt, offeredAt: w.offeredAt }))
    const decision = decideJoin(guild.memberLimit, memberCount, waitlist, input.alias)
    if (decision.result === 'waiting') {
      tx.insert(guildWaitlist)
        .values({ guildId, alias: input.alias, joinedAt: input.now })
        .onConflictDoNothing()
        .run()
      useUp()
      return { result: 'waiting', position: decision.position } as const
    }
    if (decision.result === 'already_waiting') {
      return { result: 'waiting', position: decision.position } as const
    }
    placeMember(tx, guildId, input.alias, inv.role)
    useUp()
    return { result: 'joined', guildId } as const
  }, db)
}

function toRequest(r: GuildJoinRequestRow): JoinRequest {
  return {
    id: r.id,
    groupId: String(r.guildId),
    userId: r.alias,
    inviteId: r.inviteId,
    role: r.role,
    state: r.state,
    requestedAt: r.requestedAt,
    decidedAt: r.decidedAt,
    decidedBy: r.decidedBy,
    reason: r.reason,
  }
}

export type DecideRequestResult =
  | { ok: true; state: 'approved' | 'declined' }
  | { ok: false; error: RequestError | { code: 'unknown_request' } }

/** A leader or officer decides. Approval joins with the invite's role. Nothing else is decided. */
export function decideGuildJoinRequest(
  requestId: string,
  deciderAlias: string,
  decision: 'approved' | 'declined',
  now: number,
  reason?: string,
  database?: LearningHubDB,
): DecideRequestResult {
  const db = database ?? getDb()
  return withTransaction((tx) => {
    const row = tx.select().from(guildJoinRequests).where(eq(guildJoinRequests.id, requestId)).get()
    if (!row) return { ok: false, error: { code: 'unknown_request' } } as const
    const role = roleOf(deciderAlias, row.guildId, tx as unknown as LearningHubDB) ?? 'member'
    const res = decideRequest(toRequest(row), decision, { userId: deciderAlias, role }, now, reason)
    if (!res.ok) return { ok: false, error: res.error } as const
    tx.update(guildJoinRequests)
      .set({
        state: res.request.state,
        decidedAt: now,
        decidedBy: deciderAlias,
        reason: res.request.reason ?? null,
      })
      .where(eq(guildJoinRequests.id, requestId))
      .run()
    if (decision === 'approved' && res.joinRole) {
      placeMember(tx, row.guildId, row.alias, res.joinRole)
    }
    return { ok: true, state: decision } as const
  }, db)
}

/**
 * A live plan share the leaver still owns, so the leaving screen can name it (PLN-233 rule 3).
 * `shareId` is what the withdraw endpoint takes; `guildId` and `planId` are what the sentence
 * says. The share is not revoked by leaving: rule 3 keeps it live and offers the withdrawal.
 */
export interface LiveGroupShare {
  shareId: string
  guildId: number
  planId: string
}

export type LeaveGuildResult =
  { ok: true; liveGroupShares: LiveGroupShare[] } | { ok: false; error: LeaveError }

/**
 * The account this install answers to, or null when there is none to compare against.
 *
 * Only an install with no owner is null. The catch that used to be here swallowed a failed owner
 * lookup as well, so the leaver was told that none of their shares was live when the truth was that
 * it could not be checked - the one answer this notice must never give (#3791 review).
 */
function ownerAliasOrNull(db: LearningHubDB): string | null {
  return ownerHandleOrNull({ db })
}

/** Leaves the guild. The sole leader must name a successor, who then becomes leader. */
export function leaveGuildChecked(
  alias: string,
  successorAlias?: string,
  database?: LearningHubDB,
): LeaveGuildResult {
  const db = database ?? getDb()
  // PLN-233 rule 3: leaving does not delete the share, and it does not go quiet about it either.
  // The owner is told which of their group shares are still live so the leaving screen can offer
  // the withdrawal, which is the existing one (`withdrawPlanShare`). Only the account that owns a
  // share is told about it: a member who owns nothing gets an empty list.
  const ownerAlias = ownerAliasOrNull(db)
  const isOwner = ownerAlias !== null && normalizeHandle(ownerAlias) === normalizeHandle(alias)
  return withTransaction((tx) => {
    const me = tx.select().from(guildMembers).where(eq(guildMembers.alias, alias)).get()
    if (!me) return { ok: false, error: { code: 'not_a_member' } } as const
    const all = tx.select().from(guildMembers).where(eq(guildMembers.guildId, me.guildId)).all()
    const members = all.map((m) => ({ userId: m.alias, role: m.role, leftAt: null }))
    const err = canLeave(members, alias)
    if (err) {
      const succ =
        successorAlias && all.find((m) => m.alias === successorAlias && m.alias !== alias)
      if (err.code === 'sole_leader' && succ) {
        tx.update(guildMembers).set({ role: 'leader' }).where(eq(guildMembers.id, succ.id)).run()
      } else {
        return { ok: false, error: err } as const
      }
    }
    const liveGroupShares: LiveGroupShare[] = isOwner
      ? tx
          .select({ id: planShares.id, planId: planShares.planId })
          .from(planShares)
          .where(and(eq(planShares.groupId, String(me.guildId)), isNull(planShares.revokedAt)))
          .all()
          .map((row) => ({ shareId: row.id, guildId: me.guildId, planId: String(row.planId) }))
      : []
    tx.delete(guildMembers).where(eq(guildMembers.id, me.id)).run()
    return { ok: true, liveGroupShares } as const
  }, db)
}
