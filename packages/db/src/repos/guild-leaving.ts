/**
 * A leader who wants to leave or close a group (spec SOC-1805). The rules live in
 * `@learning-hub/core/guilds`; this file reads and writes `guilds.closed_at` and `guild_closures`.
 * A leader hands the group to someone in the same flow, or closes it with a confirmation that names
 * what happens to members. A closed group stops messages, keeps its history readable for 30 days,
 * and its members are told once with the date.
 */
import { and, eq, isNull } from 'drizzle-orm'
import {
  canPost,
  checkClose,
  checkLeave,
  closeConfirmation,
  closureNotice,
  handOverCandidates,
  historyReadable,
  type LeaveError,
  type MemberRef,
} from '@learning-hub/core/guilds/leaving'
import { getDb, type LearningHubDB } from '../client'
import { guildClosures, guildMembers, guilds, planShares } from '../schema'
import { withTransaction } from '../transaction'

export type LeaveFailure = LeaveError | { code: 'not_found' } | { code: 'already_closed' }

function membersOf(guildId: number, db: LearningHubDB): MemberRef[] {
  return db
    .select()
    .from(guildMembers)
    .where(eq(guildMembers.guildId, guildId))
    .all()
    .map((m) => ({ alias: m.alias, role: m.role as MemberRef['role'] }))
}

/** What a leaving leader can do here: who they may hand to, and the confirmation text. */
export function leavingState(
  guildId: number,
  database?: LearningHubDB,
): {
  closed: boolean
  candidates: string[]
  confirmation: string
  canPost: boolean
  historyReadable: boolean
} | null {
  const db = database ?? getDb()
  const guild = db.select().from(guilds).where(eq(guilds.id, guildId)).get()
  if (!guild) return null
  const members = membersOf(guildId, db)
  const now = Date.now()
  return {
    closed: guild.closedAt !== null,
    candidates: handOverCandidates(members, members.find((m) => m.role === 'leader')?.alias ?? ''),
    confirmation: closeConfirmation(members.length),
    canPost: canPost(guild.closedAt ?? null),
    historyReadable: historyReadable(guild.closedAt ?? null, now),
  }
}

/**
 * Leaves as leader: either hands the group to a successor, or closes it when a close was chosen and
 * confirmed. Anything else is refused, so a group is never left leaderless.
 */
export function leaveAsLeader(
  input: {
    guildId: number
    actor: string
    successor?: string | null
    close?: boolean
    confirmed?: boolean
  },
  now: number,
  database?: LearningHubDB,
): { ok: true; closed: boolean; notice: string | null } | { ok: false; error: LeaveFailure } {
  const db = database ?? getDb()
  const guild = db.select().from(guilds).where(eq(guilds.id, input.guildId)).get()
  if (!guild) return { ok: false, error: { code: 'not_found' } }
  if (guild.closedAt !== null) return { ok: false, error: { code: 'already_closed' } }
  const members = membersOf(input.guildId, db)
  const actor = members.find((m) => m.alias === input.actor)
  if (!actor) return { ok: false, error: { code: 'not_leader' } }
  const candidates = handOverCandidates(members, input.actor)
  const checked = checkLeave({
    actorRole: actor.role,
    candidates,
    successor: input.successor ?? null,
    closeChosen: input.close === true,
  })
  if (!checked.ok) return checked
  if (input.close) {
    const closeOk = checkClose({ confirmed: input.confirmed === true })
    if (!closeOk.ok) return closeOk
  }
  return withTransaction((tx) => {
    if (input.close) {
      tx.update(guilds).set({ closedAt: now }).where(eq(guilds.id, input.guildId)).run()
      tx.insert(guildClosures)
        .values({
          guildId: input.guildId,
          closedAt: now,
          noticeSentAt: now,
          memberCount: members.length,
        })
        .run()
      // PLN-233 rule 8: a closed group's plan shares go with it. The rows are not deleted, so the
      // token hash stays and every link already handed out is dead for good; `group_deleted` is the
      // reason the core already defines for this (ShareRevokeReason). Membership was the only thing
      // checking those shares, and a closed group has no roster left to check.
      tx.update(planShares)
        .set({ revokedAt: now, revokedReason: 'group_deleted' })
        .where(and(eq(planShares.groupId, String(input.guildId)), isNull(planShares.revokedAt)))
        .run()
      return { ok: true as const, closed: true, notice: closureNotice(guild.name, now) }
    }
    tx.update(guildMembers)
      .set({ role: 'leader' })
      .where(and(eq(guildMembers.guildId, input.guildId), eq(guildMembers.alias, input.successor!)))
      .run()
    tx.delete(guildMembers)
      .where(and(eq(guildMembers.guildId, input.guildId), eq(guildMembers.alias, input.actor)))
      .run()
    return { ok: true as const, closed: false, notice: null }
  }, db)
}

/** The closure row, which is what the notice and the history window read. */
export function closureOf(
  guildId: number,
  database?: LearningHubDB,
): { closedAt: number; noticeSentAt: number | null; memberCount: number } | null {
  const db = database ?? getDb()
  const row = db.select().from(guildClosures).where(eq(guildClosures.guildId, guildId)).get()
  return row
    ? { closedAt: row.closedAt, noticeSentAt: row.noticeSentAt, memberCount: row.memberCount }
    : null
}
