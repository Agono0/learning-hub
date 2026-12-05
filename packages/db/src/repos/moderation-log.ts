/**
 * The moderation log (spec SOC-506). Rules live in `@learning-hub/core/moderation`; this file only
 * appends and reads. Nothing here updates or deletes a row, a correction is a new row pointing at
 * the one it corrects, and the account owner reads their own rows with the actor reduced to a role
 * and a short id.
 */
import { and, asc, eq } from 'drizzle-orm'
import {
  appendEntry,
  ownerView,
  type LogEntry,
  type LogError,
  type LogKind,
  type ModeratorRole,
} from '@learning-hub/core/moderation'
import { can as guildCan, type GroupRole } from '@learning-hub/core/groups'
import { getDb, type LearningHubDB } from '../client'
import { guildMembers, moderationLog } from '../schema'

export type ModerationLogError = LogError | { code: 'not_moderator' } | { code: 'not_found' }

function toCore(row: typeof moderationLog.$inferSelect): LogEntry {
  return {
    id: row.id,
    actorId: row.actorId,
    actorRole: row.actorRole as ModeratorRole,
    targetKind: row.targetKind,
    targetId: row.targetId,
    kind: row.kind as LogKind,
    reason: row.reason,
    before: row.before,
    after: row.after,
    correctsId: row.correctsId,
    at: row.at,
  }
}

function guildRoleOf(guildId: number, alias: string, db: LearningHubDB): GroupRole | null {
  return (
    (db
      .select({ role: guildMembers.role })
      .from(guildMembers)
      .where(and(eq(guildMembers.guildId, guildId), eq(guildMembers.alias, alias)))
      .get()?.role as GroupRole | undefined) ?? null
  )
}

/** Writes one row. There is no path that writes an action without one. */
export function appendLog(
  input: {
    id: string
    guildId: number
    actorId: string
    actorRole: string
    targetKind: string
    targetId: string
    kind: string
    reason: string
    before?: string | null
    after?: string | null
    correctsId?: string | null
  },
  now: number,
  database?: LearningHubDB,
): { ok: true; entry: LogEntry } | { ok: false; error: ModerationLogError } {
  const db = database ?? getDb()
  const made = appendEntry(input, now)
  if (!made.ok) return made
  db.insert(moderationLog)
    .values({
      ...input,
      before: input.before ?? null,
      after: input.after ?? null,
      correctsId: input.correctsId ?? null,
      at: now,
    })
    .run()
  return made
}

/** The guild's log, oldest first, for a member who may remove messages. */
export function logForGuild(
  guildId: number,
  viewer: string,
  database?: LearningHubDB,
): LogEntry[] | null {
  const db = database ?? getDb()
  if (!guildCan(guildRoleOf(guildId, viewer, db), 'remove_message')) return null
  return db
    .select()
    .from(moderationLog)
    .where(eq(moderationLog.guildId, guildId))
    .orderBy(asc(moderationLog.at))
    .all()
    .map(toCore)
}

/** The rows about one account, with the actor reduced, so a person can read their own history. */
export function logForAccount(
  guildId: number,
  alias: string,
  database?: LearningHubDB,
): ReturnType<typeof ownerView> {
  const db = database ?? getDb()
  const rows = db
    .select()
    .from(moderationLog)
    .where(and(eq(moderationLog.guildId, guildId), eq(moderationLog.targetId, alias)))
    .orderBy(asc(moderationLog.at))
    .all()
    .map(toCore)
  return ownerView(rows, alias)
}

/**
 * Reading a private snapshot is itself an action, so the read writes a row first and returns what
 * was read. A member who is not a moderator gets nothing.
 */
export function readSnapshot(
  input: { id: string; guildId: number; actorId: string; targetKind: string; targetId: string },
  now: number,
  database?: LearningHubDB,
): { ok: true } | { ok: false; error: ModerationLogError } {
  const db = database ?? getDb()
  const role = guildRoleOf(input.guildId, input.actorId, db)
  if (!guildCan(role, 'remove_message')) return { ok: false, error: { code: 'not_moderator' } }
  const made = appendLog(
    {
      ...input,
      actorRole: role === 'leader' ? 'senior_moderator' : 'moderator',
      kind: 'snapshot_read',
      reason: 'read a reported snapshot',
    },
    now,
    db,
  )
  return made.ok ? { ok: true } : { ok: false, error: made.error }
}

/** Whether an alias may read the guild's log here, for the panel to know what to show. */
export function canReadLog(guildId: number, alias: string, database?: LearningHubDB): boolean {
  const db = database ?? getDb()
  return guildCan(guildRoleOf(guildId, alias, db), 'remove_message')
}
