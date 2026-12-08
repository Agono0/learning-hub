'use client'

/**
 * @file served-from-cache.ts
 * @description The one place that knows a screen was answered by the worker's saved copy.
 *
 * The service worker (`apps/web/public/sw.js`) answers a same-origin API GET network-first and, when
 * the network does not answer, serves the last stored copy. It stamps every stored copy with
 * `x-lh-cached-at` when it stores it, so the header on a response is exactly the fact "this body is a
 * snapshot, saved at this moment" - a live answer carries no such header. Until this module existed
 * nothing read that header, so an offline screen showed yesterday's numbers with the same face as
 * today's, and the reader had no way to tell which one they were looking at.
 *
 * The fact is published once per response and read by one component
 * (`components/ui/stale-data-notice.tsx`, `ServedFromCacheNotice`), which the app shell mounts for
 * every route. That is deliberate: the alternative is a per-screen call site, and the screens that
 * need it most are the ones nobody remembers to wire. One subscriber, one sentence, every surface.
 *
 * Three rules live in the shape:
 *  - a fresh answer for the same path clears the fact, because the saved copy is no longer what the
 *    reader is looking at;
 *  - the fact expires ({@link SERVED_FROM_CACHE_MAX_AGE_MS}) rather than staying on screen for the
 *    rest of the session, so a banner cannot become wallpaper;
 *  - the store is module state with no `window` access at import time, so a server render of any
 *    component that imports it is still a pure render.
 */

/** The header the worker stamps on a stored copy. Read by {@link cachedAtFromHeaders}. */
export const CACHED_AT_HEADER = 'x-lh-cached-at'

/**
 * How long a served-from-cache fact stays published. The worker drops a copy older than a day
 * (`MAX_API_AGE_MS` in sw.js), so this is not about the copy's age: it is about the notice. Ten
 * minutes is longer than a reader needs to see why the numbers look old and short enough that
 * leaving the tab open does not keep a sentence about one failed read on screen all evening.
 */
export const SERVED_FROM_CACHE_MAX_AGE_MS = 10 * 60 * 1000

/** What a screen is showing: a saved copy of `path`, written at `cachedAtMs`, `ageMs` old. */
export interface ServedFromCacheFact {
  /** The request path the copy answered, so a notice can name what it is about when it needs to. */
  path: string
  /** When the worker stored the copy, in epoch milliseconds. */
  cachedAtMs: number
  /** How old that copy is at the moment it was published. */
  ageMs: number
}

let current: ServedFromCacheFact | null = null
const listeners = new Set<() => void>()

/**
 * The copy's timestamp from a response's headers, or null when the answer was live.
 *
 * A header that is not a positive finite number is treated as absent rather than as "saved at 0":
 * a broken stamp must not turn into a notice claiming the data is fifty-six years old.
 */
export function cachedAtFromHeaders(
  headers: Headers | Record<string, string> | undefined,
): number | null {
  if (!headers) return null
  const raw =
    typeof (headers as Headers).get === 'function'
      ? (headers as Headers).get(CACHED_AT_HEADER)
      : ((headers as Record<string, string>)[CACHED_AT_HEADER] ?? null)
  if (raw === null) return null
  const at = Number(raw)
  return Number.isFinite(at) && at > 0 ? at : null
}

function publish(next: ServedFromCacheFact | null): void {
  const same =
    current === next ||
    (current !== null &&
      next !== null &&
      current.path === next.path &&
      current.cachedAtMs === next.cachedAtMs)
  if (same) return
  current = next
  for (const listener of [...listeners]) listener()
}

/**
 * Record that `path` was answered from a saved copy. Called by the transport
 * (`apps/web/src/lib/transport.ts`, `sharedGet`) for every response that carries the worker's stamp.
 */
export function noteServedFromCache(
  path: string,
  cachedAtMs: number,
  nowMs: number = Date.now(),
): void {
  if (!Number.isFinite(cachedAtMs) || cachedAtMs <= 0) return
  publish({ path, cachedAtMs, ageMs: Math.max(0, nowMs - cachedAtMs) })
}

/**
 * Record what one response was: a saved copy (stamped) or a live answer (unstamped).
 *
 * A live answer clears the fact only for its own path. A screen that read three things and got a
 * saved copy for one of them is still showing that one copy, and a fresh answer to an unrelated
 * request must not take the sentence away from it.
 */
export function noteResponseHeaders(
  path: string,
  headers: Headers | Record<string, string> | undefined,
  nowMs: number = Date.now(),
): void {
  const cachedAtMs = cachedAtFromHeaders(headers)
  if (cachedAtMs === null) {
    if (current !== null && current.path === path) publish(null)
    return
  }
  noteServedFromCache(path, cachedAtMs, nowMs)
}

/**
 * The published fact as it stands, or null when the last read was live or none was made.
 *
 * This is the `useSyncExternalStore` snapshot, so it returns the stored object itself and never a
 * fresh copy: a getSnapshot that builds a new object on every call re-renders forever. Expiry is
 * {@link isServedFromCacheExpired}'s job, decided against a clock the caller has.
 */
export function servedFromCacheSnapshot(): ServedFromCacheFact | null {
  return current
}

/** True when a fact is too old to keep saying (see {@link SERVED_FROM_CACHE_MAX_AGE_MS}). */
export function isServedFromCacheExpired(
  fact: ServedFromCacheFact,
  nowMs: number = Date.now(),
): boolean {
  return Math.max(0, nowMs - fact.cachedAtMs) > SERVED_FROM_CACHE_MAX_AGE_MS
}

/** The fact with its age as of `nowMs`, or null when there is nothing to show or it has expired. */
export function servedFromCacheNow(nowMs: number = Date.now()): ServedFromCacheFact | null {
  const fact = current
  if (fact === null || isServedFromCacheExpired(fact, nowMs)) return null
  return { ...fact, ageMs: Math.max(0, nowMs - fact.cachedAtMs) }
}

/** Subscribe to changes; the shape `useSyncExternalStore` needs. */
export function subscribeServedFromCache(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Drop the fact, e.g. when the reader reloads on a live connection. */
export function clearServedFromCache(): void {
  publish(null)
}

/**
 * The server render and the first client paint agree: nothing has been read yet, so no notice.
 * Exported as a function (not a constant) so a test can call it without a snapshot value.
 */
export function servedFromCacheAtFirstPaint(): null {
  return null
}
