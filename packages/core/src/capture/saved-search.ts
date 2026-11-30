/**
 * Saved searches and search history for captures (spec 17.22, QRY-001 and QRY-004).
 *
 * A saved search stores the typed query string and nothing else, never results (rule 1), so deleting one
 * deletes no captures (rule 5). Names are at most 60 characters and unique ignoring case. History keeps the
 * last 20 distinct searches and lives only on the device (rule 2). Everything here is pure: the web page
 * owns storage and passes the arrays in, which keeps the rules testable and shared with native.
 */

export const MAX_SAVED_NAME = 60
/** The search route cuts a query at 200 characters, so a saved one never holds more than the route reads. */
export const MAX_QUERY_LENGTH = 200
/** Product decision (not in the spec): a hard ceiling so a runaway script cannot fill local storage. */
export const MAX_SAVED_SEARCHES = 100
export const MAX_HISTORY = 20

export interface SavedSearch {
  id: string
  name: string
  query: string
  /** ISO time the search was saved. */
  createdAt: string
}

export type SavedSearchError =
  | 'empty-name'
  | 'name-too-long'
  | 'empty-query'
  | 'query-too-long'
  | 'duplicate-name'
  | 'limit'
  | 'not-found'

export type SavedSearchResult =
  { ok: true; list: SavedSearch[]; saved: SavedSearch } | { ok: false; error: SavedSearchError }

/** Collapse inner whitespace so "my  search" and "my search" are the same name. */
export function cleanText(s: string): string {
  return s.replace(/\s+/g, ' ').trim()
}

function nextId(list: readonly SavedSearch[]): string {
  let max = 0
  for (const s of list) {
    const n = /^ss-(\d+)$/.exec(s.id)
    if (n) max = Math.max(max, Number(n[1]))
  }
  return `ss-${max + 1}`
}

const sameName = (a: string, b: string) => a.toLocaleLowerCase() === b.toLocaleLowerCase()

/** Validate and add a saved search. The list is returned newest first. */
export function addSavedSearch(
  list: readonly SavedSearch[],
  input: { name: string; query: string },
  now: Date,
): SavedSearchResult {
  const name = cleanText(input.name)
  const query = cleanText(input.query)
  if (name === '') return { ok: false, error: 'empty-name' }
  if ([...name].length > MAX_SAVED_NAME) return { ok: false, error: 'name-too-long' }
  if (query === '') return { ok: false, error: 'empty-query' }
  if ([...query].length > MAX_QUERY_LENGTH) return { ok: false, error: 'query-too-long' }
  if (list.some((s) => sameName(s.name, name))) return { ok: false, error: 'duplicate-name' }
  if (list.length >= MAX_SAVED_SEARCHES) return { ok: false, error: 'limit' }
  const saved: SavedSearch = { id: nextId(list), name, query, createdAt: now.toISOString() }
  return { ok: true, list: [saved, ...list], saved }
}

/** Rename one saved search. The same name with different letter case is allowed for the search itself. */
export function renameSavedSearch(
  list: readonly SavedSearch[],
  id: string,
  rawName: string,
): SavedSearchResult {
  const target = list.find((s) => s.id === id)
  if (!target) return { ok: false, error: 'not-found' }
  const name = cleanText(rawName)
  if (name === '') return { ok: false, error: 'empty-name' }
  if ([...name].length > MAX_SAVED_NAME) return { ok: false, error: 'name-too-long' }
  if (list.some((s) => s.id !== id && sameName(s.name, name))) {
    return { ok: false, error: 'duplicate-name' }
  }
  const saved = { ...target, name }
  return { ok: true, list: list.map((s) => (s.id === id ? saved : s)), saved }
}

/** Remove one saved search. Only the list entry goes; no capture is touched. */
export function removeSavedSearch(list: readonly SavedSearch[], id: string): SavedSearch[] {
  return list.filter((s) => s.id !== id)
}

/** Find the saved search that stores exactly this query (ignoring spacing), for a "saved" indicator. */
export function findByQuery(list: readonly SavedSearch[], query: string): SavedSearch | undefined {
  const q = cleanText(query).toLocaleLowerCase()
  return q === '' ? undefined : list.find((s) => cleanText(s.query).toLocaleLowerCase() === q)
}

/** Read stored JSON back. A bad record is dropped, never thrown, so one corrupt entry cannot hide the rest. */
export function parseSavedSearches(raw: unknown): SavedSearch[] {
  if (!Array.isArray(raw)) return []
  const out: SavedSearch[] = []
  const names = new Set<string>()
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue
    const r = item as Record<string, unknown>
    if (typeof r.id !== 'string' || typeof r.name !== 'string' || typeof r.query !== 'string')
      continue
    const name = cleanText(r.name)
    const query = cleanText(r.query)
    if (name === '' || query === '' || [...name].length > MAX_SAVED_NAME) continue
    if ([...query].length > MAX_QUERY_LENGTH) continue
    const key = name.toLocaleLowerCase()
    if (names.has(key)) continue
    names.add(key)
    out.push({
      id: r.id,
      name,
      query,
      createdAt: typeof r.createdAt === 'string' ? r.createdAt : '',
    })
    if (out.length >= MAX_SAVED_SEARCHES) break
  }
  return out
}

// ─── History (QRY-004) ──────────────────────────────────────────────────────

/**
 * Record a search at the top of the history. Empty and over-long queries are ignored, a repeat moves to the
 * top instead of duplicating, and only the newest 20 stay (rule 1). Returns the same array when unchanged.
 */
export function recordSearch(history: readonly string[], rawQuery: string): string[] {
  const q = cleanText(rawQuery)
  if (q === '' || [...q].length > MAX_QUERY_LENGTH) return [...history]
  const key = q.toLocaleLowerCase()
  const rest = history.filter((h) => h.toLocaleLowerCase() !== key)
  return [q, ...rest].slice(0, MAX_HISTORY)
}

/** Read stored history back, dropping anything that is not a clean short string. */
export function parseHistory(raw: unknown): string[] {
  if (!Array.isArray(raw)) return []
  let out: string[] = []
  // Oldest first so recordSearch leaves the newest on top.
  for (const item of [...raw].reverse()) {
    if (typeof item === 'string') out = recordSearch(out, item)
  }
  return out
}
