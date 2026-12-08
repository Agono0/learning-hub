/**
 * One row per saved-search run that was served (spec 09 COL-435, USE-001).
 *
 * The counter exists because a saved search can be run without limit: the query is stored, so a
 * script can replay one ten thousand times and every replay costs a search. The row is written when
 * the run is served and never when the cap refuses it, which is what makes "a refused run does not
 * move the counter" a fact about the data rather than a promise about the code.
 *
 * `name` is the saved search's name at the time of the run, kept for the usage surface; it is not a
 * foreign key, so deleting a saved search does not rewrite last month's usage.
 */
import { index, integer, sqliteTable as table, text } from 'drizzle-orm/sqlite-core'

export const savedSearchRuns = table(
  'saved_search_runs',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    actorId: text('actor_id').notNull(),
    name: text('name').notNull(),
    ranAt: integer('ran_at').notNull(),
  },
  (t) => [index('saved_search_runs_workspace_ran_idx').on(t.workspaceId, t.ranAt)],
)

export type SavedSearchRunRow = typeof savedSearchRuns.$inferSelect
