/**
 * What the co-editing review surface reads: the conflicts a merge kept (COL-011) and the local undo
 * groups (COL-010), filed per page next to the collaboration status. `useCollabSession` is the only
 * writer, because it owns the page's only session; `CollabReviewPanel` is a reader.
 *
 * Keyed by workspace and page, like the status store, so the editor and the panel can sit at
 * different depths of the page without a provider between them.
 */
import { useSyncExternalStore } from 'react'
import type { ConflictEntry, UndoEntry } from '@learning-hub/core/collaborative'
import { pageStatusKey } from './collab-status-store'

export interface CollabReviewFacts {
  conflicts: readonly ConflictEntry[]
  undo: readonly UndoEntry[]
}

/** How many of each a page keeps. The newest are the ones a person can still act on. */
export const REVIEW_LIMIT = 20

const EMPTY: CollabReviewFacts = { conflicts: [], undo: [] }

const facts = new Map<string, CollabReviewFacts>()
const listeners = new Map<string, Set<() => void>>()

/** Newest first, capped. The grouping itself lives with the view (`groupUndoEntries`). */
export function keepNewest<T extends { at: number }>(
  entries: readonly T[],
  limit = REVIEW_LIMIT,
): T[] {
  return [...entries].sort((a, b) => b.at - a.at).slice(0, limit)
}

/** Publish one page's review facts. A partial publish leaves the other list alone. */
export function publishCollabReview(key: string, next: Partial<CollabReviewFacts>): void {
  const previous = facts.get(key) ?? EMPTY
  const merged: CollabReviewFacts = {
    conflicts: keepNewest(next.conflicts ?? previous.conflicts),
    undo: keepNewest(next.undo ?? previous.undo),
  }
  facts.set(key, merged)
  const set = listeners.get(key)
  if (set) for (const listener of set) listener()
}

/** The facts filed under `key`, or the inert pair when nothing has published. */
export function readCollabReview(key: string): CollabReviewFacts {
  return facts.get(key) ?? EMPTY
}

/** Forget one page's facts: the session that wrote them is gone. */
export function clearCollabReview(key: string): void {
  facts.delete(key)
  const set = listeners.get(key)
  if (set) for (const listener of set) listener()
}

export function subscribeCollabReview(key: string, listener: () => void): () => void {
  let set = listeners.get(key)
  if (!set) {
    set = new Set()
    listeners.set(key, set)
  }
  set.add(listener)
  return () => {
    set?.delete(listener)
    if (set && set.size === 0) listeners.delete(key)
  }
}

/** What the page's own session published for review. Reading never opens a session. */
export function useCollabReview(workspaceId: string, pageId: string): CollabReviewFacts {
  const key = workspaceId && pageId ? pageStatusKey(workspaceId, pageId) : ''
  return useSyncExternalStore(
    (listener) => (key ? subscribeCollabReview(key, listener) : () => {}),
    () => (key ? readCollabReview(key) : EMPTY),
    () => EMPTY,
  )
}
