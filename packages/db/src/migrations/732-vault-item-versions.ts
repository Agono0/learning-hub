import type { Migration } from './runner'

/**
 * 732, the versions a private vault item keeps (spec 27.39 ENC-380).
 *
 * One row per saved version: the whole body sealed under a content key of its own, that key
 * wrapped by the item key, and the metadata a version list is allowed to show. Nothing here is a
 * plaintext field, a preview or an exact plaintext length; `bytes` is the stored ciphertext length
 * the storage view reports (ENC-387), and `fingerprint` is a keyed hash of the plaintext so the
 * same content is not stored twice (ENC-380 rule 4).
 *
 * Additive and idempotent: a database built from `schema.ts` already has the table, and the two
 * indexes are created only if they are missing. No existing table changes shape.
 */
export const vaultItemVersionsMigration: Migration = {
  id: 732,
  name: 'vault-item-versions',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS vault_item_versions (
        id TEXT PRIMARY KEY,
        workspace_id TEXT NOT NULL,
        vault_id TEXT NOT NULL,
        item_id TEXT NOT NULL,
        version INTEGER NOT NULL,
        saved_at INTEGER NOT NULL,
        author_name TEXT,
        author_unverified INTEGER NOT NULL DEFAULT 0,
        pinned INTEGER NOT NULL DEFAULT 0,
        restored_from INTEGER,
        fingerprint TEXT NOT NULL,
        bytes INTEGER NOT NULL,
        iv TEXT NOT NULL,
        ciphertext TEXT NOT NULL,
        wrapped_key_iv TEXT NOT NULL,
        wrapped_key TEXT NOT NULL
      );
      CREATE UNIQUE INDEX IF NOT EXISTS vault_item_versions_item_version_uq
        ON vault_item_versions (item_id, version);
      CREATE INDEX IF NOT EXISTS vault_item_versions_ws_item_idx
        ON vault_item_versions (workspace_id, item_id, saved_at);
    `)
  },
}
