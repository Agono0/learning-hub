/** Split from schema.ts — // ─── Capture: saved searches (L6, spec 17.22 QRY-001, migration 229) ──────── */

import { sqliteTable as table, integer, text, uniqueIndex } from 'drizzle-orm/sqlite-core'
import { sql } from 'drizzle-orm'

// ─── Capture: saved searches (L6, spec 17.22 QRY-001, migration 229) ────────

/**
 * One saved search per case-insensitive name (rule 2 caps names at 60 characters, enforced by the
 * core rules before a row is written). A row stores the typed query string and nothing else, never
 * results (rule 1), so deleting a row deletes no captures (rule 5). `nameKey` is the lowercased
 * name: it backs the unique index and the sync natural key `name:<lowercase>` so the same saved
 * search merges across devices (rule 6). `updatedAt` is the last-write-wins clock.
 */
export const savedSearches = table(
  'saved_searches',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    name: text('name').notNull(),
    /** Lowercased name: the uniqueness and sync-merge key. */
    nameKey: text('name_key').notNull(),
    query: text('query').notNull(),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    /** Tombstone: set when the search is deleted, so sync carries the deletion across devices. */
    deletedAt: text('deleted_at'),
    /** Where the query runs: all, shared or mine (spec 09 COL-125 rule 1). Never the results. */
    scope: text('scope').notNull().default('all'),
  },
  // Partial: only live rows hold the name, so a tombstoned search's name can be saved again.
  (t) => [
    uniqueIndex('saved_searches_name_key_uq')
      .on(t.nameKey)
      .where(sql`"deleted_at" IS NULL`),
  ],
)
export type SavedSearchRow = typeof savedSearches.$inferSelect
