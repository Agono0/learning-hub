/** Split from schema.ts — vault item versions (spec 27.39 ENC-380, migration 717) */

import { sqliteTable as table, index, integer, text, uniqueIndex } from 'drizzle-orm/sqlite-core'

/**
 * One saved version of a private vault item (spec 27.39 ENC-380, migration 717).
 *
 * A version is a whole body sealed under its own content key, and that content key is wrapped by
 * the item key (`packages/core/src/private-vault/versions.ts`). Every column below is either a
 * count, a time, a name from the version's signature or ciphertext: no field value, no preview and
 * no plaintext length is stored here, which is what lets a version list be metadata only
 * (ENC-384). Device-local like the other vault tables: no secret leaves the device.
 */
export const vaultItemVersions = table(
  'vault_item_versions',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    vaultId: text('vault_id').notNull(),
    itemId: text('item_id').notNull(),
    version: integer('version').notNull(),
    savedAt: integer('saved_at').notNull(),
    /** The name the version's signature carried, or null when it carried none (ENC-1081). */
    authorName: text('author_name'),
    /** 1 when the signature did not verify. The version is kept and flagged. */
    authorUnverified: integer('author_unverified').notNull().default(0),
    /** 1 when the person pinned it: a pinned version is never dropped by the count (ENC-1079). */
    pinned: integer('pinned').notNull().default(0),
    /** The version a restore copied, else null (ENC-383 rule 3). */
    restoredFrom: integer('restored_from'),
    /** The keyed fingerprint of the plaintext, so identical content is stored once (ENC-380). */
    fingerprint: text('fingerprint').notNull(),
    /** The stored ciphertext length, which is what the storage view reports (ENC-387). */
    bytes: integer('bytes').notNull(),
    iv: text('iv').notNull(),
    ciphertext: text('ciphertext').notNull(),
    wrappedKeyIv: text('wrapped_key_iv').notNull(),
    wrappedKey: text('wrapped_key').notNull(),
  },
  (t) => [
    uniqueIndex('vault_item_versions_item_version_uq').on(t.itemId, t.version),
    index('vault_item_versions_ws_item_idx').on(t.workspaceId, t.itemId, t.savedAt),
  ],
)
export type VaultItemVersionRow = typeof vaultItemVersions.$inferSelect
