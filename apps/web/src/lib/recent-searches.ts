'use client'

/**
 * Recent searches — device-local memory of the last few palette queries.
 *
 * Pure helpers are exported for tests; storage failures (private mode,
 * quota) degrade to "no recents" without ever throwing into the palette.
 * Capped at 5 entries (calm, not a history wall); duplicates move to front.
 */
import {
  RECENT_SEARCHES_STORAGE_KEY,
  RECENT_SEARCH_LIMIT,
  RECENT_SEARCH_QUERY_MAX,
  pushRecentSearch,
  readRecentSearches,
} from '@learning-hub/core/platform-device-stores/index'

// The limits, the clamp and the tolerant read are held once, in core (spec 25, PLAT-969).
export { RECENT_SEARCH_LIMIT, RECENT_SEARCH_QUERY_MAX, pushRecentSearch }

/** Read recents; corrupt storage degrades to an empty list. */
export function getRecentSearches(): string[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(RECENT_SEARCHES_STORAGE_KEY)
    return readRecentSearches(raw ? JSON.parse(raw) : [])
  } catch {
    return []
  }
}

/** Persist the recents list (fire-and-forget safe). */
export function saveRecentSearches(list: string[]): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(
      RECENT_SEARCHES_STORAGE_KEY,
      JSON.stringify(list.slice(0, RECENT_SEARCH_LIMIT)),
    )
  } catch {
    /* private mode / quota — recents are a nicety, never a dependency */
  }
}

/** Record one executed search (call on select/search-execution). */
export function rememberSearch(query: string): string[] {
  const next = pushRecentSearch(getRecentSearches(), query)
  saveRecentSearches(next)
  return next
}

/** Clear all recents (palette affordance). */
export function clearRecentSearches(): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.removeItem(RECENT_SEARCHES_STORAGE_KEY)
  } catch {
    /* ignore */
  }
}
