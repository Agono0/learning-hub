/**
 * Saved searches for the note search box (spec 17.22, QRY-001).
 *
 * Since migration 229 these sync (rule 6): the list lives in the `saved_searches` table behind
 * /api/saved-searches and every device sees the same names. This module is the client side of that:
 * pure list helpers for the components, plus the async load/save/delete that talk to the route
 * through the transport seam.
 *
 * One-time migration: the lists that used to sit in localStorage (`notes-saved-searches:<ws>` here
 * and `lh.capture.savedSearches.v1` from the capture panel) are uploaded on the first successful
 * load, names the server already has win, and the local keys are then cleared. History
 * (`QRY-004`) was never stored here and stays device-local by rule.
 */

import { apiGet, apiSend } from '@/lib/transport'

export interface SavedSearch {
  name: string
  query: string
}

/** The server's record adds the creation stamp; the UI shows name and query. */
export interface RemoteSavedSearch extends SavedSearch {
  createdAt: string
  /** Tag chips resolved server-side; a `dead` chip is a deleted tag (PGS-041 rule 6). */
  tagChips?: import('@learning-hub/core/search/tag-chips').TagChip[]
}

/** Most saved searches kept per workspace. */
export const MAX_SAVED_SEARCHES = 30
/** Longest saved name and query, matching the search box limits. */
export const MAX_SAVED_NAME = 80
export const MAX_SAVED_QUERY = 1000

/** Legacy localStorage key from the device-local era; read once for the migration, then cleared. */
export function savedSearchesKey(workspaceId: string): string {
  return `notes-saved-searches:${workspaceId}`
}

/** The capture panel's legacy key (core-shaped records with ids), migrated the same way. */
export const LEGACY_CAPTURE_KEY = 'lh.capture.savedSearches.v1'
/** Set once the legacy lists have been uploaded, so the migration runs once per device. */
const MIGRATED_KEY = 'lh.capture.savedSearches.migrated.v1'

/** Reads a stored legacy list defensively: anything that is not a clean list becomes an empty list. */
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

/** True when adding `name` would update an existing entry instead of creating one. */
export function hasSavedName(list: readonly SavedSearch[], name: string): boolean {
  const key = name.trim().toLocaleLowerCase()
  return key !== '' && list.some((s) => s.name.toLocaleLowerCase() === key)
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

/** The legacy device lists, merged, newest first, duplicates by case-insensitive name removed. */
function readLegacyLists(workspaceId?: string): SavedSearch[] {
  try {
    const fromNotes = workspaceId
      ? parseSavedSearches(window.localStorage.getItem(savedSearchesKey(workspaceId)))
      : []
    const fromCapture = parseSavedSearches(window.localStorage.getItem(LEGACY_CAPTURE_KEY))
    const seen = new Set<string>()
    const out: SavedSearch[] = []
    for (const s of [...fromNotes, ...fromCapture]) {
      const key = s.name.toLocaleLowerCase()
      if (seen.has(key)) continue
      seen.add(key)
      out.push(s)
    }
    return out
  } catch {
    return []
  }
}

function clearLegacyLists(workspaceId?: string): void {
  try {
    if (workspaceId) window.localStorage.removeItem(savedSearchesKey(workspaceId))
    window.localStorage.removeItem(LEGACY_CAPTURE_KEY)
    window.localStorage.setItem(MIGRATED_KEY, '1')
  } catch {
    // Storage blocked: the migration simply retries on the next load.
  }
}

/**
 * Load the synced list. On the first successful load the legacy device-local lists are uploaded
 * (names the server already has are not overwritten) and cleared. When the route cannot be
 * reached the legacy list is returned as a fallback, so an offline device still shows what it had.
 */
export async function fetchSavedSearches(workspaceId?: string): Promise<RemoteSavedSearch[]> {
  let server: RemoteSavedSearch[]
  try {
    const r = await apiGet<{ searches: RemoteSavedSearch[] }>('/api/saved-searches')
    server = r.searches ?? []
  } catch {
    return readLegacyLists(workspaceId).map((s) => ({ ...s, createdAt: '' }))
  }
  try {
    const migrated = window.localStorage.getItem(MIGRATED_KEY) === '1'
    if (!migrated) {
      const legacy = readLegacyLists(workspaceId)
      const serverNames = new Set(server.map((s) => s.name.toLocaleLowerCase()))
      for (const s of legacy) {
        if (serverNames.has(s.name.toLocaleLowerCase())) continue
        const r = await postSavedSearch(s)
        if (r.ok) server = [...server, r.search]
      }
      clearLegacyLists(workspaceId)
    }
  } catch {
    // No window (server render) or blocked storage: the migration runs on a later load.
  }
  return server
}

export type SaveResult = { ok: true; search: RemoteSavedSearch } | { ok: false; error: string }

/** Create a saved search. The server applies the core rules and returns the refusal code. */
export async function postSavedSearch(input: SavedSearch): Promise<SaveResult> {
  try {
    const r = await apiSend<{ ok: true; search: RemoteSavedSearch }>(
      '/api/saved-searches',
      'POST',
      { name: input.name, query: input.query },
    )
    return { ok: true, search: r.search }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) }
  }
}

/** Update the stored query (or rename) of the search saved under `currentName`. */
export async function patchSavedSearch(
  currentName: string,
  input: { name?: string; query?: string },
): Promise<SaveResult> {
  try {
    const r = await apiSend<{ ok: true; search: RemoteSavedSearch }>(
      `/api/saved-searches/${encodeURIComponent(currentName)}`,
      'PATCH',
      input,
    )
    return { ok: true, search: r.search }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) }
  }
}

/** Delete by name. A missing name is not an error: the resulting list is the same. */
export async function deleteSavedSearch(name: string): Promise<void> {
  await apiSend(`/api/saved-searches/${encodeURIComponent(name)}`, 'DELETE', {}).catch(() => {
    // The next load reconciles; a failed delete only delays removal on other devices.
  })
}
