/**
 * Group messages with mentions, one level replies and an honest unread count (spec SOC-1701,
 * SOC-1702, SOC-1704). The rules live in `@learning-hub/core/groups`; this file reads and writes
 * `group_messages`, `message_mentions` and `group_read_positions`. A mention resolves only to a
 * current member, one notification per person per message, a reply attaches to its thread's root,
 * and the unread count comes from a stored position, never from a read row per message.
 */
import { and, asc, eq } from 'drizzle-orm'
import { filterContentSafety } from '@learning-hub/core/online'
import {
  attachTo,
  displayCount,
  markRead,
  needsRecompute,
  notificationsFor,
  parentView,
  quoteLine,
  replyCount,
  resolveMentions,
  threadOrder,
  unreadCount,
  withinMessageLimit,
  type ThreadMessage,
} from '@learning-hub/core/groups'
import { getDb, type LearningHubDB } from '../index'
import { groupMessages, groupReadPositions, messageMentions } from '../schema'

export type GroupMessageError =
  { code: 'too_long' } | { code: 'unsafe' } | { code: 'not_found' } | { code: 'empty' }

export interface MessageView {
  id: string
  guildId: number
  author: string
  body: string
  parentId: string | null
  createdAt: number
  editedAt: number | null
  deleted: boolean
}

function newId(prefix: string): string {
  const b = new Uint8Array(6)
  globalThis.crypto.getRandomValues(b)
  return `${prefix}_${Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')}`
}

function toView(row: typeof groupMessages.$inferSelect): MessageView {
  return {
    id: row.id,
    guildId: row.guildId,
    author: row.author,
    body: row.deletedAt ? '' : row.body,
    parentId: row.parentId,
    createdAt: row.createdAt,
    editedAt: row.editedAt,
    deleted: row.deletedAt !== null,
  }
}

function asThread(view: MessageView): ThreadMessage {
  return {
    id: view.id,
    parentId: view.parentId,
    body: view.body,
    createdAt: view.createdAt,
    deleted: view.deleted,
  }
}

/** Posts a message. A reply attaches to its thread's root so the depth stays one. */
export function postMessage(
  input: {
    guildId: number
    author: string
    body: string
    parentId?: string | null
    members: string[]
    groupHandle?: string
    muted?: boolean
  },
  now: number,
  database?: LearningHubDB,
):
  | {
      ok: true
      message: MessageView
      notify: string[]
      plain: string[]
      groupWide: boolean
      notifications: number
      quote: string | null
    }
  | { ok: false; error: GroupMessageError } {
  const db = database ?? getDb()
  const body = input.body.trim()
  if (!body) return { ok: false, error: { code: 'empty' } }
  if (!withinMessageLimit(body)) return { ok: false, error: { code: 'too_long' } }
  if (!filterContentSafety(body).isClean) return { ok: false, error: { code: 'unsafe' } }
  let parentId: string | null = null
  if (input.parentId) {
    const rows = db
      .select()
      .from(groupMessages)
      .where(eq(groupMessages.guildId, input.guildId))
      .all()
    const byId = new Map(rows.map((r) => [r.id, asThread(toView(r))]))
    if (!byId.has(input.parentId)) return { ok: false, error: { code: 'not_found' } }
    parentId = attachTo(byId, input.parentId)
  }
  const row: typeof groupMessages.$inferInsert = {
    id: newId('gm'),
    guildId: input.guildId,
    author: input.author,
    body,
    parentId,
    createdAt: now,
  }
  db.insert(groupMessages).values(row).run()
  const resolution = resolveMentions({
    body,
    author: input.author,
    members: input.members,
    groupHandle: input.groupHandle,
  })
  for (const mentioned of resolution.notify) {
    db.insert(messageMentions)
      .values({
        id: newId('mm'),
        messageId: row.id,
        guildId: input.guildId,
        mentioned,
        resolved: 1,
        createdAt: now,
      })
      .run()
  }
  return {
    ok: true,
    message: toView(row as typeof groupMessages.$inferSelect),
    notify: resolution.notify,
    plain: resolution.plain,
    groupWide: resolution.groupWide,
    notifications: notificationsFor(resolution, input.muted ?? false),
    quote: parentId
      ? quoteLine(
          db.select().from(groupMessages).where(eq(groupMessages.id, parentId)).get()?.body ?? '',
        )
      : null,
  }
}

/** The room: newest last, a deleted message kept as a marker. */
export function messagesOf(guildId: number, database?: LearningHubDB): MessageView[] {
  const db = database ?? getDb()
  return db
    .select()
    .from(groupMessages)
    .where(eq(groupMessages.guildId, guildId))
    .orderBy(asc(groupMessages.createdAt))
    .all()
    .map(toView)
}

/** One thread: the parent, then its replies in time order, with the count from the rows. */
export function threadOf(
  guildId: number,
  messageId: string,
  database?: LearningHubDB,
): {
  parent: MessageView
  parentState: 'deleted' | 'shown'
  replies: MessageView[]
  count: number
} | null {
  const db = database ?? getDb()
  const rows = db.select().from(groupMessages).where(eq(groupMessages.guildId, guildId)).all()
  const all = rows.map(toView)
  const target = all.find((m) => m.id === messageId)
  if (!target) return null
  const root = target.parentId ? (all.find((m) => m.id === target.parentId) ?? target) : target
  const replies = all.filter((m) => m.parentId === root.id)
  const ordered = threadOrder(asThread(root), replies.map(asThread)).map((t) =>
    all.find((m) => m.id === t.id)!,
  )
  return {
    parent: root,
    parentState: parentView(asThread(root)),
    replies: ordered.slice(1),
    count: replyCount(replies.map(asThread)),
  }
}

/** The unread count for one person in one group, from the stored position. */
export function unreadFor(
  guildId: number,
  reader: string,
  database?: LearningHubDB,
): { exact: number; display: string; recomputed: boolean } {
  const db = database ?? getDb()
  const rows = db
    .select()
    .from(groupMessages)
    .where(eq(groupMessages.guildId, guildId))
    .orderBy(asc(groupMessages.createdAt))
    .all()
  const position = db
    .select()
    .from(groupReadPositions)
    .where(and(eq(groupReadPositions.guildId, guildId), eq(groupReadPositions.reader, reader)))
    .get()
  const readUpTo = position?.lastReadMessageId
    ? rows.findIndex((r) => r.id === position.lastReadMessageId) + 1
    : 0
  if (needsRecompute(rows.length, readUpTo)) {
    return { exact: 0, display: displayCount(0), recomputed: true }
  }
  const exact = unreadCount(rows.length, readUpTo)
  return { exact, display: displayCount(exact), recomputed: false }
}

/** Marking a group read sets the position to the newest message at that moment. */
export function markGroupRead(
  input: { guildId: number; reader: string },
  now: number,
  database?: LearningHubDB,
): { ok: true; position: number } {
  const db = database ?? getDb()
  const rows = db
    .select()
    .from(groupMessages)
    .where(eq(groupMessages.guildId, input.guildId))
    .orderBy(asc(groupMessages.createdAt))
    .all()
  const newest = rows.length ? rows[rows.length - 1]!.id : null
  const existing = db
    .select()
    .from(groupReadPositions)
    .where(
      and(
        eq(groupReadPositions.guildId, input.guildId),
        eq(groupReadPositions.reader, input.reader),
      ),
    )
    .get()
  const value = {
    guildId: input.guildId,
    reader: input.reader,
    lastReadMessageId: newest,
    lastReadAt: now,
  }
  if (existing) {
    db.update(groupReadPositions)
      .set(value)
      .where(
        and(
          eq(groupReadPositions.guildId, input.guildId),
          eq(groupReadPositions.reader, input.reader),
        ),
      )
      .run()
  } else {
    db.insert(groupReadPositions).values(value).run()
  }
  return { ok: true, position: markRead(rows.length) }
}

/** The mentions waiting for one person, newest first. */
export function mentionsFor(
  mentioned: string,
  database?: LearningHubDB,
): { messageId: string; guildId: number; createdAt: number }[] {
  const db = database ?? getDb()
  return db
    .select()
    .from(messageMentions)
    .where(eq(messageMentions.mentioned, mentioned))
    .all()
    .map((r) => ({ messageId: r.messageId, guildId: r.guildId, createdAt: r.createdAt }))
}
