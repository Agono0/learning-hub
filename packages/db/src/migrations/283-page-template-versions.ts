import type { Migration } from './runner'

/**
 * 283, page template versions (lane A3, spec 04 PGS-264). One row per replaced template body, keyed
 * by the version it had, so an edit never loses the earlier text and a restore can copy it back as a
 * new version. Rows older than 30 days are pruned by the repo on save. Additive and idempotent.
 */
export const pageTemplateVersionsMigration: Migration = {
  id: 283,
  name: 'page-template-versions',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS page_template_versions (
        template_id TEXT NOT NULL,
        workspace_id TEXT NOT NULL,
        version INTEGER NOT NULL,
        title TEXT NOT NULL,
        body TEXT NOT NULL,
        variables TEXT NOT NULL DEFAULT '[]',
        created_at INTEGER NOT NULL,
        PRIMARY KEY (template_id, version)
      );
      CREATE INDEX IF NOT EXISTS page_template_versions_workspace_idx
        ON page_template_versions(workspace_id, created_at);
    `)
  },
}
