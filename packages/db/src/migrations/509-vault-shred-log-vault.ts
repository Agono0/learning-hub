/**
 * 509, which vault an erase destroyed (spec 27 ENC-067, ENC-1204).
 *
 * The number is read from docs/migrations/reserved.md, which main carries and which lanes read
 * rather than write. This file first carried 498, then 508; both were taken by the time the branch
 * reached the queue (498 resolved to chain B's table, 508 to slice 4's no_copy column), so each
 * move is its own commit saying what moved and why.
 *
 * The shred log recorded the scope kind only, so a row could not say what it destroyed. `vault_id`
 * is the key ring's own id; `vault_name` is the name the person saw at the time, kept as a
 * snapshot so a later rename cannot rewrite the history of a destructive action. Additive,
 * guarded, idempotent.
 */
import type { Migration } from './runner'

export const vaultShredLogVaultMigration: Migration = {
  id: 509,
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
