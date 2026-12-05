/**
 * 106, export bundles (lane L7, spec 15.84 SCX-002).
 *
 * One row per workspace export bundle (roster CSV, audit CSV, manifest, zipped). `bytes_b64`
 * holds the zip until the download expires, then it is cleared and the row stays as a record
 * (`expired_at`). `pinned` exempts a row from list rotation, never from expiry. Additive,
 * device-local, idempotent.
 */
import type { Migration } from './runner'

export const exportBundlesMigration: Migration = {
  id: 106,
  name: 'export-bundles',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "export_bundles" (
      "id" TEXT PRIMARY KEY,
      "workspace_id" TEXT NOT NULL,
      "created_by" TEXT NOT NULL,
      "kind" TEXT NOT NULL,
      "created_at" INTEGER NOT NULL,
      "expires_at" INTEGER NOT NULL,
      "expired_at" INTEGER,
      "pinned" INTEGER NOT NULL DEFAULT 0,
      "size_bytes" INTEGER NOT NULL,
      "manifest" TEXT NOT NULL,
      "bytes_b64" TEXT
    );`)
    ctx.createIndex('export_bundles_workspace_idx', 'export_bundles', [
      'workspace_id',
      'created_at',
    ])
  },
}
