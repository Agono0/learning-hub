/**
 * The collaboration status one page's session publishes, and where the page's status surface reads
 * it from. `useCollabSession` is the only writer, because it owns the session the editor types into.
 * `PageCollabStatus` is a reader: the page never opens a second session over the op log, so a page
 * has one replica and one sequence number however many surfaces read its state.
 *
 * The store is keyed by workspace and page rather than kept in React context so the editor and the
 * status line can sit at different depths of the page without a provider between them.
 */
import { useSyncExternalStore } from 'react'
import type { DivergenceReport, Op, SyncReport } from '@learning-hub/core/collab-merge'

export type CollabLiveStatus = 'off' | 'connecting' | 'live' | 'failed'

export interface CollabStatusSnapshot {
  status: CollabLiveStatus
  /** Ops this client sent in the sync that just returned. */
  localOps: readonly Op[]
  /** Ops that sync pulled from the log. */
  remoteOps: readonly Op[]
  /** The page version that sync reached. */
  seq: number
  /** What that sync moved, for callers that want counts rather than ops. */
  report: SyncReport | null
  /** What the last reconnect found (COL-010 rule 7), kept until the page's session stops. */
  divergence: DivergenceReport | null
  /** The API code of the last failed sync, or null when the last sync returned. */
  errorCode: string | null
  /** Asks the page's session to sync now. Null until the session is up. */
  retry: (() => void) | null
}

const EMPTY: CollabStatusSnapshot = {
  status: 'off',
  localOps: [],
  remoteOps: [],
  seq: 0,
  report: null,
  divergence: null,
  errorCode: null,
  retry: null,
}

const snapshots = new Map<string, CollabStatusSnapshot>()
const listeners = new Map<string, Set<() => void>>()

/** The key one page's status is filed under. Workspace and page never run into each other. */
export function pageStatusKey(workspaceId: string, pageId: string): string {
  return `${workspaceId}\u0000${pageId}`
}

function same(a: CollabStatusSnapshot, b: CollabStatusSnapshot): boolean {
  return (
    a.status === b.status &&
    a.localOps === b.localOps &&
    a.remoteOps === b.remoteOps &&
    a.seq === b.seq &&
    a.report === b.report &&
    a.divergence === b.divergence &&
    a.errorCode === b.errorCode &&
    a.retry === b.retry
  )
}

/** Publish the page's current status. Called by the session hook, not by surfaces. */
export function publishCollabStatus(key: string, next: Partial<CollabStatusSnapshot>): void {
  const previous = snapshots.get(key) ?? EMPTY
  const merged = { ...previous, ...next }
  if (same(previous, merged)) return
  snapshots.set(key, merged)
  const set = listeners.get(key)
  if (set) for (const listener of set) listener()
}

/** The status filed under `key`, or the inert snapshot when nothing has published. */
export function readCollabStatus(key: string): CollabStatusSnapshot {
  return snapshots.get(key) ?? EMPTY
}

export function subscribeCollabStatus(key: string, listener: () => void): () => void {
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

/** The status the page's own session published. Reading never opens a session. */
export function useCollabStatus(workspaceId: string, pageId: string): CollabStatusSnapshot {
  const key = pageStatusKey(workspaceId, pageId)
  return useSyncExternalStore(
    (listener) => subscribeCollabStatus(key, listener),
    () => readCollabStatus(key),
    () => EMPTY,
  )
}
