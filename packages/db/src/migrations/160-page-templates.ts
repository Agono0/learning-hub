import type { Migration } from './runner'

/**
 * Saved page templates (spec 04 PGS-006). A template is a body with variables and a category, owned
 * by a workspace unless it is built in. Additive and idempotent.
 */
export const pageTemplatesMigration: Migration = {
  id: 160,
  name: 'page-templates',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS page_templates (
        id TEXT PRIMARY KEY NOT NULL,
        workspace_id TEXT NOT NULL,
        title TEXT NOT NULL,
        category TEXT NOT NULL DEFAULT 'general',
        body TEXT NOT NULL,
        variables TEXT NOT NULL DEFAULT '[]',
        version INTEGER NOT NULL DEFAULT 1,
        built_in INTEGER NOT NULL DEFAULT 0,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS page_templates_workspace_idx
        ON page_templates(workspace_id, created_at);
    `)
  },
}
