/**
 * Group messages with mentions, one level replies and an honest unread count (spec SOC-1701,
 * SOC-1702, SOC-1704). The rules live in `@learning-hub/core/groups` (`messages.ts`); this file
 * reads and writes `group_messages`, `message_mentions` and `group_read_positions`. A mention
 * resolves only to a current member, a muted group sends no OS notification, a reply attaches to
 * its thread's root, and the unread count comes from a stored read time.
 */
import { and, asc, eq } from 'drizzle-orm'
import { filterContentSafety } from '@learning-hub/core/online'
import {
  displayUnread,
  markRead,
  planDeliveries,
  replyCount,
  resolveMentions,
  threadInOrder,
  threadParentFor,
  unreadCount,
  validateMessage,
  type GroupMemberRef,
  type NotifyMode,
  type ThreadMessage,
} from '@learning-hub/core/groups'
import { getDb, type LearningHubDB } from '../client'
import { groupMessages, groupReadPositions, messageMentions } from '../schema'

export type GroupMessageError =
  | { code: 'empty' }
  | { code: 'too_long'; max: number; length: number }
  | { code: 'unsafe' }
  | { code: 'not_found' }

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
  return { id: view.id, parentId: view.parentId, deleted: view.deleted, createdAt: view.createdAt }
}

function rowsOf(guildId: number, db: LearningHubDB) {
  return db
    .select()
    .from(groupMessages)
    .where(eq(groupMessages.guildId, guildId))
    .orderBy(asc(groupMessages.createdAt))
    .all()
}

/** Posts a message. A reply attaches to its thread's root so the depth stays one. */
export function postMessage(
  input: {
    guildId: number
    author: string
    body: string
    parentId?: string | null
    members: GroupMemberRef[]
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
      inApp: number
      quote: string | null
    }
  | { ok: false; error: GroupMessageError } {
  const db = database ?? getDb()
  const error = validateMessage(input.body, filterContentSafety)
  if (error) return { ok: false, error }
  const rows = rowsOf(input.guildId, db)
  const threads = rows.map((r) => asThread(toView(r)))
  let parentId: string | null = null
  if (input.parentId) {
    const found = threadParentFor(input.parentId, threads)
    if ('error' in found) return { ok: false, error: { code: 'not_found' } }
    parentId = found.parentId
  }
  const row: typeof groupMessages.$inferInsert = {
    id: newId('gm'),
    guildId: input.guildId,
    author: input.author,
    body: input.body.trim(),
    parentId,
    createdAt: now,
  }
  db.insert(groupMessages).values(row).run()
  const resolution = resolveMentions(input.body, input.members, input.author)
  for (const mentioned of resolution.userIds) {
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
  const everyone = input.members.filter((m) => !m.left).map((m) => m.userId)
  const mode: NotifyMode = input.muted ? 'muted' : 'mentions'
  const modes: Record<string, NotifyMode> = Object.fromEntries(everyone.map((id) => [id, mode]))
  const deliveries = planDeliveries(resolution.userIds, modes, everyone, input.author)
  const parent = parentId ? rows.find((r) => r.id === parentId) : undefined
  return {
    ok: true,
    message: toView(row as typeof groupMessages.$inferSelect),
    notify: resolution.userIds,
    plain: resolution.plain,
    groupWide: resolution.groupWide,
    notifications: deliveries.filter((d) => d.push).length,
    inApp: deliveries.filter((d) => d.inApp).length,
    quote: parent ? parent.body.split('\n')[0]!.slice(0, 120) : null,
  }
}

/** The room: oldest first, a deleted message kept as a marker. */
export function messagesOf(guildId: number, database?: LearningHubDB): MessageView[] {
  const db = database ?? getDb()
  return rowsOf(guildId, db).map(toView)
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
  const all = messagesOf(guildId, db)
  const target = all.find((m) => m.id === messageId)
  if (!target) return null
  const rootId = target.parentId ?? target.id
  const ordered = threadInOrder(rootId, all.map(asThread))
  const views = ordered
    .map((t) => all.find((m) => m.id === t.id))
    .filter((m): m is MessageView => Boolean(m))
  const root = views[0] ?? target
  return {
    parent: root,
    parentState: root.deleted ? 'deleted' : 'shown',
    replies: views.slice(1),
    count: replyCount(rootId, all.map(asThread)),
  }
}

/** The unread count for one person in one group, from the stored read time. */
export function unreadFor(
  guildId: number,
  reader: string,
  database?: LearningHubDB,
): { exact: number; display: string; recomputed: boolean } {
  const db = database ?? getDb()
  const times = rowsOf(guildId, db).map((r) => r.createdAt)
  const position = db
    .select()
    .from(groupReadPositions)
    .where(and(eq(groupReadPositions.guildId, guildId), eq(groupReadPositions.reader, reader)))
    .get()
  const exact = unreadCount(times, position?.lastReadAt ?? Number.NaN)
  return { exact, display: displayUnread(exact), recomputed: false }
}

/** Marking a group read sets the position to the newest message at that moment. */
export function markGroupRead(
  input: { guildId: number; reader: string },
  now: number,
  database?: LearningHubDB,
): { ok: true; position: number } {
  const db = database ?? getDb()
  const rows = rowsOf(input.guildId, db)
  const newest = rows.length ? rows[rows.length - 1]! : null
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
  const position = markRead(
    rows.map((r) => r.createdAt),
    existing?.lastReadAt ?? 0,
  )
  const value = {
    guildId: input.guildId,
    reader: input.reader,
    lastReadMessageId: newest?.id ?? null,
    lastReadAt: rows.length ? position : now,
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
  return { ok: true, position }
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
