/**
 * 452, the record of what a card used to say (lane 11b, spec 10.106 CVH-001).
 *
 * `updatedAt` was the only trace an edit left. This table keeps the version an edit replaced: the
 * content, its format, who changed it and why. It never holds scheduling state, and it deletes with
 * the card, because a history of a deleted card is data kept past its purpose. Additive, idempotent.
 */
import type { Migration } from './runner'

export const cardContentVersionsMigration: Migration = {
  id: 452,
  name: 'card-content-versions',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "card_content_versions" (
      "id" integer PRIMARY KEY AUTOINCREMENT,
      "card_id" integer NOT NULL REFERENCES "cards"("id") ON DELETE CASCADE,
      "author" text,
      "content" text NOT NULL,
      "format" text NOT NULL,
      "source" text NOT NULL,
      "created_at" text NOT NULL
    )`)
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "card_content_versions_card_idx" ON "card_content_versions" ("card_id", "created_at")`,
    )
  },
}
