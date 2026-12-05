/**
 * The collaboration event feed for the digest (spec 09 COL-039): the mentions,
 * replies and resolutions that happened in a period, written as one line each so
 * the digest can group them without touching page content beyond a short preview.
 *
 * Events carry a stable key (`section:rowId`) so a digest that carried one can
 * mark it delivered and never repeat it.
 */
import { and, eq, gt, isNotNull, lte, ne } from 'drizzle-orm'
import type { DigestEvent } from '@learning-hub/core/notification-center/digest'
import { getDb, type LearningHubDB } from '../client'
import { commentComments, commentMentions, commentThreads, workspacePages } from '../schema'

export interface FeedInput {
  userId: string
  /** Pages the recipient can still open; anything else is left out. */
  visiblePageIds: readonly string[]
  since: number
  until: number
}

/**
 * Read the period's events for one person: mentions of them, replies to threads
 * they wrote in, and resolutions of threads they opened.
 */
export function listDigestEvents(
  input: FeedInput,
  opts: { db?: LearningHubDB } = {},
): DigestEvent[] {
  const db = opts.db ?? getDb()
  const visible = new Set(input.visiblePageIds)
  if (visible.size === 0) return []
  const titles = new Map(
    db
      .select({ id: workspacePages.id, title: workspacePages.title })
      .from(workspacePages)
      .all()
      .map((row) => [row.id, row.title]),
  )
  const events: DigestEvent[] = []

  // Mentions of this person, on a page they can still open.
  const mentions = db
    .select({
      commentId: commentComments.id,
      body: commentComments.body,
      createdAt: commentComments.createdAt,
      pageId: commentThreads.pageId,
    })
    .from(commentMentions)
    .innerJoin(commentComments, eq(commentComments.id, commentMentions.commentId))
    .innerJoin(commentThreads, eq(commentThreads.id, commentComments.threadId))
    .where(
      and(
        eq(commentMentions.userId, input.userId),
        gt(commentComments.createdAt, input.since),
        lte(commentComments.createdAt, input.until),
      ),
    )
    .all()
  for (const row of mentions) {
    if (!visible.has(row.pageId)) continue
    events.push({
      id: `mentions:${row.commentId}`,
      section: 'mentions',
      pageId: row.pageId,
      summary: `Mentioned you on ${titles.get(row.pageId) ?? 'a page'}`,
      preview: row.body,
      at: row.createdAt,
    })
  }

  // Replies in threads this person wrote in, excluding their own comments.
  const replies = db
    .select({
      commentId: commentComments.id,
      body: commentComments.body,
      authorId: commentComments.authorId,
      createdAt: commentComments.createdAt,
      pageId: commentThreads.pageId,
      threadAuthor: commentThreads.createdBy,
    })
    .from(commentComments)
    .innerJoin(commentThreads, eq(commentThreads.id, commentComments.threadId))
    .where(
      and(
        eq(commentThreads.createdBy, input.userId),
        ne(commentComments.authorId, input.userId),
        gt(commentComments.createdAt, input.since),
        lte(commentComments.createdAt, input.until),
      ),
    )
    .all()
  for (const row of replies) {
    if (!visible.has(row.pageId)) continue
    events.push({
      id: `replies:${row.commentId}`,
      section: 'replies',
      pageId: row.pageId,
      summary: `New reply on ${titles.get(row.pageId) ?? 'a page'}`,
      preview: row.body,
      at: row.createdAt,
    })
  }

  // Threads this person opened that were resolved in the period: one settled line each.
  const resolved = db
    .select({
      threadId: commentThreads.id,
      resolvedAt: commentThreads.resolvedAt,
      pageId: commentThreads.pageId,
    })
    .from(commentThreads)
    .where(
      and(
        eq(commentThreads.createdBy, input.userId),
        isNotNull(commentThreads.resolvedAt),
        gt(commentThreads.resolvedAt, input.since),
        lte(commentThreads.resolvedAt, input.until),
      ),
    )
    .all()
  for (const row of resolved) {
    if (!visible.has(row.pageId)) continue
    events.push({
      id: `resolutions:${row.threadId}`,
      section: 'resolutions',
      pageId: row.pageId,
      summary: `Your comment on ${titles.get(row.pageId) ?? 'a page'} was resolved`,
      preview: null,
      settled: true,
      at: row.resolvedAt ?? input.until,
    })
  }

  return events.sort((a, b) => a.at - b.at)
}
