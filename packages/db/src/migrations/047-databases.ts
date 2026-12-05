import type { Migration } from './runner'

/** Slot 047 is provisional until the integrator fixes merge order. */
export const databasesMigration: Migration = {
  id: 47,
  name: 'databases',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS databases (id TEXT PRIMARY KEY NOT NULL, workspace_id TEXT NOT NULL REFERENCES page_workspaces(id), page_id TEXT NOT NULL UNIQUE REFERENCES workspace_pages(id), default_view_id TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS db_properties (id TEXT PRIMARY KEY NOT NULL, database_id TEXT NOT NULL REFERENCES databases(id), name TEXT NOT NULL, type TEXT NOT NULL, config TEXT NOT NULL, position TEXT NOT NULL, deleted_at INTEGER);
      CREATE TABLE IF NOT EXISTS db_rows (id TEXT PRIMARY KEY NOT NULL, database_id TEXT NOT NULL REFERENCES databases(id), page_id TEXT NOT NULL UNIQUE REFERENCES workspace_pages(id), position TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS db_values (row_id TEXT NOT NULL REFERENCES db_rows(id), property_id TEXT NOT NULL REFERENCES db_properties(id), value TEXT NOT NULL, PRIMARY KEY(row_id, property_id));
      CREATE TABLE IF NOT EXISTS db_views (id TEXT PRIMARY KEY NOT NULL, database_id TEXT NOT NULL REFERENCES databases(id), name TEXT NOT NULL, layout TEXT NOT NULL, config TEXT NOT NULL, position TEXT NOT NULL);
    `)
    ctx.createIndex('db_properties_collection_idx', 'db_properties', ['database_id', 'position'])
    ctx.createIndex('db_rows_collection_idx', 'db_rows', ['database_id', 'position'])
    ctx.createIndex('db_views_collection_idx', 'db_views', ['database_id', 'position'])
  },
}
