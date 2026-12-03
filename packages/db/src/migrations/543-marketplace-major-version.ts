import type { Migration } from './runner'

/**
 * 543, the listing's own major version (spec 07/MKT-903 rule 3: a major update never applies on its
 * own, the person decides when it lands).
 *
 *   marketplace_listings.major  the major the publisher set on the listing's current version
 *   marketplace_installs.major  the major this device installed, kept beside `version`
 *
 * `version` stays what it was: an integer counter that rises by one on every publish whose content
 * changed. It carries no semver and never will, so a major cannot be read out of it, and comparing
 * two counters says nothing about compatibility. The queue compares this column instead, and the
 * rule-3 branch waits for the person when the two disagree.
 *
 * Both columns are NOT NULL DEFAULT 1: every listing and install that exists today was published
 * under the counter alone, so 1 is the honest reading for them, and a row that predates this
 * migration needs no rewrite. Additive only; nothing existing changes shape.
 *
 * The registry entry in `packages/db/src/migrations/index.ts` is deliberately not part of this
 * commit: that file is written by the lane lead in the commit that follows. Until then this
 * migration does not run on an existing database, and a fresh database gets both columns from
 * `schema.ts` directly.
 */
export const marketplaceMajorVersionMigration: Migration = {
  id: 543,
  name: 'marketplace-major-version',
  up(ctx) {
    ctx.addColumn('marketplace_listings', 'major', 'INTEGER NOT NULL DEFAULT 1')
    ctx.addColumn('marketplace_installs', 'major', 'INTEGER NOT NULL DEFAULT 1')
  },
}
