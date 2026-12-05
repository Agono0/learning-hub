/**
 * Comment inbox storage (spec 09 COL-029). The pure rules — membership,
 * ordering, previews, read state — live in `@learning-hub/core/comments`; this
 * file gathers what they decide over: the workspace's threads with their
 * comments, mentions, page titles, the reader's marks and their page watches.
 *
 * A thread on a page the workspace no longer shows (deleted page) never
 * reaches the list, which is how a lost page leaves the inbox at next load.
 */
import { and, asc, eq, inArray, isNull } from 'drizzle-orm'
import {
  inboxMembership,
  inboxPage,
  inboxPreview,
  inboxUnread,
  sortInbox,
  type InboxEntry,
  type InboxFilter,
  type InboxThreadFacts,
} from '@learning-hub/core/comments/index'
import { getDb, type LearningHubDB } from '../client'
import {
  commentComments,
  commentInboxState,
  commentMentions,
  commentPageWatches,
  commentThreads,
  workspacePages,
} from '../schema'

export interface InboxQuery {
  workspaceId: string
  viewerId: string
  filter?: InboxFilter
  offset?: number
  /** Capped at the core page size of 50. */
  limit?: number
}

export interface CommentInboxResult {
  entries: InboxEntry[]
  hasMore: boolean
  nextOffset: number
  /** Entries across every filter before this page's filter and offset. */
  total: number
  unread: number
}

/** The threads that concern one reader, one filter page at a time. */
export function listCommentInbox(
  input: InboxQuery,
  opts: { db?: LearningHubDB } = {},
): CommentInboxResult {
  const entries = listAllInboxEntries(input.workspaceId, input.viewerId, opts)
  // No filter means `all`: membership still decides, so a thread that does not
  // concern the reader never reaches the list.
  const filter = input.filter ?? 'all'
  const filtered = entries.filter((entry) => entry.memberships.includes(filter))
  const page = inboxPage(filtered, input.offset ?? 0, input.limit)
  return {
    entries: page.items,
    hasMore: page.hasMore,
    nextOffset: page.nextOffset,
    total: filtered.length,
    unread: entries.filter((entry) => entry.unread).length,
  }
}

/** Every entry for one reader, unfiltered and unpaged, for the tab counts. */
export function listAllInboxEntries(
  workspaceId: string,
  viewerId: string,
  opts: { db?: LearningHubDB } = {},
): InboxEntry[] {
  const db = opts.db ?? getDb()
  const threadRows = db
    .select({
      id: commentThreads.id,
      pageId: commentThreads.pageId,
      createdBy: commentThreads.createdBy,
      createdAt: commentThreads.createdAt,
      resolvedAt: commentThreads.resolvedAt,
      pageTitle: workspacePages.title,
    })
    .from(commentThreads)
    .innerJoin(
      workspacePages,
      and(eq(workspacePages.id, commentThreads.pageId), isNull(workspacePages.deletedAt)),
    )
    .where(and(eq(commentThreads.workspaceId, workspaceId), isNull(commentThreads.deletedAt)))
    .orderBy(asc(commentThreads.createdAt))
    .all()
  if (threadRows.length === 0) return []
  const threadIds = threadRows.map((row) => row.id)
  const commentRows = db
    .select()
    .from(commentComments)
    .where(and(inArray(commentComments.threadId, threadIds), isNull(commentComments.deletedAt)))
    .orderBy(asc(commentComments.createdAt))
    .all()
  const mentionRows = db
    .select({
      threadId: commentComments.threadId,
      userId: commentMentions.userId,
    })
    .from(commentMentions)
    .innerJoin(commentComments, eq(commentComments.id, commentMentions.commentId))
    .where(inArray(commentComments.threadId, threadIds))
    .all()
  const readRows = db
    .select()
    .from(commentInboxState)
    .where(
      and(eq(commentInboxState.userId, viewerId), inArray(commentInboxState.threadId, threadIds)),
    )
    .all()
  const readAtByThread = new Map(readRows.map((row) => [row.threadId, row.readAt]))
  const watched = listWatchedCommentPages(viewerId, workspaceId, opts)

  return sortInbox(
    threadRows.map((row) => {
      const comments = commentRows.filter((comment) => comment.threadId === row.id)
      const last = comments[comments.length - 1]
      const facts: InboxThreadFacts = {
        threadId: row.id,
        pageId: row.pageId,
        createdBy: row.createdBy,
        resolvedAt: row.resolvedAt,
        commenters: [...new Set(comments.map((comment) => comment.authorId))],
        mentionedUserIds: [
          ...new Set(
            mentionRows
              .filter((mention) => mention.threadId === row.id)
              .map((mention) => mention.userId),
          ),
        ],
        lastActivityAt: last ? last.createdAt : row.createdAt,
        lastCommentAuthorId: last ? last.authorId : null,
      }
      const readAt = readAtByThread.get(row.id) ?? null
      return {
        facts,
        pageTitle: row.pageTitle,
        preview: last ? inboxPreview(last.body) : '',
        commentCount: comments.length,
        readAt,
        memberships: inboxMembership(facts, viewerId, watched),
        unread: inboxUnread(facts, viewerId, readAt),
      }
    }),
  )
}

/** Mark threads read; a thread the reader opens stops counting at once. */
export function markCommentThreadsRead(
  viewerId: string,
  threadIds: readonly string[],
  opts: { db?: LearningHubDB; now?: number } = {},
): number {
  if (threadIds.length === 0) return 0
  const db = opts.db ?? getDb()
  const now = opts.now ?? Date.now()
  let marked = 0
  for (const threadId of new Set(threadIds)) {
    db.insert(commentInboxState)
      .values({ userId: viewerId, threadId, readAt: now })
      .onConflictDoUpdate({
        target: [commentInboxState.userId, commentInboxState.threadId],
        set: { readAt: now },
      })
      .run()
    marked += 1
  }
  return marked
}

/** Clearing the inbox marks everything read and deletes nothing. */
export function markCommentInboxRead(
  viewerId: string,
  workspaceId: string,
  opts: { db?: LearningHubDB; now?: number } = {},
): number {
  const entries = listAllInboxEntries(workspaceId, viewerId, opts)
  return markCommentThreadsRead(
    viewerId,
    entries.map((entry) => entry.facts.threadId),
    opts,
  )
}

/** Pages a reader watches; their new threads join the inbox without a mention. */
export function listWatchedCommentPages(
  viewerId: string,
  workspaceId: string,
  opts: { db?: LearningHubDB } = {},
): string[] {
  const db = opts.db ?? getDb()
  return db
    .select({ pageId: commentPageWatches.pageId })
    .from(commentPageWatches)
    .innerJoin(
      workspacePages,
      and(
        eq(workspacePages.id, commentPageWatches.pageId),
        eq(workspacePages.workspaceId, workspaceId),
        isNull(workspacePages.deletedAt),
      ),
    )
    .where(eq(commentPageWatches.userId, viewerId))
    .all()
    .map((row) => row.pageId)
}

/** Watch a page; watching twice keeps the first mark. */
export function watchCommentPage(
  viewerId: string,
  pageId: string,
  opts: { db?: LearningHubDB; now?: number } = {},
): void {
  const db = opts.db ?? getDb()
  db.insert(commentPageWatches)
    .values({ userId: viewerId, pageId, createdAt: opts.now ?? Date.now() })
    .onConflictDoNothing()
    .run()
}

/** Stop watching a page. */
export function unwatchCommentPage(
  viewerId: string,
  pageId: string,
  opts: { db?: LearningHubDB } = {},
): void {
  const db = opts.db ?? getDb()
  db.delete(commentPageWatches)
    .where(and(eq(commentPageWatches.userId, viewerId), eq(commentPageWatches.pageId, pageId)))
    .run()
}
