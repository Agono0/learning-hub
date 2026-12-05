import type { Migration } from './runner'

/**
 * 315, vault shred log (spec 27 ENC-039, ENC-067).
 *
 * One row per reset, wipe or account-delete run: the scope, when, the result and the step that failed.
 * It holds no key material and no item content. Device-local like 313, and it must survive a vault reset
 * so the person can see that a reset happened. Additive and idempotent.
 */
export const vaultShredLogMigration: Migration = {
  id: 315,
  name: 'vault-shred-log',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "vault_shred_log" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "scope" TEXT NOT NULL,
      "at" TEXT NOT NULL,
      "result" TEXT NOT NULL,
      "failed_step" TEXT
    );`)
    ctx.raw.exec(`CREATE INDEX IF NOT EXISTS "vault_shred_log_at_idx" ON "vault_shred_log" ("at");`)
  },
}
