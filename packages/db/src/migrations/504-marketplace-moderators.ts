/**
 * 504, the marketplace moderator allowlist (spec 07.03 MKT-202, workspace rule 11).
 *
 * Moderation is granted by a row and never by a role, so this table is the whole grant mechanism.
 * It is empty on every existing database after this migration: nobody could moderate before, and
 * nobody can until a row is written. Additive, guarded, idempotent.
 *
 * 504 because 503 went to the lesson-progress fix and docs/migrations/reserved.md hands out nothing
 * above it yet.
 */
import type { Migration } from './runner'

export const marketplaceModeratorsMigration: Migration = {
  id: 504,
  name: 'marketplace-moderators',
  up(ctx) {
    ctx.raw.exec(
      `CREATE TABLE IF NOT EXISTS "marketplace_moderators" (
        "user_key" text PRIMARY KEY NOT NULL,
        "granted_at" text NOT NULL,
        "note" text
      )`,
    )
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "marketplace_moderators_granted_idx" ON "marketplace_moderators" ("granted_at")`,
    )
  },
}
