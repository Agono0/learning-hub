import type { Migration } from './runner'

/**
 * 752, the workspace that published a marketplace listing (#5751).
 *
 * `marketplace_listings` recorded what kind of listing a row is (`source`) and nothing about who
 * published it, so `withdrawListing` could only refuse imported rows and every member of every
 * workspace could unpublish every listing this install published. The column is nullable and
 * nothing is backfilled: no earlier row knows its publisher, and a guess would be a lie that the
 * withdrawal check then trusts. A row with no recorded publisher is the install owner's to
 * withdraw. Additive and idempotent.
 */
export const marketplaceListingOwnerMigration: Migration = {
  id: 752,
  name: 'marketplace-listing-owner',
  up(ctx) {
    // A database created from the current schema already has the column, and a partial fixture may
    // not have the table at all, so the helper guards both.
    ctx.addColumn('marketplace_listings', 'owner_workspace_id', 'TEXT')
  },
}
