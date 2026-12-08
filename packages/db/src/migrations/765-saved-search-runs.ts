import type { Migration } from './runner'

/**
 * The table that counts saved-search runs (COL-435, USE-001).
 *
 * A saved search stores a query, so running one is free to repeat: the cap needs a counter, and the
 * counter needs a row per served run. Nothing to backfill - a workspace that has never run a saved
 * search has run none, and the cap reads zero the same way it reads a fresh month.
 *
 * Number 765: the draft carried 758, which is `merge-report-error-code` on main. 763 and 764 are
 * unallocated and the next free number above main's 762 is 763, but a number this file has never
 * handed out is worth more than the shortest jump, so this takes the one the batch plan wrote down.
 */
export const savedSearchRunsMigration: Migration = {
  id: 765,
  name: 'saved-search-runs',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS saved_search_runs (
      id TEXT PRIMARY KEY,
      workspace_id TEXT NOT NULL,
      actor_id TEXT NOT NULL,
      name TEXT NOT NULL,
      ran_at INTEGER NOT NULL
    );`)
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS saved_search_runs_workspace_ran_idx ON saved_search_runs (workspace_id, ran_at);`,
    )
  },
}
