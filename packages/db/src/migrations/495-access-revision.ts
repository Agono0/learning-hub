/**
 * 495, the two columns the access cache is keyed by (spec 11 PRM-102 rules 1 and 2).
 *
 * `workspaces.access_revision`: a role write has to invalidate every cached effective role in its
 * workspace, and the cache cannot be asked to find them. One counter per workspace solves it: every
 * entry carries the revision it was read at, and a bump makes all of them stale at once. Zero is the
 * correct start - a database that has never bumped has never invalidated anything.
 *
 * `workspace_members.updated_at`: rule 1 keys the cache by the member row's `updated_at`, and this
 * table never had one. Epoch ms, zero on rows written before this migration, set by every write that
 * changes a member row. The revision covers the same writes; the row stamp is what makes a stale
 * entry provable from the row itself, without trusting that some other write remembered to bump.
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
    ctx.addColumn('workspace_members', 'updated_at', 'INTEGER NOT NULL DEFAULT 0')
  },
}
