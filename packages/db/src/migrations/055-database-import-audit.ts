/**
 * 055, database import runs and export audit (bundle 10, DBS-314 and DBS-177).
 *
 * Two additive tables, both device-local (sync.ts SKIP_TABLES): a run id from
 * one device means nothing on another, and an audit row describes an export
 * that happened on THIS device.
 *  - `database_import_runs` records what one import created: the row ids, the
 *    property ids and the select options it added, whether it created the whole
 *    database, and the timestamp stamped on its rows. Rollback removes exactly
 *    those (DBS-314). Rows are compared with that stamp to detect later edits.
 *  - `database_export_audit` records one row per export: database, format, row
 *    count and time (DBS-177 rule 3).
 *
 * Numbering note: 055 follows 054 (#264 era main). Renumber at merge if main
 * took 055 first.
 */
import type { Migration } from './runner'

export const databaseImportAuditMigration: Migration = {
  id: 55,
  name: 'database-import-audit',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "database_import_runs" (
      "id" TEXT PRIMARY KEY NOT NULL,
      "database_id" TEXT NOT NULL,
      "workspace_id" TEXT NOT NULL,
      "source" TEXT NOT NULL,
      "created_database" INTEGER NOT NULL DEFAULT 0,
      "row_ids" TEXT NOT NULL,
      "property_ids" TEXT NOT NULL,
      "options" TEXT NOT NULL,
      "stamp" INTEGER NOT NULL,
      "created_at" INTEGER NOT NULL,
      "rolled_back_at" INTEGER
    )`)
    ctx.createIndex('database_import_runs_db_idx', 'database_import_runs', [
      'database_id',
      'created_at',
    ])
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "database_export_audit" (
      "id" TEXT PRIMARY KEY NOT NULL,
      "database_id" TEXT NOT NULL,
      "workspace_id" TEXT NOT NULL,
      "format" TEXT NOT NULL,
      "row_count" INTEGER NOT NULL,
      "created_at" INTEGER NOT NULL
    )`)
    ctx.createIndex('database_export_audit_db_idx', 'database_export_audit', [
      'database_id',
      'created_at',
    ])
  },
}
