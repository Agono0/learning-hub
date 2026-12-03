'use client'

import { describeCacheAge, getCachedRead, putCachedRead, type ReadStorage } from './read-cache'

/**
 * Makes the react-query cache survive a reload.
 *
 * react-query keeps its cache in memory, which is the right default and useless after a
 * refresh: a page reopened on a dead network shows a spinner even though the same data
 * was on screen a minute ago. Rather than replace react-query, this subscribes to its
 * cache and mirrors successful results into the read cache, and offers the mirrored
 * value as `placeholderData` so a list can paint immediately and still revalidate.
 *
 * A placeholder is never presented as fresh: the read cache marks anything older than
 * its fresh window, and callers get the age back with the data.
 */
export interface QueryKeyLike {
  readonly length: number
  readonly [index: number]: unknown
}

/** A stable string for a react-query key, usable as a read-cache key. */
export function queryCacheKey(queryKey: QueryKeyLike | string): string {
  if (typeof queryKey === 'string') return `rq:${queryKey}`
  return `rq:${JSON.stringify(queryKey)}`
}

export interface CacheEvent {
  type: string
  action?: { type: string }
  query?: { queryKey: unknown; state: { data: unknown; status: string } }
}

export interface CacheLike {
  subscribe: (listener: (event: CacheEvent) => void) => () => void
}

/**
 * Mirrors every successful query into the read cache. Returns the unsubscribe function.
 *
 * Only `success` results are stored: an error or a pending state has nothing worth
 * showing later, and storing one would make a failure look like data on the next load.
 */
export function mirrorQueryResults(
  cache: CacheLike,
  options: { now?: () => number; storage?: ReadStorage | null } = {},
): () => void {
  const now = options.now ?? (() => Date.now())
  return cache.subscribe((event) => {
    if (event.type !== 'updated') return
    const query = event.query
    if (!query || query.state.status !== 'success') return
    if (query.state.data === undefined) return
    const key = Array.isArray(query.queryKey)
      ? queryCacheKey(query.queryKey as unknown as QueryKeyLike)
      : typeof query.queryKey === 'string'
        ? queryCacheKey(query.queryKey)
        : null
    if (!key) return
    putCachedRead(key, query.state.data, now(), options.storage)
  })
}

export interface Placeholder<T> {
  data: T
  ageMs: number
  ageLabel: string
}

/** The mirrored value for a key, with its age, for `placeholderData`. */
export function cachedPlaceholder<T>(
  queryKey: QueryKeyLike | string,
  options: { now?: () => number; storage?: ReadStorage | null } = {},
): Placeholder<T> | undefined {
  const now = options.now ?? (() => Date.now())
  const cached = getCachedRead(queryCacheKey(queryKey), now(), options.storage)
  if (!cached) return undefined
  return { data: cached.body as T, ageMs: cached.ageMs, ageLabel: describeCacheAge(cached.ageMs) }
}
