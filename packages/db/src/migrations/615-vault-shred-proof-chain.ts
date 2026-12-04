/**
 * 615, an erase record that can be checked (spec 27 ENC-1210, ENC-1204).
 *
 * The shred log recorded that a run happened and how it ended, which is a sentence rather than
 * proof. Three columns make the row checkable: `steps` is the plan that ran in order with the rows
 * each step changed, `digest` is the hash of those fields, and `prev_digest` links the row to the one
 * before it. A row that is edited afterwards no longer matches its digest, and every later row stops
 * linking, so the history cannot be rewritten without the check saying so.
 *
 * `at` and the vault columns are already on the row, so nothing here rewrites them. Additive,
 * guarded, idempotent: a database that never ran 315 has no table to alter and is left alone.
 */
import type { Migration } from './runner'

export const vaultShredProofChainMigration: Migration = {
  id: 615,
  name: 'vault-shred-proof-chain',
  up(ctx) {
    const table = ctx.raw
      .prepare(`SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'vault_shred_log'`)
      .get() as { name?: string } | undefined
    if (!table) return
    const cols = ctx.raw.prepare(`PRAGMA table_info("vault_shred_log")`).all() as Array<{
      name: string
    }>
    const add = (column: string) => {
      if (!cols.some((existing) => existing.name === column)) {
        ctx.raw.exec(`ALTER TABLE "vault_shred_log" ADD COLUMN "${column}" text`)
      }
    }
    // The plan that ran, in order: [{"kind":"key","name":"…","rows":2}, …].
    add('steps')
    // sha256 over the row's own fields and the previous row's digest.
    add('digest')
    // The digest of the row before this one, or the chain's first value.
    add('prev_digest')
  },
}
