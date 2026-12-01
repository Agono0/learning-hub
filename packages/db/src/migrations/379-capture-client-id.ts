import type { Migration } from './runner'

/**
 * 379, capture client id (capture surfaces lane L6c, spec 17.65 SWK-002).
 *
 * Adds a nullable `client_id` to the synced `quick_captures` table plus a plain (not unique) index
 * on it. The offline outbox sends the same client id on every try, and the capture route looks it up
 * before inserting, so a retry after a crash mid send stores the capture once. The index is not
 * unique on purpose: this table is merged row by row from other devices and a unique key could fail
 * a whole merge. Nullable with no default, so older rows and older devices are unaffected.
 * Additive and idempotent.
 */
export const captureClientIdMigration: Migration = {
  id: 379,
  name: 'capture-client-id',
  up(ctx) {
    ctx.addColumn('quick_captures', 'client_id', 'TEXT')
    ctx.raw.exec(
      'CREATE INDEX IF NOT EXISTS "quick_captures_client_idx" ON "quick_captures" ("client_id");',
    )
  },
}
