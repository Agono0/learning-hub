/**
 * 515, the page-grant columns and the page-workspace membership table (spec 11 PRM-004, PRM-006).
 * Renumbered 504 -> 505 -> 515. Main took 504 for marketplace moderators, and 505 is chain B's
 * reservation for share-channel-subscription-unsubscribe (USB-001 r4) even though its file is not
 * written yet: a reservation is a claim. 511-514 are #1072's, so this takes 515.
 *
 * `page_share_grants` stored one fact: a level. The resolver in
 * `packages/core/src/access/effective-role.ts` reads a grant with a role, a scope, a principal
 * kind, an effect and an expiry, so five of its six inputs had nowhere to live and the deny branch
 * could not be written by anything. This migration adds them, additively, and leaves `level` in
 * place as the share dialog's own column:
 *
 *   role            the built-in role the row gives. Backfilled from `level` through the same
 *                   mapping a fresh write uses (`full` -> admin, `edit` -> editor, ...), so a row
 *                   from before this migration and a row written after it resolve identically.
 *   scope           'page' (this page) or 'tree' (this page and its descendants). Existing rows are
 *                   'page': they were written by a dialog that only ever named one page.
 *   effect          'allow' or 'deny'. Existing rows are 'allow', which is what they were.
 *   principal_kind  'user' or 'group'. Existing rows are 'user'; PRM-008 has no group table yet.
 *   expires_at      epoch ms or NULL. Existing rows are NULL, meaning no expiry.
 *
 * `page_workspace_members` is new. A page workspace had no member rows at all - `workspace_members`
 * references the tenant `workspaces` table - so the install owner was the only principal that could
 * reach a page and a share row admitted nobody. Without this table a grant check would have exactly
 * one reachable answer.
 *
 * Additive, guarded, idempotent. The number is above every claim in play on this branch (495 is
 * ours; origin/main reaches 503).
 */
import type { Migration } from './runner'

export const pageGrantsAndMembersMigration: Migration = {
  id: 515,
  name: 'page-grants-and-members',
  up(ctx) {
    ctx.addColumn('page_share_grants', 'role', 'TEXT')
    ctx.addColumn('page_share_grants', 'scope', "TEXT NOT NULL DEFAULT 'page'")
    ctx.addColumn('page_share_grants', 'effect', "TEXT NOT NULL DEFAULT 'allow'")
    ctx.addColumn('page_share_grants', 'principal_kind', "TEXT NOT NULL DEFAULT 'user'")
    ctx.addColumn('page_share_grants', 'expires_at', 'INTEGER')

    if (ctx.hasTable('page_share_grants') && ctx.hasColumn('page_share_grants', 'role')) {
      // The dialog's widest level is `full`; ownership is workspace-level only, so it stores admin.
      ctx.raw.exec(
        `UPDATE page_share_grants
            SET role = CASE level
                         WHEN 'full' THEN 'admin'
                         WHEN 'edit' THEN 'editor'
                         WHEN 'comment' THEN 'commenter'
                         ELSE 'viewer'
                       END
          WHERE role IS NULL`,
      )
    }

    if (!ctx.hasTable('page_workspace_members')) {
      ctx.raw.exec(
        `CREATE TABLE page_workspace_members (
           workspace_id TEXT NOT NULL REFERENCES page_workspaces(id) ON DELETE CASCADE,
           principal_id TEXT NOT NULL,
           role TEXT NOT NULL,
           state TEXT NOT NULL DEFAULT 'active',
           added_at INTEGER NOT NULL,
           added_by TEXT,
           PRIMARY KEY (workspace_id, principal_id)
         )`,
      )
    }
    ctx.createIndex('page_workspace_members_principal_idx', 'page_workspace_members', [
      'principal_id',
    ])
  },
}
