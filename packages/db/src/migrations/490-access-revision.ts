/**
 * 490, a workspace access revision (spec 11 PRM-102 rule 2).
 *
 * A role write has to invalidate every cached effective role in its workspace, and the cache cannot
 * be asked to find them. One counter per workspace solves it: every entry carries the revision it
 * was read at, and a bump makes all of them stale at once. Zero is the correct start — a database
 * that has never bumped has never invalidated anything.
 *
 * Additive, guarded, idempotent. The number is provisional and renumbers to the next free one on
 * main if another migration lands first.
 */
import type { Migration } from './runner'

export const accessRevisionMigration: Migration = {
  id: 490,
  name: 'access-revision',
  up(ctx) {
    ctx.addColumn('workspaces', 'access_revision', 'INTEGER NOT NULL DEFAULT 0')
  },
}
