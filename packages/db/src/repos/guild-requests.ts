/**
 * Guild join requests (spec SOC-1605). Rules live in `@learning-hub/core/groups`; this file applies
 * them to `guild_join_requests` and `guild_members`. One pending request per person per guild, a
 * leader or officer decides, and an undecided request reads as expired after the core window.
 */
import { and, asc, eq } from 'drizzle-orm'
import {
  canDecideRequests,
  createRequest,
  decideRequest,
  effectiveState,
  type GroupRole,
  type InviteRole,
  type JoinRequest,
  type RequestError,
} from '@learning-hub/core/groups'
import { getDb, type LearningHubDB } from '../client'
import { guildJoinRequests, guildMembers, guilds } from '../schema'

export type JoinRequestError =
  RequestError | { code: 'no_guild' } | { code: 'already_member' } | { code: 'not_found' }

function toCore(row: typeof guildJoinRequests.$inferSelect): JoinRequest {
  return {
    id: row.id,
    groupId: String(row.guildId),
    userId: row.alias,
    inviteId: row.inviteId,
    role: row.role as InviteRole,
    state: row.state,
    requestedAt: row.requestedAt,
    decidedAt: row.decidedAt,
    decidedBy: row.decidedBy,
    reason: row.reason,
  }
}

function roleOf(guildId: number, alias: string, db: LearningHubDB): GroupRole | null {
  return (
    (db
      .select({ role: guildMembers.role })
      .from(guildMembers)
      .where(and(eq(guildMembers.guildId, guildId), eq(guildMembers.alias, alias)))
      .get()?.role as GroupRole | undefined) ?? null
  )
}

function requestsOf(guildId: number, db: LearningHubDB): JoinRequest[] {
  return db
    .select()
    .from(guildJoinRequests)
    .where(eq(guildJoinRequests.guildId, guildId))
    .orderBy(asc(guildJoinRequests.requestedAt))
    .all()
    .map(toCore)
}

/** Writes the expired state for anything past its window, so the queue never shows a dead one. */
function sweep(guildId: number, now: number, db: LearningHubDB): void {
  for (const r of requestsOf(guildId, db)) {
    if (r.state === 'pending' && effectiveState(r, now) === 'expired') {
      db.update(guildJoinRequests)
        .set({ state: 'expired' })
        .where(eq(guildJoinRequests.id, r.id))
        .run()
    }
  }
}

/** Sends a request. A guild that does not approve joins sends the person straight in. */
export function requestToJoin(
  input: { id: string; guildId: number; alias: string; inviteId: string; role: InviteRole },
  now: number,
  database?: LearningHubDB,
): { ok: true; request: JoinRequest | null } | { ok: false; error: JoinRequestError } {
  const db = database ?? getDb()
  const guild = db.select().from(guilds).where(eq(guilds.id, input.guildId)).get()
  if (!guild) return { ok: false, error: { code: 'no_guild' } }
  if (roleOf(input.guildId, input.alias, db))
    return { ok: false, error: { code: 'already_member' } }
  if (!guild.joinApproval) {
    const elsewhere = db
      .select()
      .from(guildMembers)
      .where(eq(guildMembers.alias, input.alias))
      .get()
    if (elsewhere) {
      db.update(guildMembers)
        .set({ guildId: input.guildId, role: input.role, xpContributed: 0 })
        .where(eq(guildMembers.id, elsewhere.id))
        .run()
    } else {
      db.insert(guildMembers)
        .values({ guildId: input.guildId, alias: input.alias, role: input.role, xpContributed: 0 })
        .run()
    }
    return { ok: true, request: null }
  }

  sweep(input.guildId, now, db)
  const made = createRequest(
    {
      id: input.id,
      groupId: String(input.guildId),
      userId: input.alias,
      inviteId: input.inviteId,
      role: input.role,
    },
    requestsOf(input.guildId, db),
    now,
  )
  if (!made.ok) return { ok: false, error: made.error }
  db.insert(guildJoinRequests)
    .values({
      id: made.request.id,
      guildId: input.guildId,
      alias: input.alias,
      inviteId: input.inviteId,
      role: input.role,
      state: 'pending',
      requestedAt: now,
    })
    .run()
  return { ok: true, request: made.request }
}

/** The queue a leader or officer decides. Anyone else sees only their own request. */
export function listJoinRequests(
  guildId: number,
  viewer: string,
  now: number,
  database?: LearningHubDB,
): { pending: JoinRequest[]; decided: JoinRequest[]; mine: JoinRequest | null } | null {
  const db = database ?? getDb()
  if (!db.select({ id: guilds.id }).from(guilds).where(eq(guilds.id, guildId)).get()) return null
  sweep(guildId, now, db)
  const all = requestsOf(guildId, db)
  const mine = all.find((r) => r.userId === viewer) ?? null
  const role = roleOf(guildId, viewer, db)
  if (!canDecideRequests(role ?? 'member')) {
    return { pending: [], decided: [], mine }
  }
  return {
    pending: all.filter((r) => effectiveState(r, now) === 'pending'),
    decided: all
      .filter((r) => effectiveState(r, now) !== 'pending')
      .slice(-20)
      .reverse(),
    mine,
  }
}

/** Decides one request. An approval joins the person with the role the invite grants. */
export function decideJoinRequest(
  requestId: string,
  actor: string,
  decision: 'approved' | 'declined',
  reason: string | null,
  now: number,
  database?: LearningHubDB,
): { ok: true; joined: boolean } | { ok: false; error: JoinRequestError } {
  const db = database ?? getDb()
  const row = db.select().from(guildJoinRequests).where(eq(guildJoinRequests.id, requestId)).get()
  if (!row) return { ok: false, error: { code: 'not_found' } }
  const role = roleOf(row.guildId, actor, db)
  const decided = decideRequest(
    toCore(row),
    decision,
    { userId: actor, role: role ?? 'member' },
    now,
    reason ?? undefined,
  )
  if (!decided.ok) return { ok: false, error: decided.error }
  db.update(guildJoinRequests)
    .set({
      state: decided.request.state,
      decidedAt: decided.request.decidedAt,
      decidedBy: decided.request.decidedBy,
      reason: decided.request.reason ?? null,
    })
    .where(eq(guildJoinRequests.id, requestId))
    .run()

  if (decided.joinRole === null) return { ok: true, joined: false }
  const elsewhere = db.select().from(guildMembers).where(eq(guildMembers.alias, row.alias)).get()
  if (elsewhere) {
    db.update(guildMembers)
      .set({ guildId: row.guildId, role: decided.joinRole, xpContributed: 0 })
      .where(eq(guildMembers.id, elsewhere.id))
      .run()
  } else {
    db.insert(guildMembers)
      .values({ guildId: row.guildId, alias: row.alias, role: decided.joinRole, xpContributed: 0 })
      .run()
  }
  return { ok: true, joined: true }
}

/** Turns the approval switch on or off. Only a leader may. */
export function setJoinApproval(
  guildId: number,
  actor: string,
  approval: boolean,
  database?: LearningHubDB,
): { ok: true } | { ok: false; error: { code: 'forbidden' | 'no_guild' } } {
  const db = database ?? getDb()
  if (!db.select({ id: guilds.id }).from(guilds).where(eq(guilds.id, guildId)).get()) {
    return { ok: false, error: { code: 'no_guild' } }
  }
  if (roleOf(guildId, actor, db) !== 'leader') return { ok: false, error: { code: 'forbidden' } }
  db.update(guilds).set({ joinApproval: approval }).where(eq(guilds.id, guildId)).run()
  return { ok: true }
}

export function joinApprovalOf(guildId: number, database?: LearningHubDB): boolean | null {
  const db = database ?? getDb()
  const row = db
    .select({ joinApproval: guilds.joinApproval })
    .from(guilds)
    .where(eq(guilds.id, guildId))
    .get()
  return row ? row.joinApproval : null
}
