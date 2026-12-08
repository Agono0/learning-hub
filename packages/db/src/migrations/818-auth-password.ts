import type { Migration, MigrationContext } from './runner'

/**
 * 818, a password on the account, so a step-up proof can be verified (#8506, #3127). Number
 * allocated in `docs/migrations/reserved.md`.
 *
 * Every money write now asks the step-up gate first, and the gate is a lookup: it allows an action
 * only when a proof row for that session and that action is less than five minutes old. A proof row
 * may only be written after something checked a credential, and until this table existed nothing in
 * the tree held one: no password hash, no passkey public key, no second-factor secret. So the gate
 * refused every caller, the owner included, and hand-settling an invoice stopped working.
 *
 * One row per actor, keyed by `actor_id`. The salt is per row and never reused, the hash is the
 * scrypt output, and `params` records the cost the hash was made with (`scrypt$N$r$p$keylen`), so a
 * later change of cost can verify the old rows and re-hash on the next successful sign-in instead of
 * locking everyone out. Nothing here is derived from anything else on the row: no pepper, no shared
 * secret, nothing to rotate.
 *
 * No backfill: a row exists only once someone sets a password, and the absence of a row is the
 * honest state "no password yet", which the route answers with `stepup.password_not_set` and the
 * CLI is the way out of. Additive and idempotent by shape.
 */
export const authPasswordMigration: Migration = {
  id: 818,
  name: 'auth-password',
  up(ctx: MigrationContext) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "auth_passwords" (
      "actor_id" TEXT PRIMARY KEY NOT NULL,
      "salt" TEXT NOT NULL,
      "hash" TEXT NOT NULL,
      "params" TEXT NOT NULL,
      "created_at" TEXT NOT NULL,
      "updated_at" TEXT NOT NULL
    );`)
  },
}
