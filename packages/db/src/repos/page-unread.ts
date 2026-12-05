/**
 * Unread markers in shared pages (spec 09 COL-1150 to COL-1155): where each member last looked, and
 * the log of who touched which block. The rules that turn those two facts into markers live in
 * `@learning-hub/core/pages/unread`; this file only stores and reads them.
 */
import { and, desc, eq } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import { pageBlockEdits, pageSeenState } from '../schema'
import { readPageBlocks } from './blocks'
import { compareSiblings } from '@learning-hub/core/blocks'
import {
  unreadFor,
  type BlockEdit,
  type SeenState,
  type UnreadResult,
} from '@learning-hub/core/pages/unread'

/** A member's position on a page, or null when they have never opened it. */
export function getSeenState(
  input: { pageId: string; principalId: string },
  opts: { db?: LearningHubDB } = {},
): SeenState | null {
  const db = opts.db ?? getDb()
  const row = db
    .select()
    .from(pageSeenState)
    .where(
      and(eq(pageSeenState.pageId, input.pageId), eq(pageSeenState.principalId, input.principalId)),
    )
    .all()[0]
  if (!row) return null
  return { pageId: row.pageId, principalId: row.principalId, seenAt: row.seenAt }
}

/** Mark the page seen now, which clears every marker the member had. */
export function markPageSeen(
  input: { pageId: string; principalId: string },
  opts: { db?: LearningHubDB; now?: number } = {},
): SeenState {
  const db = opts.db ?? getDb()
  const now = opts.now ?? Date.now()
  db.insert(pageSeenState)
    .values({ pageId: input.pageId, principalId: input.principalId, seenAt: now, updatedAt: now })
    .onConflictDoUpdate({
      target: [pageSeenState.pageId, pageSeenState.principalId],
      set: { seenAt: now, updatedAt: now },
    })
    .run()
  return { pageId: input.pageId, principalId: input.principalId, seenAt: now }
}

/** Record that a member touched a block, so their own edits never mark it for them. */
export function recordBlockEdits(
  input: { pageId: string; blockIds: readonly string[]; principalId: string },
  opts: { db?: LearningHubDB; now?: number } = {},
): number {
  const db = opts.db ?? getDb()
  const now = opts.now ?? Date.now()
  let written = 0
  for (const blockId of new Set(input.blockIds)) {
    db.insert(pageBlockEdits)
      .values({
        id: `blockedit-${input.pageId}-${blockId}-${input.principalId}-${now}-${written}`,
        pageId: input.pageId,
        blockId,
        principalId: input.principalId,
        at: now,
      })
      .run()
    written += 1
  }
  return written
}

/** The edit log of a page, newest first, bounded so a long page stays cheap. */
export function listBlockEdits(
  pageId: string,
  opts: { db?: LearningHubDB; limit?: number } = {},
): BlockEdit[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(pageBlockEdits)
    .where(eq(pageBlockEdits.pageId, pageId))
    .orderBy(desc(pageBlockEdits.at))
    .limit(opts.limit ?? 5000)
    .all()
    .map((row) => ({ blockId: row.blockId, principalId: row.principalId, at: row.at }))
}

/** What one member has not seen on a page, computed from their position and the edit log. */
export function unreadForPage(
  input: { pageId: string; principalId: string },
  opts: { db?: LearningHubDB } = {},
): UnreadResult {
  const db = opts.db ?? getDb()
  const seen = getSeenState(input, { db })
  const blocks = readPageBlocks(input.pageId, db).sort(compareSiblings)
  return unreadFor({
    blocks,
    seenAt: seen?.seenAt ?? 0,
    viewerId: input.principalId,
    edits: listBlockEdits(input.pageId, { db }),
  })
}

/** Pages with unread blocks for one member, for a list's counts. */
export function unreadCountsForPages(
  input: { pageIds: readonly string[]; principalId: string },
  opts: { db?: LearningHubDB } = {},
): Record<string, number> {
  const counts: Record<string, number> = {}
  for (const pageId of input.pageIds) {
    counts[pageId] = unreadForPage({ pageId, principalId: input.principalId }, opts).count
  }
  return counts
}
