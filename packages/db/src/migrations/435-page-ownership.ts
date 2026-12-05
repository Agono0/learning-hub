/**
 * 435, page ownership (lane L5f, spec 11 PRM-103).
 *
 * A page can belong to a principal, not only to the workspace, so a removal has
 * somewhere to move it. Nullable on purpose: every existing page keeps its
 * workspace-owned meaning until a removal or an explicit claim sets an owner.
 * Additive and idempotent, like every migration in this range.
 */
import type { Migration } from './runner'

export const pageOwnershipMigration: Migration = {
  id: 435,
  name: 'page-ownership',
  up(ctx) {
    // addColumn is the idempotent form: a fresh database already has the column
    // from the schema, an existing one gets it here.
    ctx.addColumn('workspace_pages', 'owner_principal_id', 'TEXT')
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "workspace_pages_owner_idx" ON "workspace_pages" ("workspace_id", "owner_principal_id");`,
    )
  },
}
