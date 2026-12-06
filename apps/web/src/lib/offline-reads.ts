'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { apiGet } from './transport'
import { describeCacheAge, getCachedRead, putCachedRead, type ReadStorage } from './read-cache'

/**
 * A read that survives a failed call without pretending it succeeded.
 *
 * The shape is deliberately not "data or undefined": a screen has to be able to tell
 * four things apart — loading, a fresh answer, an old answer it is showing because the
 * call failed, and a real failure with nothing to show. Collapsing those into one
 * nullable value is how "empty" and "unreachable" end up looking the same.
 */
export type CachedReadState<T> =
  | { status: 'loading' }
  | { status: 'fresh'; data: T }
  | { status: 'stale'; data: T; ageMs: number; ageLabel: string; error: unknown }
  | { status: 'failed'; error: unknown }

export interface LoadDeps<T> {
  /** Defaults to the real transport; injected in tests. */
  fetch?: () => Promise<T>
  now?: () => number
  storage?: ReadStorage | null
}

/** The cache key is the path plus its query, so two filters do not share an entry. */
export function readKey(path: string, query?: Record<string, string | number | undefined>): string {
  if (!query) return path
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined) params.set(key, String(value))
  }
  const search = params.toString()
  return search ? `${path}?${search}` : path
}

/**
 * The whole decision, with no React in it: fetch, cache the answer, and on failure fall
 * back to the cache with its age attached. Throws only when there is nothing to show.
 */
export async function loadCachedRead<T>(
  path: string,
  query?: Record<string, string | number | undefined>,
  deps: LoadDeps<T> = {},
): Promise<CachedReadState<T>> {
  const now = deps.now ?? (() => Date.now())
  const storage = deps.storage
  const fetchValue = deps.fetch ?? (() => apiGet<T>(path, query))
  const key = readKey(path, query)
  try {
    const data = await fetchValue()
    putCachedRead(key, data, now(), storage)
    return { status: 'fresh', data }
  } catch (err) {
    const cached = getCachedRead(key, now(), storage)
    if (!cached) return { status: 'failed', error: err }
    return {
      status: 'stale',
      data: cached.body as T,
      ageMs: cached.ageMs,
      ageLabel: describeCacheAge(cached.ageMs),
      error: err,
    }
  }
}

/** What the cache alone can show, for the first paint before the call resolves. */
export function cachedReadState<T>(
  path: string,
  query?: Record<string, string | number | undefined>,
  deps: { now?: () => number; storage?: ReadStorage | null } = {},
): CachedReadState<T> {
  const now = deps.now ?? (() => Date.now())
  const cached = getCachedRead(readKey(path, query), now(), deps.storage)
  if (!cached) return { status: 'loading' }
  return {
    status: 'stale',
    data: cached.body as T,
    ageMs: cached.ageMs,
    ageLabel: describeCacheAge(cached.ageMs),
    error: null,
  }
}

export interface UseCachedReadOptions {
  /** Skip the call entirely, e.g. while a required id is still unknown. */
  enabled?: boolean
  /** Storage override, for tests. */
  storage?: ReadStorage | null
  /** Clock override, for tests. */
  now?: () => number
}

export function useCachedRead<T>(
  path: string,
  query?: Record<string, string | number | undefined>,
  options: UseCachedReadOptions = {},
): CachedReadState<T> & { reload: () => void } {
  const { enabled = true } = options
  const key = readKey(path, query)
  const [state, setState] = useState<CachedReadState<T>>(() => cachedReadState<T>(key))
  const [nonce, setNonce] = useState(0)
  const mounted = useRef(true)

  const reload = useCallback(() => {
    setNonce((n) => n + 1)
  }, [])

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  useEffect(() => {
    // retry counter: bumping it re-runs this effect
    void nonce
    if (!enabled) return
    let cancelled = false
    // Show what we already have while the call is in flight, so a reload offline is
    // not a blank screen for the length of a timeout.
    setState(cachedReadState<T>(key, undefined, { storage: options.storage, now: options.now }))
    void loadCachedRead<T>(path, query, {
      storage: options.storage,
      now: options.now,
    }).then((next) => {
      if (!cancelled && mounted.current) setState(next)
    })
    return () => {
      cancelled = true
    }
    // `query` is rebuilt by callers on every render, so `key` is the identity of this
    // read; depending on the object itself would re-run the effect on every render.
  }, [key, enabled, nonce])

  return { ...state, reload }
}

/** True when a state is showing old data because the call failed. */
export function isShowingStaleData<T>(
  state: CachedReadState<T>,
): state is Extract<CachedReadState<T>, { status: 'stale' }> {
  return state.status === 'stale'
}

export type CacheAgeUnit = 'moments' | 'minutes' | 'hours' | 'days'

/** The age split into a unit and a count, so the notice sentence can be a plural catalog key. */
export function cacheAgeParts(ageMs: number): { unit: CacheAgeUnit; n: number } {
  const minutes = Math.floor(ageMs / 60_000)
  if (minutes < 1) return { unit: 'moments', n: 0 }
  if (minutes < 60) return { unit: 'minutes', n: minutes }
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return { unit: 'hours', n: hours }
  return { unit: 'days', n: Math.floor(hours / 24) }
}

/** The sentence a screen shows above old data lives in the catalog (`stale.notice` + `stale.age.*`),
 * rendered by components/ui/stale-data-notice. Never says "up to date". */
