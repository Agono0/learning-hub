/**
 * 498, which vault an erase destroyed (spec 27 ENC-067, ENC-1204). Number reserved by the map
 * keeper's table, not picked by scanning the tree: 495 is slice 8, 496 is #697 and 497 is chain B.
 *
 * The shred log recorded the scope kind only, so a row could not say what it destroyed. `vault_id`
 * is the key ring's own id; `vault_name` is the name the person saw at the time, kept as a
 * snapshot so a later rename cannot rewrite the history of a destructive action. Additive,
 * guarded, idempotent.
 */
import type { Migration } from './runner'

export const vaultShredLogVaultMigration: Migration = {
  id: 498,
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
