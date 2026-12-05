import type { Migration } from './runner'

/**
 * 314, vault security settings (spec 27 ENC-055, ENC-060, ENC-066).
 *
 * A singleton row (id is always 1) of device-local security state: the at-rest mode and its KDF parameters
 * and password check (never the key), the at-rest rewrite job cursor, whether the recovery key was
 * confirmed, and the app version the KDF upgrade was last offered for. Device-local like 313.
 * Additive and idempotent.
 */
export const vaultSecuritySettingsMigration: Migration = {
  id: 314,
  name: 'vault-security-settings',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "vault_security_settings" (
      "id" INTEGER PRIMARY KEY CHECK ("id" = 1),
      "at_rest" TEXT NOT NULL DEFAULT 'off',
      "at_rest_params" TEXT,
      "at_rest_job_kind" TEXT,
      "at_rest_job_state" TEXT NOT NULL DEFAULT 'idle',
      "at_rest_job_cursor" INTEGER NOT NULL DEFAULT 0,
      "at_rest_job_total" INTEGER NOT NULL DEFAULT 0,
      "recovery_confirmed" INTEGER NOT NULL DEFAULT 0,
      "upgrade_offered_version" TEXT,
      "updated_at" TEXT NOT NULL
    );`)
  },
}
