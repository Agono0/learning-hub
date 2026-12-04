/**
 * 622, the epoch on the content itself (spec 27 ENC-294).
 *
 * 616 gave a wrap an epoch, so a removal could delete one person's wraps and move everyone else's.
 * Nothing recorded which epoch a piece of content was written under, so "a wrap from an older epoch
 * cannot open it" was a rule with nothing to act on: `workspace_key_wraps.epoch` was the only epoch in
 * the tree. This adds the other half, `vault_epoch`, to the tables that hold sealed workspace content.
 *
 * ## Why triggers and not each writer
 *
 * The content writers (pages, blocks, canvases, files) live in repos this change does not own, and a
 * column that only some writers fill is a column that lies: a page saved by one path would carry an
 * epoch and the same page saved by another would not. A trigger stamps every insert and every rewrite
 * of the content columns, whichever code path makes it, so the number is produced once and cannot be
 * forgotten. A writer that names an epoch itself is left alone (`WHEN NEW.vault_epoch = 1`), so an
 * import or a restore that knows better can still say so.
 *
 * ## What it does not claim
 *
 * Rows written before this migration keep the column default, epoch 1, because their true epoch was
 * never recorded and inventing the current one would be a false statement about when they were
 * written. That is the safe direction for the model's own limit: content a person could already read
 * stays readable to them, and the screen says so in those words.
 *
 * `workspace_file_blobs` is deliberately left out: a blob is content-addressed and shared between
 * workspaces, so a per-workspace epoch on it would be wrong. `workspace_files` is the workspace's own
 * row and carries the epoch instead.
 *
 * Additive and idempotent: a column is added only when missing, a trigger only when absent.
 */
import type { Migration } from './runner'

interface ContentTable {
  table: string
  /** Which workspace a row belongs to, as SQL that may use `NEW` (triggers) or the table name. */
  workspaceForNew: string
  /** The columns that hold the content: a rewrite of any of them is new content. */
  contentColumns: readonly string[]
  /** How the trigger's own UPDATE finds the row it just saw. */
  rowKey: string
}

const CONTENT_TABLES: readonly ContentTable[] = [
  {
    table: 'workspace_page_bodies',
    workspaceForNew: `(SELECT p."workspace_id" FROM "workspace_pages" p WHERE p."id" = NEW."page_id")`,
    contentColumns: ['blocks', 'legacy_content'],
    rowKey: `"page_id" = NEW."page_id"`,
  },
  {
    table: 'workspace_blocks',
    workspaceForNew: `(SELECT p."workspace_id" FROM "workspace_pages" p WHERE p."id" = NEW."page_id")`,
    contentColumns: ['props', 'text'],
    rowKey: `"page_id" = NEW."page_id" AND "id" = NEW."id"`,
  },
  {
    table: 'workspace_canvases',
    workspaceForNew: `NEW."workspace_id"`,
    contentColumns: ['doc'],
    rowKey: `"id" = NEW."id"`,
  },
  {
    table: 'workspace_files',
    workspaceForNew: `NEW."workspace_id"`,
    contentColumns: [],
    rowKey: `"id" = NEW."id"`,
  },
]

/** The epoch in force for the row's workspace, or the first epoch when the workspace has none. */
const epochOf = (workspace: string): string =>
  `COALESCE((SELECT MAX(e."epoch") FROM "workspace_vault_epochs" e WHERE e."workspace_id" = ${workspace}), 1)`

export const vaultContentEpochMigration: Migration = {
  id: 622,
  name: 'vault-content-epoch',
  up(ctx) {
    for (const content of CONTENT_TABLES) {
      if (!ctx.hasTable(content.table)) continue
      ctx.addColumn(content.table, 'vault_epoch', 'INTEGER NOT NULL DEFAULT 1')
      const stamp = (workspace: string) =>
        `UPDATE "${content.table}" SET "vault_epoch" = ${epochOf(workspace)} WHERE ${content.rowKey};`
      ctx.raw.exec(`CREATE TRIGGER IF NOT EXISTS "${content.table}_vault_epoch_ins"
        AFTER INSERT ON "${content.table}"
        FOR EACH ROW
        WHEN NEW."vault_epoch" = 1
        BEGIN
          ${stamp(content.workspaceForNew)}
        END;`)
      if (content.contentColumns.length > 0) {
        const columns = content.contentColumns.map((column) => `"${column}"`).join(', ')
        // A rewrite is content written now, so the row moves to the epoch in force. The guard is
        // "the writer did not name an epoch": a restore that sets one keeps its own answer, and a
        // rewrite that leaves the column alone (which is every ordinary save) is stamped.
        ctx.raw.exec(`CREATE TRIGGER IF NOT EXISTS "${content.table}_vault_epoch_upd"
          AFTER UPDATE OF ${columns} ON "${content.table}"
          FOR EACH ROW
          WHEN NEW."vault_epoch" = OLD."vault_epoch"
          BEGIN
            ${stamp(content.workspaceForNew)}
          END;`)
      }
    }
  },
}
