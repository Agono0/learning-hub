/**
 * 063, vault attachments, canvases and vault import runs (PR D, Obsidian-grade notes).
 *
 * Reserved number: 063 was assigned to this change. Additive; no existing table
 * is altered and nothing reads these tables until a user uploads a file, draws a
 * canvas or imports a vault.
 *
 *   workspace_file_blobs  bytes by content hash, so the same file attached twice is
 *                         stored once. Bytes are base64 text because the schema has
 *                         no blob column type (same choice as form_upload_blobs).
 *   workspace_files       one row per attachment a workspace holds: name, type and
 *                         size, pointing at a blob. Soft deleted with `deleted_at`.
 *   workspace_canvases    one JSON Canvas document per row, in the app's own model
 *                         (page cards hold page ids, not paths). Soft deleted.
 *   vault_import_runs     what one vault import created, so Undo can remove exactly
 *                         that. `stamp` is the time given to the imported rows.
 *
 * All four tables are device-local (sync.ts SKIP_TABLES), like the page projection
 * they belong to.
 */
import type { Migration } from './runner'

export const vaultFilesCanvasesMigration: Migration = {
  id: 63,
  name: 'vault-files-canvases',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "workspace_file_blobs" (
      "hash" TEXT PRIMARY KEY,
      "bytes" INTEGER NOT NULL,
      "data_base64" TEXT NOT NULL,
      "created_at" INTEGER NOT NULL
    );`)
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "workspace_files" (
      "id" TEXT PRIMARY KEY,
      "workspace_id" TEXT NOT NULL REFERENCES "page_workspaces"("id"),
      "name" TEXT NOT NULL,
      "mime" TEXT NOT NULL,
      "bytes" INTEGER NOT NULL,
      "hash" TEXT NOT NULL REFERENCES "workspace_file_blobs"("hash"),
      "created_at" INTEGER NOT NULL,
      "deleted_at" INTEGER
    );`)
    ctx.createIndex('workspace_files_workspace_idx', 'workspace_files', [
      'workspace_id',
      'deleted_at',
    ])
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "workspace_canvases" (
      "id" TEXT PRIMARY KEY,
      "workspace_id" TEXT NOT NULL REFERENCES "page_workspaces"("id"),
      "title" TEXT NOT NULL,
      "doc" TEXT NOT NULL,
      "created_at" INTEGER NOT NULL,
      "updated_at" INTEGER NOT NULL,
      "deleted_at" INTEGER
    );`)
    ctx.createIndex('workspace_canvases_workspace_idx', 'workspace_canvases', [
      'workspace_id',
      'deleted_at',
    ])
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "vault_import_runs" (
      "id" TEXT PRIMARY KEY,
      "workspace_id" TEXT NOT NULL REFERENCES "page_workspaces"("id"),
      "page_ids" TEXT NOT NULL,
      "file_ids" TEXT NOT NULL,
      "canvas_ids" TEXT NOT NULL,
      "overwritten_ids" TEXT NOT NULL,
      "summary" TEXT NOT NULL,
      "stamp" INTEGER NOT NULL,
      "created_at" INTEGER NOT NULL,
      "undone_at" INTEGER
    );`)
  },
}
