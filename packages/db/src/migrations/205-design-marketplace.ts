import type { Migration } from './runner'

/**
 * 205, design marketplace (lane L11b, spec 07 MKT-300 to MKT-303).
 *
 * Three additive tables: the local catalog (`marketplace_listings`), what this device installed from it
 * (`marketplace_installs`) and the rollback history (`design_versions`, three versions per design). All three are
 * device-local and sit in the sync skip list: a listing or install record means nothing on another device, while
 * the installed design itself syncs through `designs`. Idempotent.
 */
export const designMarketplaceMigration: Migration = {
  id: 205,
  name: 'design-marketplace',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "marketplace_listings" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "listing_id" TEXT NOT NULL,
      "version" INTEGER NOT NULL DEFAULT 1,
      "source" TEXT NOT NULL DEFAULT 'own',
      "doc" TEXT NOT NULL,
      "published_at" TEXT NOT NULL,
      "updated_at" TEXT NOT NULL,
      "withdrawn_at" TEXT
    );`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "marketplace_listings_listing_uq" ON "marketplace_listings" ("listing_id");`,
    )
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "marketplace_installs" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "listing_id" TEXT NOT NULL,
      "design_id" TEXT NOT NULL,
      "version" INTEGER NOT NULL,
      "fingerprint" TEXT NOT NULL,
      "installs" INTEGER NOT NULL DEFAULT 1,
      "removed_at" TEXT,
      "installed_at" TEXT NOT NULL,
      "updated_at" TEXT NOT NULL
    );`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "marketplace_installs_listing_uq" ON "marketplace_installs" ("listing_id");`,
    )
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "design_versions" (
      "id" INTEGER PRIMARY KEY AUTOINCREMENT,
      "design_id" TEXT NOT NULL,
      "version" INTEGER NOT NULL,
      "doc" TEXT NOT NULL,
      "saved_at" TEXT NOT NULL
    );`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "design_versions_design_version_uq" ON "design_versions" ("design_id", "version");`,
    )
  },
}
