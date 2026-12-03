import type { Migration } from './runner'

/**
 * 428, subscribable calendar feed addresses.
 *
 * A calendar app cannot send a session cookie, so the feed URL carries its own credential. That
 * makes the URL a secret, so only its sha256 is stored: the address is shown once when it is created
 * or rotated, and an owner who loses it rotates rather than recovering it. A revoked row stays, so
 * the owner's list keeps its history and the address is never reused.
 *
 * Additive and idempotent. Device-local: these rows describe this install's own feed links.
 */
export const calendarFeedTokensMigration: Migration = {
  id: 428,
  name: 'calendar-feed-tokens',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "calendar_feed_tokens" (
      "id" TEXT PRIMARY KEY NOT NULL,
      "token_hash" TEXT NOT NULL,
      "label" TEXT NOT NULL,
      "scopes" TEXT NOT NULL DEFAULT '["exams"]',
      "created_at" INTEGER NOT NULL,
      "last_used_at" INTEGER,
      "revoked_at" INTEGER,
      "rotated_from_hash" TEXT
    );`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "calendar_feed_tokens_hash_uq" ON "calendar_feed_tokens" ("token_hash");`,
    )
  },
}
