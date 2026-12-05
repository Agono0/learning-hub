/**
 * Client side of the design marketplace: response types, the offline catalog cache (MKT-303) and the
 * query-string builder. The cache keeps the last catalog page the learner saw with its fetch time and ETag,
 * so the grid still renders with no connection and says it is stale.
 */
import {
  CATALOG_CACHE_ITEMS,
  makeCacheEntry,
  type ActiveFilter,
  type CatalogCacheEntry,
  type ItemState,
  type Listing,
  type ListingSort,
  type ChangeSummary,
  type InstallRecord,
} from '@learning-hub/core/marketplace'

export type BrowseItem = Omit<Listing, 'doc'> & {
  swatch: { light: Swatch; dark: Swatch }
}
export interface Swatch {
  bg: string
  surface: string
  text: string
  accent: string
}

export interface BrowseResponse {
  items: BrowseItem[]
  total: number
  sort: ListingSort
  nextCursor: string | null
  filters: ActiveFilter[]
  suggestRemove: ActiveFilter | null
  installs: Record<string, number>
  /** The major of each installed listing, beside `installs` (MKT-903 rule 3). */
  installMajors: Record<string, number>
  fetchedAt: string
}

export interface DetailResponse {
  listing: Listing
  withdrawn: boolean
  installed: InstallRecord | null
  state: ItemState
  preview: { light: Record<string, string>; dark: Record<string, string> }
  changes: 'theme'
  update: {
    from: number
    to: number
    /** The majors on both sides; a difference is what makes the update major (MKT-903 rule 3). */
    fromMajor: number
    toMajor: number
    summary: ChangeSummary
    editedLocally: boolean
  } | null
  history: Array<{ version: number; savedAt: string }>
}

export interface BrowseFilters {
  q: string
  source: string
  arabic: boolean
  aa: boolean
  license: string
  recent: number
  sort: ListingSort
}

export const DEFAULT_FILTERS: BrowseFilters = {
  q: '',
  source: '',
  arabic: false,
  aa: false,
  license: '',
  recent: 0,
  sort: 'newest',
}

/**
 * Copy for the remove dialog. A withdrawn listing cannot be installed again, so
 * the generic body ("you can install it again later") is false there and the
 * dialog says what removal actually costs. The remove action itself stays
 * available: an installed copy of a withdrawn pack still has to be removable.
 */
export function removalBodyKey(withdrawn: boolean): string {
  return withdrawn ? 'marketplace.remove.withdrawnBody' : 'marketplace.remove.body'
}

export function browseUrl(f: BrowseFilters, cursor?: string): string {
  const p = new URLSearchParams()
  if (f.q.trim()) p.set('q', f.q.trim())
  if (f.source) p.set('source', f.source)
  if (f.arabic) p.set('arabic', '1')
  if (f.aa) p.set('aa', '1')
  if (f.license) p.set('license', f.license)
  if (f.recent) p.set('recent', String(f.recent))
  p.set('sort', f.sort)
  if (cursor) p.set('cursor', cursor)
  const qs = p.toString()
  return `/api/marketplace${qs ? `?${qs}` : ''}`
}

const CACHE_KEY = 'lh.marketplace.catalog.v1'
/** The spec keeps previews in a size-capped store; a page of 100 summaries stays far below it. */
const CACHE_MAX_CHARS = 512 * 1024

/** Remember the first page of the last query. Returns false when storage is unavailable or full. */
export function writeCatalogCache(key: string, etag: string, res: BrowseResponse): boolean {
  try {
    const entry = makeCacheEntry(key, etag, res.fetchedAt, {
      items: res.items as unknown as Listing[],
      total: res.total,
    })
    const text = JSON.stringify({ ...entry, body: { ...entry.body, meta: pickMeta(res) } })
    if (text.length > CACHE_MAX_CHARS) return false
    window.localStorage.setItem(CACHE_KEY, text)
    return true
  } catch {
    return false
  }
}

function pickMeta(res: BrowseResponse) {
  return {
    sort: res.sort,
    filters: res.filters,
    installs: res.installs,
    installMajors: res.installMajors ?? {},
    nextCursor: res.nextCursor,
  }
}

export function readCatalogCache(): { entry: CatalogCacheEntry; res: BrowseResponse } | null {
  try {
    const raw = window.localStorage.getItem(CACHE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as CatalogCacheEntry & {
      body: { meta?: Partial<BrowseResponse> }
    }
    if (!parsed?.body || !Array.isArray(parsed.body.items)) return null
    const items = parsed.body.items.slice(0, CATALOG_CACHE_ITEMS) as unknown as BrowseItem[]
    const meta = parsed.body.meta ?? {}
    return {
      entry: parsed,
      res: {
        items,
        total: parsed.body.total,
        sort: meta.sort ?? 'newest',
        nextCursor: null,
        filters: meta.filters ?? [],
        suggestRemove: null,
        installs: meta.installs ?? {},
        installMajors: meta.installMajors ?? {},
        fetchedAt: parsed.fetchedAt,
      },
    }
  } catch {
    return null
  }
}

/** Sign out clears the cache (MKT-303 rule 7). */
export function clearCatalogCache(): void {
  try {
    window.localStorage.removeItem(CACHE_KEY)
  } catch {
    /* storage unavailable: nothing to clear */
  }
}

/** UTF-8 bytes the saved catalog page takes in storage, for the cache size display (MKT-906). */
export function catalogCacheBytes(): number {
  try {
    const raw = window.localStorage.getItem(CACHE_KEY)
    return raw ? new TextEncoder().encode(raw).length : 0
  } catch {
    return 0
  }
}
