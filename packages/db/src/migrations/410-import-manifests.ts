import type { Migration } from './runner'

/**
 * 410, import batch manifests (spec 25, PLAT-553 resume, PLAT-549 duplicates, PLAT-550 per-file errors).
 *
 * Lane L8d. One row per import batch. The manifest is a JSON document the core module owns
 * (`@learning-hub/core/platform-intake`): per-file name, size, status, content hash and failure code. It
 * survives an app restart so an interrupted batch resumes per file. File names live here and in the local
 * UI only, never in telemetry. `finished_at` is set once every file reached a final status.
 *
 * Device-local and on the sync skip list: a half-finished import on one device must never resume on another.
 * Additive and idempotent.
 */
export const importManifestsMigration: Migration = {
  id: 410,
  name: 'import-manifests',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "import_manifests" (
      "batch_id" TEXT PRIMARY KEY,
      "manifest" TEXT NOT NULL,
      "started_at" TEXT NOT NULL,
      "updated_at" TEXT NOT NULL,
      "finished_at" TEXT
    );`)
  },
}
