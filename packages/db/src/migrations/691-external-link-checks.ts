import type { Migration } from './runner'

/**
 * External link check results (spec 05 KNW-510): one row per normalized address per workspace, so
 * the 14 day recheck window and the per-host rate limit have somewhere to live.
 *
 * Number 696, reserved for section 6 slice S6-AJ. Additive and idempotent.
 */
export const externalLinkChecksMigration: Migration = {
  id: 691,
  name: 'external-link-checks',
  up(ctx) {
    if (!ctx.hasTable('external_link_checks')) {
      ctx.raw.exec(
        `CREATE TABLE external_link_checks (
           workspace_id TEXT NOT NULL,
           url TEXT NOT NULL,
           host TEXT NOT NULL,
           state TEXT NOT NULL,
           final_url TEXT,
           checked_at INTEGER NOT NULL,
           PRIMARY KEY (workspace_id, url)
         )`,
      )
    }
    ctx.createIndex('external_link_checks_host_idx', 'external_link_checks', [
      'workspace_id',
      'host',
      'checked_at',
    ])
  },
}
