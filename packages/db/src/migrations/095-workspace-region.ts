/**
 * 095, the region a workspace lives in (spec 11.18, PRM-220).
 *
 * One additive column, `workspaces.region`, not null with the default `us`. Existing rows take the
 * default as they are upgraded, which is the recorded assignment a workspace from before regions
 * gets (rule 5); nothing else about the row changes.
 *
 * Number from this lane's block (095 to 099). Fresh databases get the column from `schema.ts`.
 */
import type { Migration } from './runner'

export const workspaceRegionMigration: Migration = {
  id: 95,
  name: 'workspace-region',
  up(ctx) {
    ctx.addColumn('workspaces', 'region', "TEXT NOT NULL DEFAULT 'us'")
  },
}
