/**
 * 329, one time secrets (lane A8, spec 27.55 and 27.99, ENC-540 to ENC-549).
 *
 * The header of a one time secret: its read limit and count, its expiry, and when it was revoked or
 * last read. The content is opaque ciphertext, because the item key lives in the link fragment and the
 * service never sees it. Additive and idempotent.
 */
import type { Migration } from './runner'

export const oneTimeSecretsMigration: Migration = {
  id: 329,
  name: 'one-time-secrets',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "one_time_secrets" (
      "id" TEXT PRIMARY KEY,
      "owner_id" TEXT NOT NULL,
      "title" TEXT,
      "read_limit" TEXT NOT NULL,
      "read_count" INTEGER NOT NULL DEFAULT 0,
      "ciphertext" TEXT NOT NULL,
      "expires_at" INTEGER NOT NULL,
      "created_at" INTEGER NOT NULL,
      "revoked_at" INTEGER,
      "used_at" INTEGER,
      "last_read_at" INTEGER
    );`)
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "idx_one_time_secrets_owner" ON "one_time_secrets" ("owner_id");`,
    )
  },
}
