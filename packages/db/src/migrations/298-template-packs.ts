import type { Migration } from './runner'

/**
 * 298, designer template packs (spec 06.05 DSG-400).
 *
 * One row per installed pack version and one row per item it created, recording the local id the
 * item became and whether the user has edited it since. Install always creates new local ids, so the
 * item table is the only place the link between a pack item and its local copy lives; removal reads
 * it to take back only what the pack still owns. Idempotent.
 */
export const templatePacksMigration: Migration = {
  id: 298,
  name: 'template-packs',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "template_packs" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "pack_id" TEXT NOT NULL,
      "version" INTEGER NOT NULL,
      "installed_at" TEXT NOT NULL
    );`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "template_packs_pack_id_uq" ON "template_packs" ("pack_id");`,
    )
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "template_pack_items" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "pack_id" TEXT NOT NULL,
      "item_id" TEXT NOT NULL,
      "local_id" TEXT NOT NULL,
      "kind" TEXT NOT NULL,
      "direction" TEXT NOT NULL DEFAULT 'ltr',
      "installed_version" INTEGER NOT NULL,
      "edited_since_install" INTEGER NOT NULL DEFAULT 0,
      "created_at" TEXT NOT NULL
    );`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "template_pack_items_pack_item_uq" ON "template_pack_items" ("pack_id", "item_id");`,
    )
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "template_pack_items_local_idx" ON "template_pack_items" ("local_id");`,
    )
  },
}
