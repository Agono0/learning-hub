/**
 * 040, notes import jobs (bundle 9, spec folder 15.6).
 *
 * Three additive tables: `import_jobs` (a dry-run report and its lifecycle),
 * `import_mappings` (a named, reusable mapping) and `imported_objects` (where
 * every imported row came from). Fresh databases get them from `schema.ts`;
 * this migration brings an existing database up without touching a single row
 * of user data, so it is reversible in the only sense that matters here:
 * dropping the three tables loses no note, only import history.
 *
 * Device-local by design (see sync.ts SKIP_TABLES): a job id or a source path
 * from another device is meaningless on this one.
 */
import type { Migration } from './runner'

export const notesImportMigration: Migration = {
  id: 40,
  name: 'notes-import',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "import_jobs" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "source" TEXT NOT NULL,
      "status" TEXT NOT NULL DEFAULT 'dry_run',
      "fingerprint" TEXT NOT NULL,
      "file_name" TEXT,
      "report" TEXT,
      "mapping" TEXT,
      "payload" TEXT,
      "counts" TEXT,
      "requested_by" TEXT NOT NULL DEFAULT 'local',
      "created_at" TEXT NOT NULL,
      "confirmed_at" TEXT,
      "completed_at" TEXT,
      "rolled_back_at" TEXT,
      "failed_reason" TEXT
    );`)
    ctx.createIndex('import_jobs_status_idx', 'import_jobs', ['status'])

    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "import_mappings" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "name" TEXT NOT NULL,
      "source_kind" TEXT NOT NULL,
      "source_shape" TEXT NOT NULL,
      "mapping" TEXT NOT NULL,
      "created_at" TEXT NOT NULL,
      "updated_at" TEXT NOT NULL
    );`)
    ctx.createIndex('import_mappings_name_idx', 'import_mappings', ['name'], { unique: true })

    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "imported_objects" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "job_id" INTEGER NOT NULL,
      "object_type" TEXT NOT NULL,
      "object_id" INTEGER NOT NULL,
      "source_kind" TEXT NOT NULL,
      "source_key" TEXT NOT NULL,
      "imported_at" TEXT NOT NULL
    );`)
    ctx.createIndex('imported_objects_job_idx', 'imported_objects', ['job_id'])
    ctx.createIndex('imported_objects_source_idx', 'imported_objects', [
      'source_kind',
      'source_key',
    ])
  },
}
