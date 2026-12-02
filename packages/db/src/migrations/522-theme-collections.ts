/**
 * 522, theme collections (spec 07 MKT-1400).
 *
 * A collection is 2 to 20 themes in a manual order, owned by a person or a team. The items are stored as
 * JSON and re-parsed on read, so a stored collection that a later rule would refuse is refused rather
 * than served. There is no price column and there cannot be one: the parser refuses a price by name.
 *
 * Number 522 is the one after 518 to 521. Additive and idempotent.
 */
import type { Migration } from './runner'

export const themeCollectionsMigration: Migration = {
  id: 522,
  name: 'theme-collections',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "theme_collections" (
      "id" text PRIMARY KEY NOT NULL,
      "title" text NOT NULL,
      "description" text,
      "owner_kind" text NOT NULL,
      "owner_id" text NOT NULL,
      "items_json" text NOT NULL,
      "installs" integer NOT NULL DEFAULT 0,
      "created_at" text NOT NULL,
      "updated_at" text NOT NULL
    )`)
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "theme_collections_owner_idx" ON "theme_collections" ("owner_kind", "owner_id")`,
    )
  },
}
