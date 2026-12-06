import type { Migration } from './runner'

/**
 * 721, database templates and row templates (spec 03.19, DBS-075 to DBS-084).
 *
 * Two new tables, nothing existing changes shape:
 *
 *   database_templates  a named snapshot of a database's schema, views, automations and forms.
 *                       `payload_json` is the whole payload; `schema_version` is lifted out of it
 *                       so a load can migrate an old payload without parsing it first.
 *   row_templates       a named value map plus body blocks for new rows of one database.
 *                       The partial unique index keeps at most one default per database, which
 *                       is what DBS-077 rule 1 needs and what a plain column cannot express.
 *
 * Both are additive and idempotent: a database built from `schema.ts` already has them.
 */
export const databaseTemplatesMigration: Migration = {
  id: 721,
  name: 'database-templates',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS database_templates (
        id TEXT PRIMARY KEY,
        workspace_id TEXT NOT NULL,
        name TEXT NOT NULL,
        description TEXT,
        icon TEXT,
        payload_json TEXT NOT NULL,
        schema_version INTEGER NOT NULL,
        created_by TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS database_templates_workspace_idx
        ON database_templates (workspace_id, created_at);
      CREATE TABLE IF NOT EXISTS row_templates (
        id TEXT PRIMARY KEY,
        database_id TEXT NOT NULL REFERENCES databases (id) ON DELETE CASCADE,
        name TEXT NOT NULL,
        values_json TEXT NOT NULL DEFAULT '{}',
        body_json TEXT NOT NULL DEFAULT '[]',
        is_default INTEGER NOT NULL DEFAULT 0,
        position TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS row_templates_database_idx
        ON row_templates (database_id, position);
      CREATE UNIQUE INDEX IF NOT EXISTS row_templates_default_idx
        ON row_templates (database_id) WHERE is_default = 1;
    `)
  },
}
