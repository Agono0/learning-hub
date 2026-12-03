/**
 * 507, the scope a saved search runs in (lane L4c, spec 09 COL-125 rule 1).
 *
 * A saved search keeps its query and its scope, never its results, so reopening it re-checks the
 * reader's current access. One additive column on the existing table; fresh databases already have
 * it from the schema, so this goes through `ctx.addColumn`. Additive, idempotent.
 */
import type { Migration } from './runner'

export const savedSearchScopeMigration: Migration = {
  id: 507,
  name: 'saved-search-scope',
  up(ctx) {
    ctx.addColumn('saved_searches', 'scope', "TEXT NOT NULL DEFAULT 'all'")
  },
}
