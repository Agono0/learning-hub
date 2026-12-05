/**
 * Scope for saved searches (migration 507, spec 09 COL-125 rule 1). Reads and writes only the
 * `scope` column of live rows in the existing saved_searches table; naming, validation and the
 * sync tombstones stay with `saved-searches.ts`.
 */
import { and, eq, isNull } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import { savedSearches } from '../schema'

type Opts = { db?: LearningHubDB }

export interface ScopedSavedSearch {
  name: string
  query: string
  scope: string
  createdAt: string
}

export function listScopedSavedSearches(opts: Opts = {}): ScopedSavedSearch[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(savedSearches)
    .where(isNull(savedSearches.deletedAt))
    .all()
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .map((r) => ({ name: r.name, query: r.query, scope: r.scope, createdAt: r.createdAt }))
}

/** Set the scope of a live saved search by name (any case). False when there is no such search. */
export function setSavedSearchScope(name: string, scope: string, opts: Opts = {}): boolean {
  const db = opts.db ?? getDb()
  const row = db
    .update(savedSearches)
    .set({ scope, updatedAt: new Date().toISOString() })
    .where(
      and(eq(savedSearches.nameKey, name.toLocaleLowerCase()), isNull(savedSearches.deletedAt)),
    )
    .returning()
    .get()
  return row !== undefined
}
