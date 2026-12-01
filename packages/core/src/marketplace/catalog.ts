/**
 * Search, filters, ordering and paging over listings (MKT-300).
 *
 * Pure: the same listings and query always give the same page, so the server
 * route, the offline cache and the tests agree. Ties break on name then id, so
 * a page never reshuffles between requests.
 */
import {
  LISTING_PAGE_SIZE,
  LISTING_SORTS,
  type Listing,
  type ListingQuery,
  type ListingSort,
} from './types'

export interface ActiveFilter {
  key: 'q' | 'kind' | 'source' | 'arabic' | 'aa' | 'license' | 'recentDays'
  value: string
}

export interface CatalogPage {
  items: Listing[]
  total: number
  sort: ListingSort
  nextCursor: string | null
  /** One removable chip per active filter (MKT-300 rule 2). */
  filters: ActiveFilter[]
  /** For the empty state: the filter whose removal brings back the most items (rule 7). */
  suggestRemove: ActiveFilter | null
}

export function normalizeQuery(q: string | undefined): string {
  return (q ?? '').trim().toLowerCase()
}

function searchText(l: Listing): string {
  return `${l.name}\n${l.description}\n${l.tags.join(' ')}\n${l.author}`.toLowerCase()
}

/** Every whitespace-separated term must appear in name, description, tags or author. */
export function matchesQuery(l: Listing, q: string): boolean {
  const terms = normalizeQuery(q).split(/\s+/).filter(Boolean)
  if (terms.length === 0) return true
  const hay = searchText(l)
  return terms.every((t) => hay.includes(t))
}

export function activeFilters(query: ListingQuery): ActiveFilter[] {
  const out: ActiveFilter[] = []
  const q = normalizeQuery(query.q)
  if (q) out.push({ key: 'q', value: q })
  if (query.kind) out.push({ key: 'kind', value: query.kind })
  if (query.source) out.push({ key: 'source', value: query.source })
  if (query.arabic) out.push({ key: 'arabic', value: 'true' })
  if (query.aa) out.push({ key: 'aa', value: 'true' })
  if (query.license) out.push({ key: 'license', value: query.license })
  if (query.recentDays) out.push({ key: 'recentDays', value: String(query.recentDays) })
  return out
}

function withoutFilter(query: ListingQuery, key: ActiveFilter['key']): ListingQuery {
  const next = { ...query }
  delete next[key]
  return next
}

function passes(l: Listing, query: ListingQuery, nowMs: number): boolean {
  if (!matchesQuery(l, query.q ?? '')) return false
  if (query.kind && l.kind !== query.kind) return false
  if (query.source && l.source !== query.source) return false
  if (query.arabic && !l.supportsArabic) return false
  if (query.aa && !l.passesAA) return false
  if (query.license && l.license !== query.license) return false
  if (query.recentDays) {
    const age = nowMs - Date.parse(l.updatedAt)
    if (!(age <= query.recentDays * 86_400_000)) return false
  }
  return true
}

function compare(sort: ListingSort): (a: Listing, b: Listing) => number {
  const byName = (a: Listing, b: Listing) =>
    a.name.localeCompare(b.name, 'en') || a.id.localeCompare(b.id)
  switch (sort) {
    case 'installed':
      return (a, b) => b.installCount - a.installCount || byName(a, b)
    case 'updated':
      return (a, b) => b.updatedAt.localeCompare(a.updatedAt) || byName(a, b)
    case 'name':
      return byName
    case 'newest':
    default:
      return (a, b) => b.publishedAt.localeCompare(a.publishedAt) || byName(a, b)
  }
}

export function parseSort(value: string | null | undefined): ListingSort {
  return (LISTING_SORTS as readonly string[]).includes(value ?? '')
    ? (value as ListingSort)
    : 'newest'
}

/** Offset cursors are plain non-negative integers; anything else restarts at the top. */
export function parseCursor(cursor: string | undefined): number {
  const n = Number(cursor)
  return Number.isInteger(n) && n > 0 ? n : 0
}

export function queryCatalog(
  listings: readonly Listing[],
  query: ListingQuery,
  nowMs: number = Date.now(),
): CatalogPage {
  const sort = parseSort(query.sort)
  const matched = listings.filter((l) => passes(l, query, nowMs)).sort(compare(sort))
  const offset = parseCursor(query.cursor)
  const items = matched.slice(offset, offset + LISTING_PAGE_SIZE)
  const filters = activeFilters(query)

  let suggestRemove: ActiveFilter | null = null
  if (matched.length === 0 && filters.length > 0) {
    let best = 0
    for (const f of filters) {
      const n = listings.filter((l) => passes(l, withoutFilter(query, f.key), nowMs)).length
      if (n > best) {
        best = n
        suggestRemove = f
      }
    }
  }
  return {
    items,
    total: matched.length,
    sort,
    nextCursor:
      offset + LISTING_PAGE_SIZE < matched.length ? String(offset + LISTING_PAGE_SIZE) : null,
    filters,
    suggestRemove,
  }
}
