/**
 * The last answer the server gave for a path, kept so a screen can still show something
 * when the next call fails.
 *
 * The rule this exists to enforce: a cached answer must never look like a fresh one.
 * Every read from here carries its age and a `stale` flag, and a caller that ignores
 * the flag is a caller that lies to the user. Two limits do the rest of the work — past
 * `MAX_FRESH_AGE_MS` an entry is stale but usable, past `MAX_CACHE_AGE_MS` it is gone,
 * because a week-old list of decks is not a fallback, it is a wrong answer.
 */
export interface CachedRead {
  path: string
  body: unknown
  /** Milliseconds since epoch when the server answered. */
  at: number
}

export interface ReadStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

export const READ_CACHE_KEY = 'lh.read-cache.v1'
/** Bounded so a long session cannot fill storage with every page ever visited. */
export const MAX_CACHED_READS = 60
/** Past this age an entry is still shown, but labelled as old. */
export const MAX_FRESH_AGE_MS = 5 * 60 * 1000
/** Past this age it is dropped rather than shown. */
export const MAX_CACHE_AGE_MS = 24 * 60 * 60 * 1000

function defaultStorage(): ReadStorage | null {
  if (typeof window === 'undefined' || !window.localStorage) return null
  return window.localStorage
}

function readAll(storage: ReadStorage | null): CachedRead[] {
  if (!storage) return []
  try {
    const raw = storage.getItem(READ_CACHE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (entry): entry is CachedRead =>
        !!entry &&
        typeof entry === 'object' &&
        typeof (entry as CachedRead).path === 'string' &&
        typeof (entry as CachedRead).at === 'number',
    )
  } catch {
    // A corrupt entry is a cache miss, not a crash on every page load.
    return []
  }
}

function writeAll(entries: CachedRead[], storage: ReadStorage | null): void {
  if (!storage) return
  try {
    storage.setItem(READ_CACHE_KEY, JSON.stringify(entries))
  } catch {
    // Storage full or blocked: the cache is an optimisation, never a requirement.
  }
}

/** Drops entries past `MAX_CACHE_AGE_MS` and keeps the newest `MAX_CACHED_READS`. */
function prune(entries: CachedRead[], now: number): CachedRead[] {
  const live = entries.filter((entry) => now - entry.at <= MAX_CACHE_AGE_MS)
  live.sort((a, b) => a.at - b.at)
  return live.length > MAX_CACHED_READS ? live.slice(live.length - MAX_CACHED_READS) : live
}

export function putCachedRead(
  path: string,
  body: unknown,
  now: number = Date.now(),
  storage: ReadStorage | null = defaultStorage(),
): void {
  const entries = prune(readAll(storage), now).filter((entry) => entry.path !== path)
  entries.push({ path, body, at: now })
  writeAll(prune(entries, now), storage)
}

export interface ReadLookup {
  body: unknown
  ageMs: number
  stale: boolean
}

export function getCachedRead(
  path: string,
  now: number = Date.now(),
  storage: ReadStorage | null = defaultStorage(),
): ReadLookup | null {
  const entry = readAll(storage).find((candidate) => candidate.path === path)
  if (!entry) return null
  const ageMs = Math.max(0, now - entry.at)
  if (ageMs > MAX_CACHE_AGE_MS) return null
  return { body: entry.body, ageMs, stale: ageMs > MAX_FRESH_AGE_MS }
}

export function dropCachedRead(path: string, storage: ReadStorage | null = defaultStorage()): void {
  const entries = readAll(storage).filter((entry) => entry.path !== path)
  writeAll(entries, storage)
}

export function clearReadCache(storage: ReadStorage | null = defaultStorage()): void {
  if (!storage) return
  try {
    storage.removeItem(READ_CACHE_KEY)
  } catch {
    // Nothing to do: the next write will replace it anyway.
  }
}

export function cachedReadCount(
  now: number = Date.now(),
  storage: ReadStorage | null = defaultStorage(),
): number {
  return prune(readAll(storage), now).length
}

/** One cached entry, without its body, for a list that says what is stored. */
export interface CachedReadSummary {
  path: string
  ageMs: number
  stale: boolean
}

/** What is cached right now, oldest first, with ages and no bodies. */
export function cachedReads(
  now: number = Date.now(),
  storage: ReadStorage | null = defaultStorage(),
): CachedReadSummary[] {
  return prune(readAll(storage), now)
    .map((entry) => {
      const ageMs = Math.max(0, now - entry.at)
      return { path: entry.path, ageMs, stale: ageMs > MAX_FRESH_AGE_MS }
    })
    .sort((a, b) => b.ageMs - a.ageMs)
}

export interface ReadResult<T> {
  value: T
  /** True when the value came from the cache because the fetch failed. */
  stale: boolean
  /** Age of a cached value; 0 for a fresh answer. */
  ageMs: number
}

/**
 * Fetch, and on failure fall back to the last answer for the same path.
 *
 * The failure is swallowed only when a cached value is actually returned; with no
 * cache there is nothing to show, so the error goes to the caller unchanged.
 */
export async function readThrough<T>(
  path: string,
  fetcher: () => Promise<T>,
  options: { now?: () => number; storage?: ReadStorage | null } = {},
): Promise<ReadResult<T>> {
  const now = options.now ?? (() => Date.now())
  const storage = options.storage === undefined ? defaultStorage() : options.storage
  try {
    const value = await fetcher()
    putCachedRead(path, value, now(), storage)
    return { value, stale: false, ageMs: 0 }
  } catch (err) {
    const cached = getCachedRead(path, now(), storage)
    if (cached) return { value: cached.body as T, stale: true, ageMs: cached.ageMs }
    throw err
  }
}

/** "3 minutes ago" without pulling in a date library. */
export function describeCacheAge(ageMs: number): string {
  const minutes = Math.floor(ageMs / 60_000)
  if (minutes < 1) return 'moments ago'
  if (minutes === 1) return 'a minute ago'
  if (minutes < 60) return `${minutes} minutes ago`
  const hours = Math.floor(minutes / 60)
  if (hours === 1) return 'an hour ago'
  if (hours < 24) return `${hours} hours ago`
  const days = Math.floor(hours / 24)
  return days === 1 ? 'a day ago' : `${days} days ago`
}
