/**
 * The thread filter bar, as the panel reads it (spec PGS-313).
 *
 * Core owns the filter list, the default, the per-page memory and the rule that
 * decides which threads a filter shows (`filterThreads`). This module only maps
 * the panel's rows to core's `Thread` and keeps the session memory the spec asks
 * for: the choice is remembered per page for the session, never stored.
 */
import {
  DEFAULT_THREAD_FILTER,
  THREAD_FILTERS,
  filterThreads,
  recallFilter,
  rememberFilter,
  type FilterMemory,
  type ThreadFilter,
} from '@learning-hub/core/comments/thread-state'
import type { Thread } from '@learning-hub/core/comments/anchor'

export { DEFAULT_THREAD_FILTER, THREAD_FILTERS }
export type { ThreadFilter }

export interface ThreadCommentRow {
  id: string
  body: string
  authorId: string
  createdAt: number
  editedAt: number | null
  deletedAt: number | null
}

export interface ThreadRow {
  id: string
  pageId: string
  blockId: string
  startOffset: number
  endOffset: number
  quote: string
  resolvedAt: number | null
  createdBy: string
  comments: ThreadCommentRow[]
}

/** The panel's row as core's thread: the anchor from the stored offsets and quote. */
export function toThread(row: ThreadRow): Thread {
  return {
    id: row.id,
    pageId: row.pageId,
    anchor: {
      blockId: row.blockId,
      startOffset: row.startOffset,
      endOffset: row.endOffset,
      quote: row.quote,
    },
    createdAt: row.comments[0]?.createdAt ?? 0,
    resolvedAt: row.resolvedAt,
    resolvedBy: null,
    orphanedAt: null,
    comments: row.comments.map((comment) => ({
      id: comment.id,
      threadId: row.id,
      body: comment.body,
      authorId: comment.authorId,
      createdAt: comment.createdAt,
      editedAt: comment.editedAt,
      deletedAt: comment.deletedAt,
    })),
  }
}

/** The rows a filter shows, decided by core. */
export function filterRows<T extends ThreadRow>(
  rows: readonly T[],
  filter: ThreadFilter,
  viewerId: string,
  mentionedThreadIds: readonly string[] = [],
): T[] {
  const shown = new Set(
    filterThreads({
      threads: rows.map(toThread),
      filter,
      viewerId,
      mentionedThreadIds,
    }).map((thread) => thread.id),
  )
  return rows.filter((row) => shown.has(row.id))
}

/** How many threads each filter would show, so the bar states the count before it is chosen. */
export function filterCounts(
  rows: readonly ThreadRow[],
  viewerId: string,
  mentionedThreadIds: readonly string[] = [],
): Record<ThreadFilter, number> {
  const threads = rows.map(toThread)
  const counts = {} as Record<ThreadFilter, number>
  for (const filter of THREAD_FILTERS) {
    counts[filter] = filterThreads({ threads, filter, viewerId, mentionedThreadIds }).length
  }
  return counts
}

/** The session memory of the chosen filter, one entry per page. */
const memory: FilterMemory = new Map<string, ThreadFilter>()

export function rememberedFilter(pageId: string): ThreadFilter {
  return recallFilter(memory, pageId)
}

export function rememberPageFilter(pageId: string, filter: ThreadFilter): ThreadFilter {
  return rememberFilter(memory, pageId, filter)
}
