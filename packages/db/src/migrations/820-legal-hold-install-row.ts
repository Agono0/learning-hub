import type { Migration, MigrationContext } from './runner'

/**
 * 820, a legal hold that can name the install (#6371). Number allocated in `docs/migrations/reserved.md`.
 *
 * `workspace_legal_holds` was keyed on `workspace_id`, so the only hold it could carry was one on a
 * workspace. #6371's ruling is that a hold names either a workspace or the install itself, and the
 * install is spelled NULL everywhere else in this tree (#8304), which a primary key cannot carry.
 * The row therefore takes a surrogate `id` and `workspace_id` becomes nullable, NULL meaning the
 * install.
 *
 * Two facts are constraints rather than conventions:
 *
 * - one hold per workspace: `workspace_legal_holds_workspace_uq`, declared in the workspace schema
 *   (`schema/26-workspace-tenancy-and-admin-bundle-9-slice-9.ts`) and created by `ensureSchema` on
 *   every open;
 * - at most one install row: the partial unique index over the constant `1` below. It is written
 *   here and not in the schema because `createIndexSql` in `schema-ddl.ts` maps an index's columns to
 *   column names, and a constant has no name to map. It is created unconditionally rather than only
 *   when the table is rebuilt, because a fresh database already has the new shape from `schema.ts`
 *   and takes the rebuild branch as a no-op - a migration runs on every open, so this is where both
 *   paths get the index.
 *
 * SQLite cannot drop a primary key, so the table is rebuilt: the new shape is created beside it,
 * every row is copied with a fresh `id` from `randomblob` (no existing row recorded an id it would
 * have had), the old table is dropped and the copy renamed into its place. Nothing in the tree
 * references this table - no foreign key, index, trigger or view names it - so the rebuild has
 * nothing to recreate. `foreignKeysOff` is declared anyway, because a rebuild of a table that
 * children do point at must not cascade into them and the next rebuild of this table should not
 * have to work out which kind it is.
 *
 * No backfill of `workspace_id`: every existing row already names a workspace and keeps it, and no
 * row becomes the install's by guess. Idempotent by shape: the rebuild runs only while the table
 * still has no `id` column.
 */
export const legalHoldInstallRowMigration: Migration = {
  id: 820,
  name: 'legal-hold-install-row',
  foreignKeysOff: true,
  up(ctx: MigrationContext) {
    if (ctx.hasTable('workspace_legal_holds') && !ctx.hasColumn('workspace_legal_holds', 'id')) {
      ctx.raw.exec(`
        CREATE TABLE "workspace_legal_holds_new" (
          "id" TEXT PRIMARY KEY NOT NULL,
          "workspace_id" TEXT,
          "authority_ref" TEXT NOT NULL,
          "ends_at_ms" INTEGER,
          "open_ended" INTEGER NOT NULL DEFAULT false,
          "since_ms" INTEGER NOT NULL,
          "set_by" TEXT NOT NULL,
          FOREIGN KEY ("workspace_id") REFERENCES "workspaces"("id")
        );
        INSERT INTO "workspace_legal_holds_new" (
          "id", "workspace_id", "authority_ref", "ends_at_ms", "open_ended", "since_ms", "set_by"
        )
        SELECT lower(hex(randomblob(16))), "workspace_id", "authority_ref", "ends_at_ms",
               "open_ended", "since_ms", "set_by"
        FROM "workspace_legal_holds";
        DROP TABLE "workspace_legal_holds";
        ALTER TABLE "workspace_legal_holds_new" RENAME TO "workspace_legal_holds";
      `)
    }
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "workspace_legal_holds_install_uq" ` +
        `ON "workspace_legal_holds" ((1)) WHERE "workspace_id" IS NULL;`,
    )
  },
}
