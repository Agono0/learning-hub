/**
 * Learning HUB, saved searches repository (migration 229, spec 17 file 22, QRY-001).
 *
 * Storage only: every validation rule (name length, query length, duplicates ignoring case, the
 * 100-entry ceiling) lives in the pure core module `capture/saved-search` and is applied here
 * against the current rows, so the database can never hold a list the UI would reject. A row is
 * keyed by the lowercased name (`nameKey`), which is also the sync natural key, so a save on one
 * device overwrites the same-named search on another instead of duplicating it.
 *
 * The client-facing record carries no database id: the name is the identity (the web UIs were
 * name-keyed when they were device-local, and the spec names the name as the unique handle).
 */
import { and, asc, eq, isNull } from 'drizzle-orm'
import {
  addSavedSearch as coreAdd,
  removeSavedSearch as coreRemove,
  renameSavedSearch as coreRename,
  type SavedSearchError,
} from '@learning-hub/core/capture/saved-search'
import { getDb, type LearningHubDB } from '../client'
import { savedSearches, type SavedSearchRow } from '../schema'

type Opts = { db?: LearningHubDB; now?: Date }

/** The client-facing shape: no database id, the name is the identity. */
export interface SavedSearchRecord {
  name: string
  query: string
  createdAt: string
}

export type SavedSearchStoreResult =
  { ok: true; search: SavedSearchRecord } | { ok: false; error: SavedSearchError }

const toRecord = (row: SavedSearchRow): SavedSearchRecord => ({
  name: row.name,
  query: row.query,
  createdAt: row.createdAt,
})

/** Core's list shape carries a string id; the name fills it because the name is the identity here. */
const toCoreList = (rows: SavedSearchRow[]) =>
  rows.map((r) => ({ id: r.nameKey, name: r.name, query: r.query, createdAt: r.createdAt }))

/** All saved searches, oldest first (the core rules return newest-first lists, storage stays neutral). */
export function listSavedSearches(opts: Opts = {}): SavedSearchRecord[] {
  const db = opts.db ?? getDb()
  return allRows(db).map(toRecord)
}

/** Live rows only: tombstoned searches (deleted_at set) exist so sync can carry the deletion. */
function allRows(db: LearningHubDB): SavedSearchRow[] {
  return db
    .select()
    .from(savedSearches)
    .where(isNull(savedSearches.deletedAt))
    .orderBy(asc(savedSearches.createdAt))
    .all()
}

/** Validate and insert a new saved search. A duplicate name (any case) is refused, never merged. */
export function addSavedSearch(
  input: { name: string; query: string },
  opts: Opts = {},
): SavedSearchStoreResult {
  const db = opts.db ?? getDb()
  const rows = allRows(db)
  const result = coreAdd(toCoreList(rows), input, opts.now ?? new Date())
  if (!result.ok) return { ok: false, error: result.error }
  const at = (opts.now ?? new Date()).toISOString()
  const row = db
    .insert(savedSearches)
    .values({
      name: result.saved.name,
      nameKey: result.saved.name.toLocaleLowerCase(),
      query: result.saved.query,
      createdAt: result.saved.createdAt || at,
      updatedAt: at,
    })
    .returning()
    .get()
  return { ok: true, search: toRecord(row) }
}

/**
 * Rename a saved search, or update its stored query. Identified by its current name (any case).
 * Renaming moves the row to the new name key; the created-at stamp survives the rename.
 */
export function updateSavedSearch(
  currentName: string,
  input: { name?: string; query?: string },
  opts: Opts = {},
): SavedSearchStoreResult {
  const db = opts.db ?? getDb()
  const rows = allRows(db)
  const coreList = toCoreList(rows)
  const key = currentName.toLocaleLowerCase()
  const target = coreList.find((s) => s.id === key)
  if (!target) return { ok: false, error: 'not-found' }

  let nextName = target.name
  if (input.name !== undefined) {
    const renamed = coreRename(coreList, target.id, input.name)
    if (!renamed.ok) return { ok: false, error: renamed.error }
    nextName = renamed.saved.name
  }
  const nextQuery = input.query !== undefined ? input.query : target.query
  // The query goes through the same cleaning and length cap as a fresh save.
  const probe = coreAdd([], { name: nextName, query: nextQuery }, opts.now ?? new Date())
  if (!probe.ok) return { ok: false, error: probe.error }

  const at = (opts.now ?? new Date()).toISOString()
  const row = db
    .update(savedSearches)
    .set({
      name: probe.saved.name,
      nameKey: probe.saved.name.toLocaleLowerCase(),
      query: probe.saved.query,
      updatedAt: at,
    })
    .where(and(eq(savedSearches.nameKey, key), isNull(savedSearches.deletedAt)))
    .returning()
    .get()
  return { ok: true, search: toRecord(row) }
}

/**
 * Delete by name (any case) as a TOMBSTONE: the row stays with `deleted_at`/`updated_at` set so the
 * sync engine carries the deletion to other devices; the partial unique index frees the name for a
 * fresh save. Returns whether a live row was there; deleting frees no capture (rule 5).
 */
export function removeSavedSearch(currentName: string, opts: Opts = {}): boolean {
  const db = opts.db ?? getDb()
  const key = currentName.toLocaleLowerCase()
  const rows = allRows(db)
  if (coreRemove(toCoreList(rows), key).length === rows.length) return false
  const at = (opts.now ?? new Date()).toISOString()
  db.update(savedSearches)
    .set({ deletedAt: at, updatedAt: at })
    .where(and(eq(savedSearches.nameKey, key), isNull(savedSearches.deletedAt)))
    .run()
  return true
}
