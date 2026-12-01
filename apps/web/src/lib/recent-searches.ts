'use client'

/**
 * Recent searches — device-local memory of the last few palette queries.
 *
 * Pure helpers are exported for tests; storage failures (private mode,
 * quota) degrade to "no recents" without ever throwing into the palette.
 * Capped at 5 entries (calm, not a history wall); duplicates move to front.
 */
const RECENT_KEY = 'lh-palette-recent-searches'
const RECENT_LIMIT = 5

/**
 * The most characters of a query kept on the device. A recents list is a convenience, not an
 * archive: a pasted paragraph is trimmed to something a person can recognise in a one-line row,
 * and the device keeps no more of it than that.
 */
const RECENT_QUERY_MAX = 120

/** Cut a stored query to the stored length, counting characters, not UTF-16 units. */
function clampQuery(query: string): string {
  const chars = Array.from(query)
  return chars.length > RECENT_QUERY_MAX ? chars.slice(0, RECENT_QUERY_MAX).join('') : query
}

/** Pure: add a query to the recents list (clamp → dedupe → front → cap). */
export function pushRecentSearch(list: string[], query: string): string[] {
  const q = clampQuery(query.trim())
  if (q.length < 2) return list
  // Existing entries are clamped too, so a long query stored before the cap existed is the same
  // entry as its cut form instead of a duplicate sitting next to it.
  const base = list.map((item) => clampQuery(item.trim()))
  const next = [q, ...base.filter((item) => item.toLowerCase() !== q.toLowerCase())]
  return next.slice(0, RECENT_LIMIT)
}

/** Read recents; corrupt storage degrades to an empty list. */
export function getRecentSearches(): string[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(RECENT_KEY)
    const parsed: unknown = raw ? JSON.parse(raw) : []
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter((x): x is string => typeof x === 'string' && x.trim().length >= 2)
      .map((x) => clampQuery(x))
      .slice(0, RECENT_LIMIT)
  } catch {
    return []
  }
}

/** Persist the recents list (fire-and-forget safe). */
export function saveRecentSearches(list: string[]): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, RECENT_LIMIT)))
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
    window.localStorage.removeItem(RECENT_KEY)
  } catch {
    /* ignore */
  }
}

export const RECENT_SEARCH_LIMIT = RECENT_LIMIT
export const RECENT_SEARCH_QUERY_MAX = RECENT_QUERY_MAX
