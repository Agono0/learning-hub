/**
 * Browsing rules for the marketplace: ordering, the Try window, download counting and what a visitor
 * may see (MKT-022).
 *
 * AS BUILT: query parsing, filters, paging and the four base orders stay in marketplace/catalog.ts,
 * the listing shape in marketplace/types.ts, and the Bayesian score in online/ratings.ts. This
 * module adds the two orders the spec asks for on top of those (popular and top rated), the 60
 * second Try with its revert, one download per device key per item, and the hiding rules.
 */

import type { Listing, ListingSort } from './types'
import { bayesScore, type Rating } from '../online/ratings'

export const BROWSE_SORTS = ['newest', 'popular', 'topRated', 'updated', 'name'] as const
export type BrowseSort = (typeof BROWSE_SORTS)[number]

/** Anything the catalog already understood keeps working; an unknown value falls back to newest. */
export function parseBrowseSort(value: string | null | undefined): BrowseSort {
  if ((BROWSE_SORTS as readonly string[]).includes(value ?? '')) return value as BrowseSort
  if (value === 'installed') return 'popular'
  return 'newest'
}

export const TRY_MS = 60_000

export interface TrySession {
  listingId: string
  startedAt: number
  endsAt: number
}

/** MKT-022.3: Try applies the item for 60 seconds and offers a revert. */
export function startTry(listingId: string, now: number): TrySession {
  return { listingId, startedAt: now, endsAt: now + TRY_MS }
}

export interface TryRemaining {
  remainingMs: number
  seconds: number
  expired: boolean
  revertAvailable: boolean
}

export function tryRemaining(session: TrySession, now: number): TryRemaining {
  const remainingMs = Math.max(0, session.endsAt - now)
  const expired = remainingMs === 0
  return {
    remainingMs,
    seconds: Math.ceil(remainingMs / 1000),
    expired,
    revertAvailable: true,
  }
}

/** MKT-022 acceptance: a preview is sandboxed; only Try or an install changes the live design. */
export function previewScope(mode: 'preview' | 'try' | 'installed'): 'sandboxed' | 'global' {
  return mode === 'preview' ? 'sandboxed' : 'global'
}

/** Device keys that have downloaded each item. One key counts once per item. */
export type DownloadCounters = Readonly<Record<string, readonly string[]>>

export interface CountResult {
  counters: Record<string, string[]>
  counted: boolean
}

/** MKT-022.5: the counter increments once per device key per item, so a refresh cannot inflate it. */
export function countDownload(
  counters: DownloadCounters,
  itemId: string,
  deviceKey: string,
): CountResult {
  const next: Record<string, string[]> = {}
  for (const [id, keys] of Object.entries(counters)) next[id] = [...keys]
  const keys = next[itemId] ?? []
  if (keys.includes(deviceKey)) {
    next[itemId] = keys
    return { counters: next, counted: false }
  }
  next[itemId] = [...keys, deviceKey]
  return { counters: next, counted: true }
}

export function downloadCount(counters: DownloadCounters, itemId: string): number {
  return counters[itemId]?.length ?? 0
}

export interface VisibilityInput {
  /** Authors the user blocked locally (MKT-023.4). */
  blockedAuthors: ReadonlySet<string>
  /** Items hidden by reports and pending review. */
  hiddenItems: ReadonlySet<string>
}

/** MKT-022 acceptance: items from blocked authors and reported items do not appear in browse. */
export function visibleInBrowse(listing: Listing, input: VisibilityInput): boolean {
  if (input.blockedAuthors.has(listing.author)) return false
  if (input.hiddenItems.has(listing.id)) return false
  return true
}

export interface HiddenItemAccess {
  /** New installs are refused while an item is hidden. */
  canInstall: boolean
  /** A copy already installed keeps working and stays downloadable, so nothing breaks remotely. */
  canDownloadExisting: boolean
}

/** MKT-023 acceptance: hiding stops new installs and never breaks an existing one. */
export function hiddenItemAccess(hidden: boolean, alreadyInstalled: boolean): HiddenItemAccess {
  if (!hidden) return { canInstall: true, canDownloadExisting: true }
  return { canInstall: false, canDownloadExisting: alreadyInstalled }
}

export type RatingIndex = Readonly<Record<string, readonly Rating[]>>

function byName(a: Listing, b: Listing): number {
  return a.name.localeCompare(b.name, 'en') || a.id.localeCompare(b.id)
}

/**
 * The two orders the spec asks for, on top of the catalog's four. Popular counts installs on this
 * device; top rated uses the Bayesian score so one five star vote cannot lead the row.
 */
export function orderBrowse(
  listings: readonly Listing[],
  sort: BrowseSort,
  ratings: RatingIndex = {},
  now: number = Date.now(),
): Listing[] {
  const items = [...listings]
  switch (sort) {
    case 'popular':
      return items.sort((a, b) => b.installCount - a.installCount || byName(a, b))
    case 'topRated':
      return items.sort((a, b) => {
        const left = bayesScore(ratings[a.id] ?? [], now)
        const right = bayesScore(ratings[b.id] ?? [], now)
        return (
          right - left ||
          (ratings[b.id]?.length ?? 0) - (ratings[a.id]?.length ?? 0) ||
          byName(a, b)
        )
      })
    case 'updated':
      return items.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt) || byName(a, b))
    case 'name':
      return items.sort(byName)
    case 'newest':
    default:
      return items.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt) || byName(a, b))
  }
}

/**
 * The catalog's own order for a browse order, or null when the catalog cannot express it and the
 * caller must use orderBrowse instead of quietly sorting by something else.
 */
export function toCatalogSort(sort: BrowseSort): ListingSort | null {
  return sort === 'popular' || sort === 'topRated' ? null : sort
}
