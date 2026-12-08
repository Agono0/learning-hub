/**
 * The reading inbox's rows (spec 18/06 RWF-009, migration 717).
 *
 * The ordering, the four reasons and the duplicate key live in `@learning-hub/core/reading/inbox`;
 * this file stores and returns the rows. Two decisions are made here rather than in the core:
 *
 *  - `url_key` is the normalized address from CLP-007, written on every row that has an address, so a
 *    second import of the same bookmarks file is a no-op instead of a second copy of the queue.
 *  - A save that matches a row already in the queue returns that row (`duplicate: true`) rather than
 *    throwing on the unique index. The index is the guarantee; the read before the write is what makes
 *    the answer useful to the screen.
 */
import { and, asc, eq, isNull } from 'drizzle-orm'
import { normalizeUrl } from '@learning-hub/core/capture/url-normalize'
import {
  MAX_QUEUE_ITEMS,
  normalizeReason,
  queueKey,
  type QueueDraft,
  type QueueReason,
  type ReadingQueueItem,
} from '@learning-hub/core/reading/inbox'
import { getDb, type LearningHubDB } from '../client'
import { readingQueue } from '../schema'
import { installScopeMatches } from './install-scope'

type Opts = { db?: LearningHubDB; now?: Date; workspaceId: string | null }

interface QueueRow {
  id: number
  title: string
  url: string | null
  urlKey: string | null
  sourceId: number | null
  reason: string | null
  folder: string | null
  addedAt: string
  readAt: string | null
}

const toItem = (row: QueueRow): ReadingQueueItem => ({
  id: row.id,
  title: row.title,
  url: row.url,
  sourceId: row.sourceId,
  reason: normalizeReason(row.reason),
  addedAt: row.addedAt,
  readAt: row.readAt,
  folder: row.folder,
})

/** The address a duplicate is decided on; null for an item that points at a source. */
export function urlKeyOf(url: string | null | undefined): string | null {
  if (!url || url.trim() === '') return null
  return normalizeUrl(url).normalized
}

export interface ListQueueOptions extends Opts {
  /** Include the items already marked read. The queue list leaves them out by default. */
  includeRead?: boolean
  limit?: number
}

/** The queue, oldest save first; the core sorts it into reason groups for display. */
export function listReadingQueue(opts: ListQueueOptions): ReadingQueueItem[] {
  const db = opts.db ?? getDb()
  const limit = Math.min(opts.limit ?? MAX_QUEUE_ITEMS, MAX_QUEUE_ITEMS)
  const base = db.select().from(readingQueue)
  const scope = installScopeMatches(readingQueue.workspaceId, opts.workspaceId)
  const rows = (
    opts.includeRead ? base.where(scope) : base.where(and(scope, isNull(readingQueue.readAt)))
  )
    .orderBy(asc(readingQueue.addedAt), asc(readingQueue.id))
    .limit(limit)
    .all() as QueueRow[]
  return rows.map(toItem)
}

/** One item, or null when the id is not in the queue. */
export function getReadingQueueItem(id: number, opts: Opts): ReadingQueueItem | null {
  const db = opts.db ?? getDb()
  const row = db
    .select()
    .from(readingQueue)
    .where(and(eq(readingQueue.id, id), installScopeMatches(readingQueue.workspaceId, opts.workspaceId)))
    .get() as QueueRow | undefined
  return row ? toItem(row) : null
}

export interface AddQueueResult {
  item: ReadingQueueItem | null
  duplicate: boolean
}

/**
 * Save one thing to read later. A row with the same key comes back instead of a second row; when the
 * draft carries a reason and the stored row has none, the reason is filled in, because saving the same
 * link again under "this week" is a real intention and not a mistake.
 */
export function addReadingQueueItem(draft: QueueDraft, opts: Opts): AddQueueResult {
  const db = opts.db ?? getDb()
  const urlKey = urlKeyOf(draft.url)
  if (urlKey !== null) {
    const existing = db
      .select()
      .from(readingQueue)
      .where(and(installScopeMatches(readingQueue.workspaceId, opts.workspaceId), eq(readingQueue.urlKey, urlKey)))
      .all()[0] as QueueRow | undefined
    if (existing) {
      const reason = normalizeReason(draft.reason)
      if (existing.reason === null && reason !== null) {
        const updated = db
          .update(readingQueue)
          .set({ reason })
          .where(
            and(eq(readingQueue.id, existing.id), installScopeMatches(readingQueue.workspaceId, opts.workspaceId)),
          )
          .returning()
          .all()[0] as QueueRow
        return { item: toItem(updated), duplicate: true }
      }
      return { item: toItem(existing), duplicate: true }
    }
  } else if (draft.sourceId != null) {
    const existing = db
      .select()
      .from(readingQueue)
      .where(
        and(
          installScopeMatches(readingQueue.workspaceId, opts.workspaceId),
          eq(readingQueue.sourceId, draft.sourceId),
        ),
      )
      .all()[0] as QueueRow | undefined
    if (existing) return { item: toItem(existing), duplicate: true }
  }

  const title = draft.title.trim() === '' ? (draft.url ?? '') : draft.title.trim()
  const row = db
    .insert(readingQueue)
    .values({
      workspaceId: opts.workspaceId,
      title,
      url: draft.url ?? null,
      urlKey,
      sourceId: draft.sourceId ?? null,
      reason: normalizeReason(draft.reason),
      folder: draft.folder ?? null,
      addedAt: draft.addedAt ?? (opts.now ?? new Date()).toISOString(),
    })
    .returning()
    .all()[0] as QueueRow
  return { item: toItem(row), duplicate: false }
}

export interface QueuePatch {
  reason?: QueueReason
  title?: string
  folder?: string | null
  /** `true` marks the item read now; `false` puts it back in the queue. */
  read?: boolean
}

/** Change an item's reason, title, folder or read state. Returns null for an unknown id. */
export function updateReadingQueueItem(
  id: number,
  patch: QueuePatch,
  opts: Opts,
): ReadingQueueItem | null {
  const db = opts.db ?? getDb()
  const set: Partial<typeof readingQueue.$inferInsert> = {}
  if (patch.reason !== undefined) set.reason = normalizeReason(patch.reason)
  if (patch.title !== undefined) set.title = patch.title.trim()
  if (patch.folder !== undefined) set.folder = patch.folder
  if (patch.read !== undefined) {
    set.readAt = patch.read ? (opts.now ?? new Date()).toISOString() : null
  }
  if (Object.keys(set).length === 0) return getReadingQueueItem(id, opts)
  const row = db
    .update(readingQueue)
    .set(set)
    .where(and(eq(readingQueue.id, id), installScopeMatches(readingQueue.workspaceId, opts.workspaceId)))
    .returning()
    .all()[0] as QueueRow | undefined
  return row ? toItem(row) : null
}

/** Remove an item. Deleting is not the same as reading it, and the screen asks which one it means. */
export function deleteReadingQueueItem(id: number, opts: Opts): boolean {
  const db = opts.db ?? getDb()
  const rows = db
    .delete(readingQueue)
    .where(and(eq(readingQueue.id, id), installScopeMatches(readingQueue.workspaceId, opts.workspaceId)))
    .returning({ id: readingQueue.id })
    .all()
  return rows.length > 0
}

/** The queue's duplicate keys, for a bookmarks import to skip what is already saved (RWF-011 rule 2). */
export function readingQueueKeys(opts: Opts): string[] {
  const rows = listReadingQueue({ ...opts, includeRead: true })
  return rows.map((item) => queueKey(item))
}

export interface BulkAddResult {
  added: number
  duplicates: number
  ids: number[]
}

/**
 * Save a batch (an import). The count it returns is what the import summary reports; a draft that
 * matches a stored row counts as a duplicate, never as a failure.
 */
export function addReadingQueueItems(drafts: readonly QueueDraft[], opts: Opts): BulkAddResult {
  const db = opts.db ?? getDb()
  const result: BulkAddResult = { added: 0, duplicates: 0, ids: [] }
  for (const draft of drafts) {
    const saved = addReadingQueueItem(draft, { ...opts, db })
    if (saved.duplicate) result.duplicates += 1
    else if (saved.item) {
      result.added += 1
      result.ids.push(saved.item.id)
    }
  }
  return result
}
