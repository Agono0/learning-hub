import type { Migration, MigrationContext } from './runner'

/**
 * 772, the purge ledger (#6092).
 *
 * A purge leaves no marker a restore can honour: the page row, its dependents and its trash entry are
 * gone, and the only trace is the `page.purged` event, which a restore does not read. So a Full
 * Replace of a backup taken before the purge puts the page back, and a vault import of a bundle that
 * still holds it does the same.
 *
 * This migration creates the table that outlives the page on purpose. It holds no rows of its own:
 * `purgeStoredPageOperations` writes a row in the transaction that removes the page, so the marker
 * and the removal are never half done, and `restore-purges.ts` reads it back after a Full Replace.
 *
 * The client runs `ensureSchemaTables` from `schema.ts` before this registry, so on a fresh database
 * the table already exists and the CREATE here is a no-op. It is written anyway because a database
 * opened by an older client reaches this file with no table at all, and a migration that only works
 * on the other path is the kind of hole this ledger exists to close.
 */
const MIGRATION = 'page-purge-ledger'

export const pagePurgeLedgerMigration: Migration = {
  id: 772,
  name: MIGRATION,
  up(ctx: MigrationContext) {
    if (ctx.hasTable('page_purges')) return
    ctx.raw.exec(`CREATE TABLE "page_purges" (
      "workspace_id" TEXT NOT NULL,
      "page_id" TEXT NOT NULL,
      "title" TEXT,
      "operation_id" TEXT,
      "purged_at" TEXT NOT NULL,
      PRIMARY KEY ("workspace_id", "page_id")
    );`)
  },
}
