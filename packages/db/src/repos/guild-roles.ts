/**
 * Guild role actions (spec SOC-1801 to 1804, 1805). Rules come from `@learning-hub/core/groups`.
 * A promotion is told to the person and announced once, a demotion only to the person. Mutes stop
 * posting and never reading. Every officer action writes a log row that role changes never edit.
 */
import { and, eq } from 'drizzle-orm'
import {
  demote,
  mayPost,
  mute,
  promote,
  type Mute,
  type RoleMember,
} from '@learning-hub/core/groups'
import { getDb, type LearningHubDB } from '../client'
import { guildMembers, guildModLog, guildMutes, guilds } from '../schema'
import { withTransaction } from '../transaction'

function members(guildId: number, db: LearningHubDB): RoleMember[] {
  return db
    .select()
    .from(guildMembers)
    .where(eq(guildMembers.guildId, guildId))
    .all()
    .map((m) => ({ alias: m.alias, role: m.role }))
}

function groupName(guildId: number, db: LearningHubDB): string {
  return db.select().from(guilds).where(eq(guilds.id, guildId)).get()?.name ?? 'the guild'
}

export function listRoleMembers(guildId: number, database?: LearningHubDB): RoleMember[] {
  return members(guildId, database ?? getDb())
}

export function promoteMember(
  guildId: number,
  actor: string,
  target: string,
  to: 'officer' | 'leader',
  now: number,
  database?: LearningHubDB,
) {
  const db = database ?? getDb()
  return withTransaction((tx) => {
    const t = tx as unknown as LearningHubDB
    const res = promote(members(guildId, t), actor, target, to, groupName(guildId, t))
    if (!res.ok) return res
    tx.update(guildMembers)
      .set({ role: to })
      .where(and(eq(guildMembers.guildId, guildId), eq(guildMembers.alias, target)))
      .run()
    tx.insert(guildModLog)
      .values({ guildId, actor, action: `promote_${to}`, target, at: now })
      .run()
    return res
  }, db)
}

export function demoteMember(
  guildId: number,
  actor: string,
  target: string,
  now: number,
  database?: LearningHubDB,
) {
  const db = database ?? getDb()
  return withTransaction((tx) => {
    const t = tx as unknown as LearningHubDB
    const res = demote(members(guildId, t), actor, target, groupName(guildId, t))
    if (!res.ok) return res
    const role = res.change.members.find((m) => m.alias === target)!.role
    tx.update(guildMembers)
      .set({ role })
      .where(and(eq(guildMembers.guildId, guildId), eq(guildMembers.alias, target)))
      .run()
    tx.insert(guildModLog).values({ guildId, actor, action: 'demote', target, at: now }).run()
    return res
  }, db)
}

export function muteMember(
  input: {
    guildId: number
    actor: string
    target: string
    period: string
    id: string
    now: number
  },
  database?: LearningHubDB,
) {
  const db = database ?? getDb()
  return withTransaction((tx) => {
    const t = tx as unknown as LearningHubDB
    const res = mute(
      members(input.guildId, t),
      input.actor,
      input.target,
      input.period,
      input.now,
      null,
    )
    if (!res.ok) return res
    tx.insert(guildMutes)
      .values({
        id: input.id,
        guildId: input.guildId,
        alias: input.target,
        mutedBy: input.actor,
        period: res.mute.period,
        startsAt: res.mute.startsAt,
        endsAt: res.mute.endsAt,
      })
      .run()
    tx.insert(guildModLog)
      .values({
        guildId: input.guildId,
        actor: input.actor,
        action: 'mute',
        target: input.target,
        period: res.mute.period,
        at: input.now,
      })
      .run()
    return res
  }, db)
}

/** Posting is refused while a mute runs. Reading is never affected. */
export function mayPostInGuild(
  guildId: number,
  alias: string,
  now: number,
  database?: LearningHubDB,
): boolean {
  const db = database ?? getDb()
  const rows = db
    .select()
    .from(guildMutes)
    .where(and(eq(guildMutes.guildId, guildId), eq(guildMutes.alias, alias)))
    .all()
  const mutes: Mute[] = rows.map((r) => ({
    target: r.alias,
    by: r.mutedBy,
    period: r.period,
    startsAt: r.startsAt,
    endsAt: r.endsAt,
  }))
  return mayPost(mutes, alias, now)
}

/** A person's own role and any active mute, shown on the group page without asking. */
export function myGuildStanding(
  guildId: number,
  alias: string,
  now: number,
  database?: LearningHubDB,
) {
  const db = database ?? getDb()
  const me = db
    .select()
    .from(guildMembers)
    .where(and(eq(guildMembers.guildId, guildId), eq(guildMembers.alias, alias)))
    .get()
  if (!me) return null
  const active = db
    .select()
    .from(guildMutes)
    .where(and(eq(guildMutes.guildId, guildId), eq(guildMutes.alias, alias)))
    .all()
    .filter((m) => m.startsAt <= now && now < m.endsAt)
    .sort((a, b) => b.endsAt - a.endsAt)[0]
  return { role: me.role, mutedUntil: active ? active.endsAt : null }
}

/** Log rows for leaders and officers. Alias, action, period and time only. */
export function listGuildModLog(guildId: number, alias: string, database?: LearningHubDB) {
  const db = database ?? getDb()
  const me = members(guildId, db).find((m) => m.alias === alias)
  if (!me || me.role === 'member') return null
  return db
    .select()
    .from(guildModLog)
    .where(eq(guildModLog.guildId, guildId))
    .all()
    .sort((a, b) => b.at - a.at)
    .map((r) => ({
      actor: r.actor,
      action: r.action,
      target: r.target,
      period: r.period,
      at: r.at,
    }))
}
