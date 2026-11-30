/**
 * Saved searches for the note search box. A saved search is a name and a query line such as
 * `#project/alpha [status:open] -draft`. They live on this device only (localStorage, one list per
 * workspace), so they never sync and need no database change. The functions here are pure so the
 * list rules are tested without a browser; the component reads and writes through `load`/`store`.
 */

export interface SavedSearch {
  name: string
  query: string
}

/** Most saved searches kept per workspace. */
export const MAX_SAVED_SEARCHES = 30
/** Longest saved name and query, matching the search box limits. */
export const MAX_SAVED_NAME = 80
export const MAX_SAVED_QUERY = 1000

export function savedSearchesKey(workspaceId: string): string {
  return `notes-saved-searches:${workspaceId}`
}

/** Reads a stored list defensively: anything that is not a clean list becomes an empty list. */
export function parseSavedSearches(raw: string | null): SavedSearch[] {
  if (!raw) return []
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    return []
  }
  if (!Array.isArray(data)) return []
  const out: SavedSearch[] = []
  for (const item of data) {
    if (!item || typeof item !== 'object') continue
    const { name, query } = item as Record<string, unknown>
    if (typeof name !== 'string' || typeof query !== 'string') continue
    if (!name.trim() || !query.trim()) continue
    out.push({ name: name.slice(0, MAX_SAVED_NAME), query: query.slice(0, MAX_SAVED_QUERY) })
    if (out.length >= MAX_SAVED_SEARCHES) break
  }
  return out
}

/**
 * Adds a search, or updates the one with the same name (compared without case). The newest search
 * goes first. A blank name falls back to the query. Returns the list unchanged for a blank query.
 */
export function addSavedSearch(
  list: readonly SavedSearch[],
  name: string,
  query: string,
): SavedSearch[] {
  const q = query.trim().slice(0, MAX_SAVED_QUERY)
  if (!q) return [...list]
  const n = (name.trim() || q).slice(0, MAX_SAVED_NAME)
  const key = n.toLocaleLowerCase()
  const rest = list.filter((s) => s.name.toLocaleLowerCase() !== key)
  return [{ name: n, query: q }, ...rest].slice(0, MAX_SAVED_SEARCHES)
}

/** Removes the search with this name. */
export function removeSavedSearch(list: readonly SavedSearch[], name: string): SavedSearch[] {
  const key = name.toLocaleLowerCase()
  return list.filter((s) => s.name.toLocaleLowerCase() !== key)
}

/** True when this exact query (ignoring surrounding spaces) is already saved. */
export function isQuerySaved(list: readonly SavedSearch[], query: string): boolean {
  const q = query.trim()
  return list.some((s) => s.query === q)
}

export function loadSavedSearches(workspaceId: string): SavedSearch[] {
  try {
    return parseSavedSearches(window.localStorage.getItem(savedSearchesKey(workspaceId)))
  } catch {
    return []
  }
}

export function storeSavedSearches(workspaceId: string, list: readonly SavedSearch[]): void {
  try {
    window.localStorage.setItem(savedSearchesKey(workspaceId), JSON.stringify(list))
  } catch {
    // Storage full or blocked: the list stays in memory for this visit.
  }
}
