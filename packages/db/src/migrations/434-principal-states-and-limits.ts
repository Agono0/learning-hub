import type { Migration } from './runner'

/**
 * 434, principal states, handles and workspace limits (L5e, spec 11 PRM-101,
 * PRM-102, PRM-106, PRM-108).
 *
 * `workspace_members` is the de-facto principal record of a workspace, so the
 * identity binding (handle, verified address, deactivated timestamp) lands
 * there instead of in a parallel `principals` table: two tables holding the
 * same person would have to be kept in step by every write, and PRM-007 keeps
 * guests out of the member table anyway (guests are access grants, not rows).
 *
 * - `handle`: PRM-101 rule 2. Stored lowercase, so the unique index on
 *   (workspace_id, handle) is the case-insensitive rule. SQLite treats NULLs
 *   as distinct, so members that never set one do not collide.
 * - `email_verified_at`: PRM-101 rule 1.
 * - `deactivated_at`: PRM-108. `state` already exists (ADX-001); 'deleted' is
 *   a new value on the same column, not a new column.
 * - `workspaces.access_revision` is not added here: 495 owns the counter (and the member row's
 *   `updated_at`), and this lane reads and bumps it through repos/workspace-access.
 * - `workspaces.member_limit` / `guest_limit`: PRM-106 rule 1, proposal
 *   numbers (5 and 5 on free, 50 and 50 on paid), so the cap is data and the
 *   plans slice can raise it without a migration.
 *
 * Additive and idempotent, like every step here.
 */
export const principalStatesAndLimitsMigration: Migration = {
  id: 434,
  name: 'principal-states-and-limits',
  up(ctx) {
    ctx.addColumn('workspace_members', 'handle', 'TEXT')
    ctx.addColumn('workspace_members', 'email_verified_at', 'TEXT')
    ctx.addColumn('workspace_members', 'deactivated_at', 'TEXT')
    ctx.createIndex(
      'workspace_members_ws_handle_idx',
      'workspace_members',
      ['workspace_id', 'handle'],
      {
        unique: true,
      },
    )
    ctx.addColumn('workspaces', 'member_limit', 'INTEGER NOT NULL DEFAULT 5')
    ctx.addColumn('workspaces', 'guest_limit', 'INTEGER NOT NULL DEFAULT 5')
  },
}
