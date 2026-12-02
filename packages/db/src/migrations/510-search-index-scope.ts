import type { Migration } from './runner'

/**
 * Shared search scope on the index rows (spec 09 COL-120): whether a row is shared content or the
 * learner's own, and whether it sits in the trash.
 *
 * The table arrives with migration 506, so this only adds columns. It uses the runner's `addColumn`
 * helper, which is the fresh-versus-existing mechanism every migration here uses: a database created
 * from `schema.ts` already has the columns and the helper skips them, an older database gets them
 * added. That is not merge-order conditional DDL: what the column depends on is this file's own
 * schema, not another branch landing first.
 */
export const searchIndexScopeMigration: Migration = {
  id: 510,
  name: 'search-index-scope',
  up(ctx) {
    if (!ctx.hasTable('page_search_index')) return
    ctx.addColumn('page_search_index', 'visibility_scope', "TEXT NOT NULL DEFAULT 'shared'")
    ctx.addColumn('page_search_index', 'trashed', 'INTEGER NOT NULL DEFAULT 0')
    ctx.createIndex('page_search_index_scope_idx', 'page_search_index', [
      'workspace_id',
      'visibility_scope',
      'trashed',
    ])
  },
}
