/**
 * 431, workspace member to account actor (identity lane).
 *
 * `workspace_members.id` is a row id, not an account. A route that is told "the actor is member X"
 * could not check that the session is X. This adds a nullable `actor_id` so a session can be tied
 * to the member row it may act as. Existing rows are backfilled only where the answer is known:
 * the workspace's active owner row gets the workspace's `created_by` actor. Every other row stays
 * NULL, and a member row without an actor id cannot be assumed by a session.
 *
 * Additive, idempotent, device-local like the rest of the workspace tables. The number is
 * provisional and renumbers to the next free one on main if another migration lands first.
 */
import type { Migration } from './runner'

export const workspaceMemberActorMigration: Migration = {
  id: 431,
  name: 'workspace-member-actor',
  up(ctx) {
    if (!ctx.hasTable('workspace_members')) return
    ctx.addColumn('workspace_members', 'actor_id', 'TEXT')
    ctx.raw.exec(`UPDATE "workspace_members"
      SET "actor_id" = (SELECT "created_by" FROM "workspaces" WHERE "workspaces"."id" = "workspace_members"."workspace_id")
      WHERE "actor_id" IS NULL AND "role" = 'owner' AND "removed_at" IS NULL
        AND EXISTS (SELECT 1 FROM "workspaces" WHERE "workspaces"."id" = "workspace_members"."workspace_id");`)
    ctx.createIndex('workspace_members_actor_idx', 'workspace_members', [
      'workspace_id',
      'actor_id',
    ])
  },
}
