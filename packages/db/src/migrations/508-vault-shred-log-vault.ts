/**
 * 508, which vault an erase destroyed (spec 27 ENC-067, ENC-1204). The number comes from the map
 * keeper's reserved table, not from scanning the tree: main's highest is 503, 504 to 507 are
 * recorded as taken on #1372, and 508 is the next free. It was briefly written as 498, which is
 * long since used; the rename is recorded in the commit that carried it.
 *
 * The shred log recorded the scope kind only, so a row could not say what it destroyed. `vault_id`
 * is the key ring's own id; `vault_name` is the name the person saw at the time, kept as a
 * snapshot so a later rename cannot rewrite the history of a destructive action. Additive,
 * guarded, idempotent.
 */
import type { Migration } from './runner'

export const vaultShredLogVaultMigration: Migration = {
  id: 508,
  name: 'vault-shred-log-vault',
  up(ctx) {
    const table = ctx.raw
      .prepare(`SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'vault_shred_log'`)
      .get() as { name?: string } | undefined
    if (!table) return
    const cols = ctx.raw.prepare(`PRAGMA table_info("vault_shred_log")`).all() as Array<{
      name: string
    }>
    if (!cols.some((column) => column.name === 'vault_id')) {
      ctx.raw.exec(`ALTER TABLE "vault_shred_log" ADD COLUMN "vault_id" text`)
    }
    if (!cols.some((column) => column.name === 'vault_name')) {
      ctx.raw.exec(`ALTER TABLE "vault_shred_log" ADD COLUMN "vault_name" text`)
    }
  },
}
