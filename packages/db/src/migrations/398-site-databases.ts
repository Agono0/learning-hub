import type { Migration } from './runner'

/**
 * 398, published databases and embed opt-ins (lane L7c, spec 14.4 SIT-003 and SIT-004). Second
 * id in the lane's reserved block 397 to 402.
 *
 * `site_databases` holds one published view per database: the view id, the ticked column ids as
 * JSON and the row cap. The primary key is (site, database), which is what "one view per
 * database" (SIT-003 rule 1) means in storage. `sites.embed_domains` is the owner's opt-in list
 * of third-party origins a page may contact (SIT-004 rule 5); NULL and an empty list both mean
 * the default, nothing third party. Additive and idempotent.
 */
export const siteDatabasesMigration: Migration = {
  id: 398,
  name: 'site-databases',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "site_databases" (
      "site_id" TEXT NOT NULL REFERENCES "sites"("id"),
      "database_id" TEXT NOT NULL,
      "view_id" TEXT NOT NULL,
      "columns" TEXT NOT NULL,
      "max_rows" INTEGER NOT NULL DEFAULT 5000,
      "created_at" INTEGER NOT NULL,
      "updated_at" INTEGER NOT NULL,
      PRIMARY KEY ("site_id", "database_id")
    );`)
    ctx.addColumn('sites', 'embed_domains', 'TEXT')
  },
}
