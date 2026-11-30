/**
 * Resolve and reopen for inline threads (spec PGS-313).
 *
 * A thread is resolved to clear the page and reopened to bring it back. Anyone
 * with comment rights may do either; the resolver and the time are recorded.
 * A resolved thread hides its marker and moves to the Resolved list, and a new
 * reply reopens it on its own. The panel filters by open, resolved, mine and
 * mentions, and remembers the choice per page for the session. Bulk resolve is
 * limited to threads the person authored and asks for confirmation with the
 * count first. Resolved threads live as long as the page. Both moves are logged
 * for the page activity feed.
 */
import type { CommentRecord, Thread } from './anchor'

export const THREAD_FILTERS = ['open', 'resolved', 'mine', 'mentions'] as const
export type ThreadFilter = (typeof THREAD_FILTERS)[number]

/** The filter the panel opens with when the page has no remembered choice. */
export const DEFAULT_THREAD_FILTER: ThreadFilter = 'open'

export type ActivityKind = 'comment.resolved' | 'comment.reopened'

export interface ActivityEntry {
  kind: ActivityKind
  threadId: string
  actorId: string
  at: number
}

export type ThreadDecision =
  { ok: true; thread: Thread; activity: ActivityEntry } | { ok: false; key: string }

/** Resolve an open thread; the resolver and time are kept on it. */
export function resolveThread(input: {
  thread: Thread
  actorId: string
  canComment: boolean
  at: number
}): ThreadDecision {
  if (!input.canComment) return { ok: false, key: 'comments.resolve.forbidden' }
  if (input.thread.resolvedAt !== null) return { ok: false, key: 'comments.resolve.already' }
  const thread: Thread = {
    ...input.thread,
    resolvedAt: input.at,
    resolvedBy: input.actorId,
  }
  return {
    ok: true,
    thread,
    activity: {
      kind: 'comment.resolved',
      threadId: thread.id,
      actorId: input.actorId,
      at: input.at,
    },
  }
}

/** Reopen a resolved thread, which clears the resolver and puts the marker back. */
export function reopenThread(input: {
  thread: Thread
  actorId: string
  canComment: boolean
  at: number
}): ThreadDecision {
  if (!input.canComment) return { ok: false, key: 'comments.reopen.forbidden' }
  if (input.thread.resolvedAt === null) return { ok: false, key: 'comments.reopen.not-resolved' }
  const thread: Thread = { ...input.thread, resolvedAt: null, resolvedBy: null }
  return {
    ok: true,
    thread,
    activity: {
      kind: 'comment.reopened',
      threadId: thread.id,
      actorId: input.actorId,
      at: input.at,
    },
  }
}

/** A resolved thread hides its marker in the text. */
export function markerVisible(thread: Thread): boolean {
  return thread.resolvedAt === null
}

/**
 * A new reply reopens a resolved thread without asking anyone. The reply is
 * appended either way; the activity entry exists only when it reopened.
 */
export function replyToThread(input: { thread: Thread; comment: CommentRecord; at: number }): {
  thread: Thread
  activity: ActivityEntry | null
} {
  const reopened = input.thread.resolvedAt !== null
  const thread: Thread = {
    ...input.thread,
    resolvedAt: null,
    resolvedBy: null,
    comments: [...input.thread.comments, input.comment],
  }
  const activity: ActivityEntry | null = reopened
    ? {
        kind: 'comment.reopened',
        threadId: thread.id,
        actorId: input.comment.authorId,
        at: input.at,
      }
    : null
  return { thread, activity }
}

/** True when the person wrote any comment in the thread. */
export function authoredBy(thread: Thread, personId: string): boolean {
  return thread.comments.some((comment) => comment.authorId === personId)
}

/** The panel filter. `mentions` reads the thread ids where the person is mentioned. */
export function filterThreads(input: {
  threads: readonly Thread[]
  filter: ThreadFilter
  viewerId: string
  mentionedThreadIds: readonly string[]
}): Thread[] {
  switch (input.filter) {
    case 'open':
      return input.threads.filter((thread) => thread.resolvedAt === null)
    case 'resolved':
      return input.threads.filter((thread) => thread.resolvedAt !== null)
    case 'mine':
      return input.threads.filter((thread) => authoredBy(thread, input.viewerId))
    case 'mentions': {
      const ids = new Set(input.mentionedThreadIds)
      return input.threads.filter((thread) => ids.has(thread.id))
    }
  }
}

/** The filter choice is remembered per page for the session, not stored. */
export type FilterMemory = Map<string, ThreadFilter>

export function rememberFilter(
  memory: FilterMemory,
  pageId: string,
  filter: ThreadFilter,
): ThreadFilter {
  memory.set(pageId, filter)
  return filter
}

export function recallFilter(memory: FilterMemory, pageId: string): ThreadFilter {
  return memory.get(pageId) ?? DEFAULT_THREAD_FILTER
}

export interface BulkConfirm {
  count: number
  threadIds: string[]
  /** Message key for the confirmation, which states the count. */
  key: 'comments.bulk.confirm'
}

export type BulkResolveResult =
  | { needsConfirm: true; confirm: BulkConfirm }
  | { resolved: Thread[]; activity: ActivityEntry[]; refused: number }
  | { error: 'forbidden' }

/** Open threads the person authored, which are the only ones bulk resolve offers. */
export function bulkResolveCandidates(threads: readonly Thread[], viewerId: string): Thread[] {
  return threads.filter((thread) => thread.resolvedAt === null && authoredBy(thread, viewerId))
}

/**
 * Bulk resolve: only the person's own open threads, and only after the count is
 * confirmed. Threads authored by anyone else are refused, not silently skipped.
 */
export function bulkResolve(input: {
  threads: readonly Thread[]
  viewerId: string
  canComment: boolean
  at: number
  confirmed: boolean
}): BulkResolveResult {
  if (!input.canComment) return { error: 'forbidden' }
  const candidates = bulkResolveCandidates(input.threads, input.viewerId)
  const offered = new Set(candidates.map((thread) => thread.id))
  if (!input.confirmed) {
    return {
      needsConfirm: true,
      confirm: {
        count: candidates.length,
        threadIds: candidates.map((thread) => thread.id),
        key: 'comments.bulk.confirm',
      },
    }
  }
  const resolved: Thread[] = []
  const activity: ActivityEntry[] = []
  let refused = 0
  for (const thread of input.threads) {
    if (thread.resolvedAt !== null) continue
    if (!offered.has(thread.id)) {
      refused += 1
      continue
    }
    resolved.push({ ...thread, resolvedAt: input.at, resolvedBy: input.viewerId })
    activity.push({
      kind: 'comment.resolved',
      threadId: thread.id,
      actorId: input.viewerId,
      at: input.at,
    })
  }
  return { resolved, activity, refused }
}
