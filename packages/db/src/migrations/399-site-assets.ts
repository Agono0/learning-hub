import type { Migration } from './runner'

/**
 * 399, site assets (lane L7c, spec 14.4 SIT-004). Third id in the lane's reserved block
 * 397 to 402.
 *
 * `site_assets` is the list of files one site serves from its own address: the public path
 * carries the content hash, `kind` is image, font or media, and `licence` holds the line a font
 * must carry (rule 3). The source column records where the bytes came from (an upload, or a
 * workspace image id) so the publish sheet can show it. `site_asset_blobs` stores the bytes once
 * per content hash across every site (rule 9). Additive and idempotent.
 */
export const siteAssetsMigration: Migration = {
  id: 399,
  name: 'site-assets',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "site_assets" (
      "site_id" TEXT NOT NULL REFERENCES "sites"("id"),
      "asset_id" TEXT NOT NULL,
      "kind" TEXT NOT NULL,
      "path" TEXT NOT NULL,
      "filename" TEXT NOT NULL,
      "mime" TEXT NOT NULL,
      "bytes" INTEGER NOT NULL,
      "hash" TEXT NOT NULL,
      "licence" TEXT,
      "source" TEXT,
      "created_at" INTEGER NOT NULL,
      PRIMARY KEY ("site_id", "asset_id")
    );`)
    ctx.raw.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS "site_assets_path_uq" ON "site_assets" ("site_id", "path");`,
    )
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "site_asset_blobs" (
      "hash" TEXT PRIMARY KEY NOT NULL,
      "mime" TEXT NOT NULL,
      "bytes" INTEGER NOT NULL,
      "data_base64" TEXT NOT NULL,
      "created_at" INTEGER NOT NULL
    );`)
  },
}
