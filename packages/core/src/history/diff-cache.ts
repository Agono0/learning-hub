/**
 * HIS-025 rule 6: a version-pair diff is computed on demand and cached for ten minutes. The spec
 * leaves the store to implementation; this one is in memory, because a diff is derived data and
 * recomputing one after a restart is cheaper than a table nobody purges.
 */
export const DIFF_CACHE_TTL_MS = 10 * 60 * 1000
export const DIFF_CACHE_MAX_ENTRIES = 200

export interface DiffCacheKey {
  pageId: string
  from: number
  /** The newer version. Never null: a diff against the body now can change on any save. */
  to: number
}

export function diffCacheKey(key: DiffCacheKey): string {
  return `${key.pageId}:${key.from}:${key.to}`
}

export class DiffCache<T> {
  private readonly entries = new Map<string, { value: T; at: number }>()
  private readonly ttlMs: number
  private readonly maxEntries: number
  private readonly clock: () => number

  constructor(opts: { ttlMs?: number; maxEntries?: number; now?: () => number } = {}) {
    this.ttlMs = opts.ttlMs ?? DIFF_CACHE_TTL_MS
    this.maxEntries = opts.maxEntries ?? DIFF_CACHE_MAX_ENTRIES
    this.clock = opts.now ?? Date.now
  }

  get size(): number {
    return this.entries.size
  }

  get(key: string): T | undefined {
    const hit = this.entries.get(key)
    if (!hit) return undefined
    if (this.clock() - hit.at >= this.ttlMs) {
      this.entries.delete(key)
      return undefined
    }
    return hit.value
  }

  set(key: string, value: T): void {
    this.entries.delete(key)
    this.entries.set(key, { value, at: this.clock() })
    while (this.entries.size > this.maxEntries) {
      const oldest = this.entries.keys().next()
      if (oldest.done) break
      this.entries.delete(oldest.value)
    }
  }

  /** A new version makes every pair for that page stale, so drop them together. */
  dropPage(pageId: string): void {
    const prefix = `${pageId}:`
    for (const key of [...this.entries.keys()]) if (key.startsWith(prefix)) this.entries.delete(key)
  }

  clear(): void {
    this.entries.clear()
  }
}
