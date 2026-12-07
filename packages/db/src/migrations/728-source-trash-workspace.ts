import type { Migration } from './runner'

/**
 * 728, the workspace a trashed reading source belonged to.
 *
 * Today the workspace survives only inside `source_trash.snapshot_json`, so scoping by
 * `snapshot.source.workspaceId` is a read of a JSON field: unindexed, and not guaranteed to be
 * present at all, because a snapshot written before 716 has no such key. That is the whole reason
 * this column exists - the same value, stored where a query can filter on it.
 *
 * Additive and idempotent. The default is the install's own workspace, the value every other
 * workspace_id column uses. The backfill reads the value out of the snapshot where the snapshot
 * carries one, so an entry trashed inside a workspace keeps that workspace instead of collapsing to
 * 'local'. The snapshot holds raw rows, so the key is the column name, `workspace_id`. A database
 * with no `source_trash` table is left alone.
 */
export const sourceTrashWorkspaceMigration: Migration = {
  id: 728,
  name: 'source-trash-workspace',
  up(ctx) {
    const added = ctx.addColumn('source_trash', 'workspace_id', "TEXT NOT NULL DEFAULT 'local'")
    if (added) {
      ctx.raw.exec(
        `UPDATE "source_trash" SET "workspace_id" = COALESCE(json_extract("snapshot_json", '$.source.workspace_id'), 'local') WHERE "workspace_id" = 'local';`,
      )
    }
    ctx.createIndex('source_trash_workspace_idx', 'source_trash', ['workspace_id'])
  },
}
