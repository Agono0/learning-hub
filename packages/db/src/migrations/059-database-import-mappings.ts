/**
 * 059, import mapping memory (bundle 10, spec 03 file 22, DBS-312).
 *
 * One row per (database, source signature): the last column-to-property
 * mapping used for an import with those column names. The mapping is JSON
 * with the property name and type at save time, so a later change to the
 * database is detected instead of mis-filing data. Additive; nothing reads
 * it until an import runs.
 */
import type { Migration } from './runner'

export const databaseImportMappingsMigration: Migration = {
  id: 59,
  name: 'database-import-mappings',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "database_import_mappings" (
      "database_id" TEXT NOT NULL,
      "workspace_id" TEXT NOT NULL,
      "signature" TEXT NOT NULL,
      "columns" TEXT NOT NULL,
      "updated_at" INTEGER NOT NULL,
      PRIMARY KEY ("database_id", "signature")
    )`)
  },
}
