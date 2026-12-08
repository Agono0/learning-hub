import type { Migration, MigrationContext } from './runner'

/**
 * 820, the embeddings cache carries the workspace of the row it points at (#8462). Number allocated in
 * `docs/migrations/reserved.md`: main assigned 820 to this issue, and 819 - offered for #8327's backfill -
 * was released unspent and stays unspent. Nothing else in flight carries either number.
 *
 * `embeddings` is `kind` + `ref_id` and nothing else, so a vector for a card in one workspace and a
 * vector for a card in another were the same shape of row: `POST /api/embeddings/index` accepted any
 * `refId` the body named and the `related` action answered any `refId` the body named, with nothing on
 * the row that could tell whose row it was about. A workspace's `refId` was therefore writable and
 * answerable from another workspace.
 *
 * One nullable column and its index. Nullable rather than `NOT NULL` because the install's own rows
 * carry null, which is the shape every tenancy column in this tree settled on (810, 816, 817).
 *
 * **The backfill reads the source row, and only the source row.** Eight of the twelve kinds point at a
 * table with a `workspace_id`: `notes`, `cards`, `lessons`, `highlights`, `sources`, `ideas`,
 * `palaces`, `goals`. For those the vector takes the workspace of the row it embeds, which is the fact
 * rather than a guess. The other four - `journal_entries`, `mindmaps`, `canvases`, `quick_captures` -
 * have no workspace column at all, so their vectors stay null: null there means the install's own
 * content, which is what those rows are, and it is not a missing answer. A vector whose source row is
 * gone also stays null; the reader drops those anyway because it re-checks the source row before
 * returning a hit, so a guessed workspace would only make a dead row look owned.
 *
 * Idempotent by shape: the column is added only when missing, the index is `IF NOT EXISTS`, and the
 * `UPDATE` matches only rows whose `workspace_id` is still null, so the second run finds nothing.
 */
const MIGRATION = 'embeddings-workspace'

/** kind → the source table and its workspace column, or null when the table has none. */
const SOURCES: ReadonlyArray<readonly [kind: string, table: string, column: string | null]> = [
  ['note', 'notes', 'workspace_id'],
  ['card', 'cards', 'workspace_id'],
  ['lesson', 'lessons', 'workspace_id'],
  ['highlight', 'highlights', 'workspace_id'],
  ['journal', 'journal_entries', null],
  ['source', 'sources', 'workspace_id'],
  ['idea', 'ideas', 'workspace_id'],
  ['mindmap', 'mindmaps', null],
  ['canvas', 'canvases', null],
  ['palace', 'palaces', 'workspace_id'],
  ['goal', 'goals', 'workspace_id'],
  ['capture', 'quick_captures', null],
]

export const embeddingsWorkspaceMigration: Migration = {
  id: 820,
  name: MIGRATION,
  up(ctx: MigrationContext) {
    if (!ctx.hasTable('embeddings')) return
    ctx.addColumn('embeddings', 'workspace_id', 'TEXT')
    ctx.createIndex('embeddings_workspace_kind_idx', 'embeddings', ['workspace_id', 'kind'])
    for (const [kind, table, column] of SOURCES) {
      if (!column) continue
      if (!ctx.hasTable(table) || !ctx.hasColumn(table, column)) continue
      // The correlated subquery is the source row's own value; the EXISTS is what keeps a vector
      // whose row is gone from being filled with null by a subquery that found nothing.
      ctx.raw.exec(
        `UPDATE "embeddings" SET "workspace_id" = (SELECT "${column}" FROM "${table}" WHERE "${table}"."id" = "embeddings"."ref_id")` +
          ` WHERE "kind" = '${kind}' AND "workspace_id" IS NULL` +
          ` AND EXISTS (SELECT 1 FROM "${table}" WHERE "${table}"."id" = "embeddings"."ref_id")`,
      )
    }
  },
}
