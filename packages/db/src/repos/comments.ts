/**
 * Comment threads, comments and mentions (spec 04 PGS-310 to PGS-315).
 *
 * A thread with a null block id is the page footer discussion. The pure rules live in
 * `@learning-hub/core/comments`; this file stores what they decide: anchors, resolve state,
 * orphan state, the comment bodies and who was mentioned.
 */
import { and, asc, desc, eq, inArray, isNotNull, isNull } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../index'
import { commentComments, commentMentions, commentThreads, workspacePages } from '../schema'

export interface CommentThreadRecord {
  id: string
  workspaceId: string
  pageId: string
  blockId: string | null
  startOffset: number | null
  endOffset: number | null
  quote: string | null
  createdBy: string
  createdAt: number
  resolvedAt: number | null
  resolvedBy: string | null
  orphanedAt: number | null
}

export interface CommentRecordRow {
  id: string
  threadId: string
  replyToId: string | null
  body: string
  authorId: string
  createdAt: number
  editedAt: number | null
  deletedAt: number | null
}

const toThread = (row: typeof commentThreads.$inferSelect): CommentThreadRecord => ({
  id: row.id,
  workspaceId: row.workspaceId,
  pageId: row.pageId,
  blockId: row.blockId,
  startOffset: row.startOffset,
  endOffset: row.endOffset,
  quote: row.quote,
  createdBy: row.createdBy,
  createdAt: row.createdAt,
  resolvedAt: row.resolvedAt,
  resolvedBy: row.resolvedBy,
  orphanedAt: row.orphanedAt,
})

const toComment = (row: typeof commentComments.$inferSelect): CommentRecordRow => ({
  id: row.id,
  threadId: row.threadId,
  replyToId: row.replyToId,
  body: row.body,
  authorId: row.authorId,
  createdAt: row.createdAt,
  editedAt: row.editedAt,
  deletedAt: row.deletedAt,
})

export interface CreateThreadInput {
  id: string
  workspaceId: string
  pageId: string
  blockId?: string | null
  startOffset?: number | null
  endOffset?: number | null
  quote?: string | null
  createdBy: string
}

export function createCommentThread(
  input: CreateThreadInput,
  opts: { db?: LearningHubDB; now?: number } = {},
): CommentThreadRecord {
  const db = opts.db ?? getDb()
  const createdAt = opts.now ?? Date.now()
  const [row] = db
    .insert(commentThreads)
    .values({
      id: input.id,
      workspaceId: input.workspaceId,
      pageId: input.pageId,
      blockId: input.blockId ?? null,
      startOffset: input.startOffset ?? null,
      endOffset: input.endOffset ?? null,
      quote: input.quote ?? null,
      createdBy: input.createdBy,
      createdAt,
    })
    .returning()
    .all()
  if (!row) throw new Error('comment thread insert returned no row')
  return toThread(row)
}

export interface ListThreadsInput {
  pageId: string
  /** `footer` reads the page discussion, `inline` the anchored threads. */
  scope: 'footer' | 'inline'
  filter?: 'open' | 'resolved' | 'mine' | 'mentions'
  viewerId?: string
  mentionedThreadIds?: readonly string[]
}

/** Threads in paint order, oldest first, filtered the way the panel asks. */
export function listCommentThreads(
  input: ListThreadsInput,
  opts: { db?: LearningHubDB } = {},
): CommentThreadRecord[] {
  const db = opts.db ?? getDb()
  const scope =
    input.scope === 'footer' ? isNull(commentThreads.blockId) : isNotNull(commentThreads.blockId)
  const where = [eq(commentThreads.pageId, input.pageId), isNull(commentThreads.deletedAt), scope]
  if (input.filter === 'open') where.push(isNull(commentThreads.resolvedAt))
  const rows = db
    .select()
    .from(commentThreads)
    .where(and(...where))
    .orderBy(asc(commentThreads.createdAt))
    .all()
  let threads = rows.map(toThread)
  if (input.filter === 'resolved') threads = threads.filter((thread) => thread.resolvedAt !== null)
  if (input.filter === 'mine' && input.viewerId) {
    const mine = new Set(
      db
        .select({ threadId: commentComments.threadId })
        .from(commentComments)
        .where(eq(commentComments.authorId, input.viewerId))
        .all()
        .map((row) => row.threadId),
    )
    threads = threads.filter((thread) => mine.has(thread.id))
  }
  if (input.filter === 'mentions' && input.mentionedThreadIds) {
    const ids = new Set(input.mentionedThreadIds)
    threads = threads.filter((thread) => ids.has(thread.id))
  }
  return threads
}

/** The page discussion thread, created on first use. */
export function ensureFooterThread(
  input: { id: string; workspaceId: string; pageId: string; createdBy: string },
  opts: { db?: LearningHubDB; now?: number } = {},
): CommentThreadRecord {
  const existing = listCommentThreads({ pageId: input.pageId, scope: 'footer' }, opts)[0]
  if (existing) return existing
  return createCommentThread({ ...input, blockId: null }, opts)
}

export function resolveCommentThread(
  input: {
    id: string
    /** The workspace the caller acts in. The thread must belong to it, or nothing is written. */
    workspaceId: string
    actorId: string
  },
  opts: { db?: LearningHubDB; now?: number } = {},
): CommentThreadRecord | null {
  const db = opts.db ?? getDb()
  const [row] = db
    .update(commentThreads)
    .set({ resolvedAt: opts.now ?? Date.now(), resolvedBy: input.actorId })
    // The workspace is part of the predicate, not a check the caller is trusted to make: knowing a
    // thread id must not be enough to resolve a thread of another workspace.
    .where(
      and(
        eq(commentThreads.id, input.id),
        eq(commentThreads.workspaceId, input.workspaceId),
        isNull(commentThreads.resolvedAt),
      ),
    )
    .returning()
    .all()
  return row ? toThread(row) : null
}

export function reopenCommentThread(
  input: {
    id: string
    /** The workspace the caller acts in. The thread must belong to it, or nothing is written. */
    workspaceId: string
  },
  opts: { db?: LearningHubDB } = {},
): CommentThreadRecord | null {
  const db = opts.db ?? getDb()
  const [row] = db
    .update(commentThreads)
    .set({ resolvedAt: null, resolvedBy: null })
    .where(and(eq(commentThreads.id, input.id), eq(commentThreads.workspaceId, input.workspaceId)))
    .returning()
    .all()
  return row ? toThread(row) : null
}

export function markCommentThreadOrphan(
  input: {
    id: string
    /** The workspace the caller acts in. The thread must belong to it, or nothing is marked. */
    workspaceId: string
  },
  opts: { db?: LearningHubDB; now?: number } = {},
): boolean {
  const db = opts.db ?? getDb()
  const result = db
    .update(commentThreads)
    .set({ orphanedAt: opts.now ?? Date.now() })
    // Exported with no production caller today: the orphaning a restore does goes through
    // orphanCommentThreadsForMissingBlocks below, whose ids come from the page's own threads. The
    // workspace is required anyway, so the first route that wires this one in cannot wire in the
    // cross-workspace write that the id-only version would have given it.
    .where(
      and(
        eq(commentThreads.id, input.id),
        eq(commentThreads.workspaceId, input.workspaceId),
        isNull(commentThreads.orphanedAt),
      ),
    )
    .run()
  return result.changes > 0
}

/**
 * Mark every thread whose anchored block the page no longer has. A restore replaces the whole body,
 * so the block a comment was anchored to can disappear; the thread is kept and marked instead of
 * pointing at a block id that is gone. The footer discussion (no block id), deleted threads and
 * threads already marked are left alone. Returns the ids newly marked.
 */
export function orphanCommentThreadsForMissingBlocks(
  input: { pageId: string; liveBlockIds: readonly string[] },
  opts: { db?: LearningHubDB; now?: number } = {},
): string[] {
  const db = opts.db ?? getDb()
  const live = new Set(input.liveBlockIds)
  const stale = db
    .select({ id: commentThreads.id, blockId: commentThreads.blockId })
    .from(commentThreads)
    .where(
      and(
        eq(commentThreads.pageId, input.pageId),
        isNotNull(commentThreads.blockId),
        isNull(commentThreads.orphanedAt),
        isNull(commentThreads.deletedAt),
      ),
    )
    .all()
    .filter((row) => row.blockId !== null && !live.has(row.blockId))
    .map((row) => row.id)
  if (stale.length === 0) return []
  db.update(commentThreads)
    .set({ orphanedAt: opts.now ?? Date.now() })
    .where(inArray(commentThreads.id, stale))
    .run()
  return stale
}

export function reanchorCommentThread(
  input: {
    id: string
    /** The workspace the caller acts in. The thread must belong to it, or nothing is written. */
    workspaceId: string
    blockId: string
    startOffset: number
    endOffset: number
  },
  opts: { db?: LearningHubDB } = {},
): CommentThreadRecord | null {
  const db = opts.db ?? getDb()
  const [row] = db
    .update(commentThreads)
    .set({
      blockId: input.blockId,
      startOffset: input.startOffset,
      endOffset: input.endOffset,
      orphanedAt: null,
    })
    // The workspace is part of the predicate, not a check the caller is trusted to make: a member of
    // one workspace must not move a thread of another by knowing its id.
    .where(and(eq(commentThreads.id, input.id), eq(commentThreads.workspaceId, input.workspaceId)))
    .returning()
    .all()
  return row ? toThread(row) : null
}

export interface OrphanedThreadRecord extends CommentThreadRecord {
  /** The page title, so the review list can name where the thread lives. */
  pageTitle: string
}

/**
 * One thread of one workspace, or null. Used by the reanchor panel to read the quote it searches for.
 *
 * The workspace is required rather than left to the caller: a thread of another workspace answers
 * null here, so a route that forgets to check cannot hand one out.
 */
export function getCommentThread(
  input: { id: string; workspaceId: string },
  opts: { db?: LearningHubDB } = {},
): CommentThreadRecord | null {
  const db = opts.db ?? getDb()
  const row = db
    .select()
    .from(commentThreads)
    .where(and(eq(commentThreads.id, input.id), eq(commentThreads.workspaceId, input.workspaceId)))
    .get()
  return row ? toThread(row) : null
}

/**
 * One thread by id with no workspace predicate, or null.
 *
 * This is the narrow exception, and it exists for exactly one situation: a route that receives a
 * thread id and must read the thread's workspace *in order to check the caller's seat on it*. It
 * cannot name a workspace before it reads, so the scoped read above cannot serve it. Every caller
 * must check `requireWorkspaceMember` on the returned workspace before acting, and no other caller
 * may use this: the whole point of the scoped read is that this one stays short.
 *
 * Callers today: POST /api/threads/[id]/resolve, POST /api/threads/[id]/reopen, and
 * POST /api/comments/orphans (whose thread id arrives in the body). A new caller here needs a
 * reason as good as theirs.
 */
export function findCommentThreadAnywhere(
  id: string,
  opts: { db?: LearningHubDB } = {},
): CommentThreadRecord | null {
  const db = opts.db ?? getDb()
  const row = db.select().from(commentThreads).where(eq(commentThreads.id, id)).get()
  return row ? toThread(row) : null
}

/**
 * Threads that lost their anchor (spec PGS-311), newest first, across one workspace.
 *
 * An orphan is never deleted on its own: it waits with its quote until a reader reanchors it or
 * removes it, so this list is what the review surface reads. Threads already deleted and threads
 * that never had an anchor (the page discussion) are not in it.
 */
export function listOrphanedThreads(
  input: { workspaceId: string; limit?: number },
  opts: { db?: LearningHubDB } = {},
): OrphanedThreadRecord[] {
  const db = opts.db ?? getDb()
  const rows = db
    .select({ thread: commentThreads, pageTitle: workspacePages.title })
    .from(commentThreads)
    .innerJoin(workspacePages, eq(workspacePages.id, commentThreads.pageId))
    .where(
      and(
        eq(commentThreads.workspaceId, input.workspaceId),
        isNotNull(commentThreads.orphanedAt),
        isNull(commentThreads.deletedAt),
      ),
    )
    .orderBy(desc(commentThreads.orphanedAt))
    .limit(input.limit ?? 50)
    .all()
  return rows.map((row) => ({ ...toThread(row.thread), pageTitle: row.pageTitle }))
}

export interface AddCommentInput {
  id: string
  threadId: string
  body: string
  authorId: string
  replyToId?: string | null
  mentionedUserIds?: readonly string[]
}

/**
 * Add a comment. A reply to a resolved thread reopens it, which is the one place a reply
 * changes thread state. Mentions are stored with the comment.
 */
export function addThreadComment(
  input: AddCommentInput,
  opts: { db?: LearningHubDB; now?: number } = {},
): { comment: CommentRecordRow; thread: CommentThreadRecord | null } {
  const db = opts.db ?? getDb()
  const now = opts.now ?? Date.now()
  const [row] = db
    .insert(commentComments)
    .values({
      id: input.id,
      threadId: input.threadId,
      replyToId: input.replyToId ?? null,
      body: input.body,
      authorId: input.authorId,
      createdAt: now,
    })
    .returning()
    .all()
  if (!row) throw new Error('comment insert returned no row')
  if (input.mentionedUserIds && input.mentionedUserIds.length > 0) {
    db.insert(commentMentions)
      .values(
        [...new Set(input.mentionedUserIds)].map((userId) => ({
          commentId: input.id,
          userId,
          createdAt: now,
        })),
      )
      .run()
  }
  const current = db
    .select()
    .from(commentThreads)
    .where(eq(commentThreads.id, input.threadId))
    .all()[0]
  const thread =
    current && current.resolvedAt !== null
      ? reopenCommentThread({ id: input.threadId, workspaceId: current.workspaceId }, opts)
      : current
        ? toThread(current)
        : null
  return { comment: toComment(row), thread }
}

export function listThreadComments(
  threadId: string,
  opts: { db?: LearningHubDB } = {},
): CommentRecordRow[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(commentComments)
    .where(eq(commentComments.threadId, threadId))
    .orderBy(asc(commentComments.createdAt))
    .all()
    .map(toComment)
}

export function editThreadComment(
  input: { id: string; actorId: string; body: string },
  opts: { db?: LearningHubDB; now?: number } = {},
): boolean {
  const db = opts.db ?? getDb()
  const result = db
    .update(commentComments)
    .set({ body: input.body, editedAt: opts.now ?? Date.now() })
    .where(
      and(
        eq(commentComments.id, input.id),
        eq(commentComments.authorId, input.actorId),
        isNull(commentComments.deletedAt),
      ),
    )
    .run()
  return result.changes > 0
}

/** A delete leaves a stub so the thread keeps its shape, and drops the pending mentions. */
export function deleteThreadComment(
  id: string,
  opts: { db?: LearningHubDB; now?: number } = {},
): { deleted: boolean; pendingMentions: number } {
  const db = opts.db ?? getDb()
  const pending = db
    .select({ userId: commentMentions.userId })
    .from(commentMentions)
    .where(and(eq(commentMentions.commentId, id), isNull(commentMentions.notifiedAt)))
    .all()
  const result = db
    .update(commentComments)
    .set({ body: '', deletedAt: opts.now ?? Date.now() })
    .where(and(eq(commentComments.id, id), isNull(commentComments.deletedAt)))
    .run()
  if (result.changes > 0) {
    db.delete(commentMentions).where(eq(commentMentions.commentId, id)).run()
  }
  return { deleted: result.changes > 0, pendingMentions: pending.length }
}

/** Mentions waiting to go out, oldest first, for the notification job. */
export function listPendingMentions(
  opts: { db?: LearningHubDB } = {},
): Array<{ commentId: string; userId: string }> {
  const db = opts.db ?? getDb()
  return db
    .select({ commentId: commentMentions.commentId, userId: commentMentions.userId })
    .from(commentMentions)
    .where(isNull(commentMentions.notifiedAt))
    .orderBy(asc(commentMentions.createdAt))
    .all()
}

export function markMentionsNotified(
  commentId: string,
  opts: { db?: LearningHubDB; now?: number } = {},
): number {
  const db = opts.db ?? getDb()
  const result = db
    .update(commentMentions)
    .set({ notifiedAt: opts.now ?? Date.now() })
    .where(and(eq(commentMentions.commentId, commentId), isNull(commentMentions.notifiedAt)))
    .run()
  return result.changes
}

/** Thread ids where a person is mentioned, for the panel's mentions filter. */
export function listMentionedThreadIds(
  userId: string,
  pageId: string,
  opts: { db?: LearningHubDB } = {},
): string[] {
  const db = opts.db ?? getDb()
  return [
    ...new Set(
      db
        .select({ threadId: commentComments.threadId })
        .from(commentMentions)
        .innerJoin(commentComments, eq(commentComments.id, commentMentions.commentId))
        .innerJoin(commentThreads, eq(commentThreads.id, commentComments.threadId))
        .where(and(eq(commentMentions.userId, userId), eq(commentThreads.pageId, pageId)))
        .all()
        .map((row) => row.threadId),
    ),
  ]
}

/** The footer discussion: every comment of the page discussion thread, oldest first. */
export function listPageDiscussion(
  pageId: string,
  opts: { db?: LearningHubDB } = {},
): CommentRecordRow[] {
  const thread = listCommentThreads({ pageId, scope: 'footer' }, opts)[0]
  if (!thread) return []
  return listThreadComments(thread.id, opts)
}

export function deleteThreadsForPage(
  pageId: string,
  opts: { db?: LearningHubDB; now?: number } = {},
): number {
  const db = opts.db ?? getDb()
  const ids = listCommentThreads({ pageId, scope: 'inline' }, opts).map((thread) => thread.id)
  const footer = listCommentThreads({ pageId, scope: 'footer' }, opts).map((thread) => thread.id)
  const all = [...ids, ...footer]
  if (all.length === 0) return 0
  const result = db
    .update(commentThreads)
    .set({ deletedAt: opts.now ?? Date.now() })
    .where(inArray(commentThreads.id, all))
    .run()
  return result.changes
}

/** Comment count for the header badge, which caps the display at 99+. */
export function countPageComments(pageId: string, opts: { db?: LearningHubDB } = {}): number {
  const db = opts.db ?? getDb()
  const rows = db
    .select({ id: commentComments.id })
    .from(commentComments)
    .innerJoin(commentThreads, eq(commentThreads.id, commentComments.threadId))
    .where(
      and(
        eq(commentThreads.pageId, pageId),
        isNull(commentThreads.deletedAt),
        isNull(commentComments.deletedAt),
      ),
    )
    .orderBy(desc(commentComments.createdAt))
    .all()
  return rows.length
}
