import type { Migration } from './runner'

/**
 * Installed themes from the community library (spec 07.03 MKT-701): one row per installed theme
 * package, with the manifest kept whole and the version an update replaced kept beside it, so an
 * update can be diffed and a rollback inside the window is possible.
 *
 * Number 537: 534 was the highest on origin/main when this was written, 535 went to feature_flags
 * and 536 to a member end date on parallel lanes the same night. Additive and idempotent - a
 * database created from schema.ts already has the table.
 */
export const onlineThemesMigration: Migration = {
  id: 537,
  name: 'online-themes',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS online_themes (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        theme_id TEXT NOT NULL,
        name TEXT NOT NULL,
        version TEXT NOT NULL,
        author TEXT NOT NULL DEFAULT '',
        license TEXT NOT NULL DEFAULT '',
        manifest TEXT NOT NULL,
        tokens TEXT NOT NULL,
        rtl INTEGER NOT NULL DEFAULT 0,
        previous_version TEXT,
        previous_manifest TEXT,
        previous_tokens TEXT,
        installed_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
    `)
    ctx.addColumn('online_themes', 'previous_tokens', 'TEXT')
    ctx.createIndex('online_themes_theme_id_idx', 'online_themes', ['theme_id'], { unique: true })
  },
}
