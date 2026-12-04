/**
 * 616, the workspace vault epoch and the wraps it retires (spec 27 ENC-294).
 *
 * Removing a person from a workspace did not revoke their vault access: their key wrap stayed, so
 * anything written afterwards was still readable to them. Two tables fix that without re-encrypting
 * anything. `workspace_vault_epochs` is the history of epoch bumps, one row per bump, and the highest
 * row is the epoch in force. `workspace_key_wraps` holds one wrapped key per custodian and device with
 * the epoch it was made under, so a removal can delete one person's wraps inside the same transaction
 * as the removal and everyone else can be moved onto the new epoch.
 *
 * Content written under a new epoch cannot be opened by a wrap from an older one, which is the whole
 * point: the removed person keeps what they could already read and loses what came after. Rotating the
 * workspace key itself is a separate, approved decision and is not this migration.
 *
 * Additive and idempotent: both tables are created only if they are missing.
 */
import type { Migration } from './runner'

export const workspaceVaultEpochMigration: Migration = {
  id: 616,
  name: 'workspace-vault-epoch',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "workspace_vault_epochs" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "workspace_id" TEXT NOT NULL,
      "epoch" INTEGER NOT NULL,
      "previous_epoch" INTEGER,
      "reason" TEXT NOT NULL,
      "actor_id" TEXT NOT NULL,
      "subject_id" TEXT,
      "at" TEXT NOT NULL
    );`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "workspace_vault_epochs_ws_epoch_uq" ON "workspace_vault_epochs" ("workspace_id", "epoch");`,
    )
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "workspace_key_wraps" (
      "id" TEXT PRIMARY KEY,
      "workspace_id" TEXT NOT NULL,
      "custodian_id" TEXT NOT NULL,
      "device_id" TEXT NOT NULL,
      "epoch" INTEGER NOT NULL,
      "wrapped" TEXT NOT NULL,
      "pending" INTEGER NOT NULL DEFAULT 0,
      "created_at" TEXT NOT NULL
    );`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "workspace_key_wraps_uq" ON "workspace_key_wraps" ("workspace_id", "custodian_id", "device_id", "epoch");`,
    )
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "workspace_key_wraps_ws_custodian_idx" ON "workspace_key_wraps" ("workspace_id", "custodian_id");`,
    )
  },
}
