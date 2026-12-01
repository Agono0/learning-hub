import type { Migration } from './runner'

/**
 * 313, vault key records (encryption and private vault lane, spec 27 ENC-032, ENC-060).
 *
 * One row per wrapped copy of a vault's data key: method `passphrase` or `recovery`. The row holds
 * ciphertext and the KDF parameters it was written with, never the data key and never a secret. The
 * recovery row sits beside the passphrase row so either opens the vault. A row keeps its own iteration
 * count so an older row still opens (ENC-066).
 *
 * Device-local on purpose (ENC-051, ENC-058): on the sync skip list and the backup device-local list.
 * Additive and idempotent.
 */
export const vaultKeyRecordsMigration: Migration = {
  id: 313,
  name: 'vault-key-records',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "vault_key_records" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "vault_id" TEXT NOT NULL,
      "method" TEXT NOT NULL,
      "kdf" TEXT NOT NULL,
      "iterations" INTEGER NOT NULL,
      "cipher" TEXT NOT NULL,
      "salt" TEXT NOT NULL,
      "iv" TEXT NOT NULL,
      "wrapped" TEXT NOT NULL,
      "created_at" TEXT NOT NULL
    );`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "vault_key_records_vault_method_uq" ON "vault_key_records" ("vault_id", "method");`,
    )
  },
}
