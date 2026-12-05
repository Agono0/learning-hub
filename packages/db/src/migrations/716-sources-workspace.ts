import type { Migration } from './runner'

/**
 * 716, the workspace a reading source belongs to.
 *
 * One text column on `sources`, defaulted to the install's own workspace, so every row written
 * before this migration keeps the scope it has today. The value is 'local', the same one 608, 623,
 * 676 and 684 use, not a workspace id: a source belongs to the install until a caller names another.
 * No foreign key and no index; reads are not scoped by it yet.
 *
 * Additive and idempotent. A database built from `schema.ts` already has the column, and a database
 * with no `sources` table is left alone (`addColumn` checks both).
 */
export const sourcesWorkspaceMigration: Migration = {
  id: 716,
  name: 'sources-workspace',
  up(ctx) {
    ctx.addColumn('sources', 'workspace_id', "TEXT NOT NULL DEFAULT 'local'")
  },
}
