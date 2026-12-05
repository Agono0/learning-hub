import type { Migration } from './runner'

/**
 * 285, template apply trace (lane A3, spec 04 PGS-262 rule 8). One row per page that a template was
 * applied to, holding the last template id and version, so support can trace a bad apply. A
 * separate table, so the hot workspace_pages table keeps its shape. Additive and idempotent.
 */
export const pageTemplateApplicationsMigration: Migration = {
  id: 285,
  name: 'page-template-applications',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS page_template_applications (
        page_id TEXT PRIMARY KEY,
        workspace_id TEXT NOT NULL,
        template_id TEXT NOT NULL,
        template_version INTEGER NOT NULL,
        mode TEXT NOT NULL,
        applied_at INTEGER NOT NULL
      );
    `)
  },
}
