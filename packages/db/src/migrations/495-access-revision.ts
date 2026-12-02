/**
 * 495, a workspace access revision (spec 11 PRM-102 rule 2).
 *
 * A role write has to invalidate every cached effective role in its workspace, and the cache cannot
 * be asked to find them. One counter per workspace solves it: every entry carries the revision it
 * was read at, and a bump makes all of them stale at once. Zero is the correct start — a database
 * that has never bumped has never invalidated anything.
 *
 * Additive, guarded, idempotent. The number is above every claim in play (494 is the highest, on #677); it renumbers
 * again only if the map keeper's census moves that ceiling.
 */
import type { Migration } from './runner'

export const accessRevisionMigration: Migration = {
  id: 495,
  name: 'access-revision',
  up(ctx) {
    ctx.addColumn('workspaces', 'access_revision', 'INTEGER NOT NULL DEFAULT 0')
  },
}
