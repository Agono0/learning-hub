/**
 * 093, the health marks a person keeps (spec 27.129, ENC-1229 rule 5).
 *
 * One additive table, `vault_health_marks`: a group of items that share a secret and that the person
 * said they accept, so the check stops listing it. The group key is the sorted item ids, and no
 * value, hash or hint of one is stored here (ENC-1228 rule 4).
 *
 * Number from this lane's block (088 to 093). Fresh databases get the table from `schema.ts`.
 */
import type { Migration } from './runner'

export const vaultHealthMarksMigration: Migration = {
  id: 93,
  name: 'vault-health-marks',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "vault_health_marks" (
      "id" TEXT PRIMARY KEY,
      "workspace_id" TEXT NOT NULL,
      "group_key" TEXT NOT NULL,
      "item_ids" TEXT NOT NULL,
      "accepted_at" TEXT NOT NULL
    );`)
    ctx.createIndex('vault_health_marks_ws_idx', 'vault_health_marks', [
      'workspace_id',
      'group_key',
    ])
  },
}
