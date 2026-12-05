/**
 * Offline catalog cache rules (MKT-303). The browser stores `{ key, etag,
 * fetchedAt, body }`; these functions decide what is shown and what is allowed.
 */
import type { Listing } from './types'

export const CATALOG_CACHE_ITEMS = 100
/** A cached catalog older than this is stale even when the network is up. */
export const CATALOG_STALE_MS = 24 * 60 * 60 * 1000

export interface CatalogCacheEntry {
  key: string
  etag: string
  fetchedAt: string
  body: { items: Listing[]; total: number }
}

export function makeCacheEntry(
  key: string,
  etag: string,
  fetchedAt: string,
  body: { items: Listing[]; total: number },
): CatalogCacheEntry {
  return {
    key,
    etag,
    fetchedAt,
    body: { total: body.total, items: body.items.slice(0, CATALOG_CACHE_ITEMS) },
  }
}

export interface CacheView {
  stale: boolean
  /** Install and update are disabled whenever the shown catalog is not live (rule 3). */
  installDisabled: boolean
  fetchedAt: string
}

export function viewCache(entry: CatalogCacheEntry, online: boolean, nowMs: number): CacheView {
  const age = nowMs - Date.parse(entry.fetchedAt)
  const stale = !online || !(age <= CATALOG_STALE_MS)
  return { stale, installDisabled: stale, fetchedAt: entry.fetchedAt }
}

/** After reconnect: cached ids that the fresh catalog no longer lists (rule 6). */
export function removedSince(cached: readonly Listing[], fresh: readonly Listing[]): string[] {
  const live = new Set(fresh.map((l) => l.id))
  return cached.filter((l) => !live.has(l.id)).map((l) => l.id)
}

/** ETag for a catalog page: cheap, deterministic, changes with any listing version or count. */
export function catalogEtag(items: readonly Listing[], total: number): string {
  let h = 5381
  const text = `${total}|${items.map((l) => `${l.id}@${l.version}:${l.installCount}`).join(',')}`
  for (let i = 0; i < text.length; i++) h = (Math.imul(h, 33) ^ text.charCodeAt(i)) >>> 0
  return `"${h.toString(36)}"`
}
