/**
 * Guild member limit and waiting list storage (spec SOC-1607). Rules live in
 * `@learning-hub/core/groups`; this file applies them to `guild_waitlist`, `guild_members` and
 * `guilds.member_limit`. A place offered by a freed slot is held for the window in the core rules
 * and then goes to the next person in order.
 */
import { and, asc, eq, isNotNull } from 'drizzle-orm'
import {
  admitOnLimitRaise,
  can,
  decideJoin,
  offerFreedPlaces,
  releaseExpiredOffers,
  type WaitEntry,
} from '@learning-hub/core/groups'
import { getDb, type LearningHubDB } from '../client'
import { guildMembers, guilds, guildWaitlist } from '../schema'

export type WaitlistError =
  | { code: 'no_guild' }
  | { code: 'needs_request' }
  | { code: 'not_offered' }
  | { code: 'full' }
  | { code: 'forbidden' }
  | { code: 'bad_limit' }

export interface WaitlistRow {
  alias: string
  joinedAt: number
  offeredAt: number | null
  position: number
}

function queueOf(guildId: number, db: LearningHubDB): WaitEntry[] {
  return db
    .select()
    .from(guildWaitlist)
    .where(eq(guildWaitlist.guildId, guildId))
    .orderBy(asc(guildWaitlist.joinedAt), asc(guildWaitlist.alias))
    .all()
    .map((w) => ({ userId: w.alias, joinedAt: w.joinedAt, offeredAt: w.offeredAt }))
}

function memberCountOf(guildId: number, db: LearningHubDB): number {
  return db
    .select({ alias: guildMembers.alias })
    .from(guildMembers)
    .where(eq(guildMembers.guildId, guildId))
    .all().length
}

function roleOf(guildId: number, alias: string, db: LearningHubDB): string | null {
  return (
    db
      .select({ role: guildMembers.role })
      .from(guildMembers)
      .where(and(eq(guildMembers.guildId, guildId), eq(guildMembers.alias, alias)))
      .get()?.role ?? null
  )
}

/** Offers a freed place to the next people in line and drops offers that ran out of time. */
export function sweepWaitlist(guildId: number, now: number, database?: LearningHubDB): void {
  const db = database ?? getDb()
  const guild = db.select().from(guilds).where(eq(guilds.id, guildId)).get()
  if (!guild) return
  const released = releaseExpiredOffers(queueOf(guildId, db), now)
  for (const alias of released.released) {
    db.delete(guildWaitlist)
      .where(and(eq(guildWaitlist.guildId, guildId), eq(guildWaitlist.alias, alias)))
      .run()
  }
  const offered = offerFreedPlaces(
    guild.memberLimit,
    memberCountOf(guildId, db),
    released.waitlist,
    now,
  )
  for (const entry of offered.waitlist) {
    if (entry.offeredAt === null) continue
    db.update(guildWaitlist)
      .set({ offeredAt: entry.offeredAt })
      .where(and(eq(guildWaitlist.guildId, guildId), eq(guildWaitlist.alias, entry.userId)))
      .run()
  }
}

/** Joins when there is room, and takes a place in line when there is not. */
export function joinGuildWithWaitlist(
  guildId: number,
  alias: string,
  now: number,
  database?: LearningHubDB,
):
  | { ok: true; result: 'joined' | 'waiting' | 'already_waiting'; position?: number }
  | { ok: false; error: WaitlistError } {
  const db = database ?? getDb()
  const guild = db.select().from(guilds).where(eq(guilds.id, guildId)).get()
  if (!guild) return { ok: false, error: { code: 'no_guild' } }
  const member = roleOf(guildId, alias, db)
  if (member) return { ok: true, result: 'joined' }
  if (guild.joinApproval) return { ok: false, error: { code: 'needs_request' } }

  sweepWaitlist(guildId, now, db)
  const decision = decideJoin(
    guild.memberLimit,
    memberCountOf(guildId, db),
    queueOf(guildId, db),
    alias,
  )
  if (decision.result === 'joined') {
    const elsewhere = db.select().from(guildMembers).where(eq(guildMembers.alias, alias)).get()
    if (elsewhere) {
      db.update(guildMembers)
        .set({ guildId, role: 'member', xpContributed: 0 })
        .where(eq(guildMembers.id, elsewhere.id))
        .run()
    } else {
      db.insert(guildMembers).values({ guildId, alias, role: 'member', xpContributed: 0 }).run()
    }
    db.delete(guildWaitlist)
      .where(and(eq(guildWaitlist.guildId, guildId), eq(guildWaitlist.alias, alias)))
      .run()
    return { ok: true, result: 'joined' }
  }
  if (decision.result === 'waiting') {
    db.insert(guildWaitlist)
      .values({ guildId, alias, joinedAt: now, offeredAt: null })
      .onConflictDoNothing()
      .run()
  }
  return { ok: true, result: decision.result, position: decision.position }
}

/** The line, in order, with the position of each person. Reading it is open to any member. */
export function listWaitlist(
  guildId: number,
  now: number,
  database?: LearningHubDB,
): { rows: WaitlistRow[]; memberCount: number; limit: number | null } | null {
  const db = database ?? getDb()
  const guild = db.select().from(guilds).where(eq(guilds.id, guildId)).get()
  if (!guild) return null
  sweepWaitlist(guildId, now, db)
  const rows = queueOf(guildId, db).map((w, position) => ({
    alias: w.userId,
    joinedAt: w.joinedAt,
    offeredAt: w.offeredAt,
    position,
  }))
  return { rows, memberCount: memberCountOf(guildId, db), limit: guild.memberLimit }
}

export function leaveWaitlistFor(
  guildId: number,
  alias: string,
  database?: LearningHubDB,
): boolean {
  const db = database ?? getDb()
  const res = db
    .delete(guildWaitlist)
    .where(and(eq(guildWaitlist.guildId, guildId), eq(guildWaitlist.alias, alias)))
    .run()
  return (res?.changes ?? 0) > 0
}

/** Takes an offered place. The offer must still be open and the guild must still have room. */
export function acceptOfferedPlace(
  guildId: number,
  alias: string,
  now: number,
  database?: LearningHubDB,
): { ok: true } | { ok: false; error: WaitlistError } {
  const db = database ?? getDb()
  const guild = db.select().from(guilds).where(eq(guilds.id, guildId)).get()
  if (!guild) return { ok: false, error: { code: 'no_guild' } }
  sweepWaitlist(guildId, now, db)
  const entry = db
    .select()
    .from(guildWaitlist)
    .where(and(eq(guildWaitlist.guildId, guildId), eq(guildWaitlist.alias, alias)))
    .get()
  if (!entry || entry.offeredAt === null) return { ok: false, error: { code: 'not_offered' } }
  if (guild.memberLimit !== null && memberCountOf(guildId, db) >= guild.memberLimit) {
    return { ok: false, error: { code: 'full' } }
  }
  const elsewhere = db.select().from(guildMembers).where(eq(guildMembers.alias, alias)).get()
  if (elsewhere) {
    db.update(guildMembers)
      .set({ guildId, role: 'member', xpContributed: 0 })
      .where(eq(guildMembers.id, elsewhere.id))
      .run()
  } else {
    db.insert(guildMembers).values({ guildId, alias, role: 'member', xpContributed: 0 }).run()
  }
  db.delete(guildWaitlist)
    .where(and(eq(guildWaitlist.guildId, guildId), eq(guildWaitlist.alias, alias)))
    .run()
  sweepWaitlist(guildId, now, db)
  return { ok: true }
}

/**
 * Sets the member limit. Only a leader may. Raising it admits people from the line in order, and
 * the caller is told how many were admitted.
 */
export function setGuildMemberLimit(
  guildId: number,
  actor: string,
  limit: number | null,
  now: number,
  database?: LearningHubDB,
): { ok: true; admitted: string[] } | { ok: false; error: WaitlistError } {
  const db = database ?? getDb()
  if (!can(roleOf(guildId, actor, db), 'rename_group')) {
    return { ok: false, error: { code: 'forbidden' } }
  }
  if (limit !== null && (!Number.isInteger(limit) || limit < 2 || limit > 500)) {
    return { ok: false, error: { code: 'bad_limit' } }
  }
  db.update(guilds).set({ memberLimit: limit }).where(eq(guilds.id, guildId)).run()
  const raised = admitOnLimitRaise(limit, memberCountOf(guildId, db), queueOf(guildId, db))
  for (const alias of raised.admitted) {
    const elsewhere = db.select().from(guildMembers).where(eq(guildMembers.alias, alias)).get()
    if (elsewhere) {
      db.update(guildMembers)
        .set({ guildId, role: 'member', xpContributed: 0 })
        .where(eq(guildMembers.id, elsewhere.id))
        .run()
    } else {
      db.insert(guildMembers).values({ guildId, alias, role: 'member', xpContributed: 0 }).run()
    }
    db.delete(guildWaitlist)
      .where(and(eq(guildWaitlist.guildId, guildId), eq(guildWaitlist.alias, alias)))
      .run()
  }
  sweepWaitlist(guildId, now, db)
  return { ok: true, admitted: raised.admitted }
}

/** People holding an open offer, for the leader view. */
export function offeredPlaces(guildId: number, database?: LearningHubDB): string[] {
  const db = database ?? getDb()
  return db
    .select({ alias: guildWaitlist.alias })
    .from(guildWaitlist)
    .where(and(eq(guildWaitlist.guildId, guildId), isNotNull(guildWaitlist.offeredAt)))
    .all()
    .map((r) => r.alias)
}
