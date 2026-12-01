/**
 * 096, the region a page workspace lives in (spec 11.18, PRM-220).
 *
 * One additive column, `page_workspaces.region`, not null with the default `us`. A workspace created
 * before regions existed takes the default as it is upgraded, which is the recorded assignment
 * (rule 5). Fresh databases get the column from `schema.ts`.
 */
import type { Migration } from './runner'

export const pageWorkspaceRegionMigration: Migration = {
  id: 96,
  name: 'page-workspace-region',
  up(ctx) {
    ctx.addColumn('page_workspaces', 'region', "TEXT NOT NULL DEFAULT 'us'")
  },
}
