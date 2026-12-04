import type { Migration } from './runner'

/**
 * 684, the sound pack marketplace (AUDIO-1, spec 08 file 35 and the 38xx pack update rules).
 *
 * - `audio_pack_listings` is one row per published pack: its version, author, licence and the
 *   withdrawal state. A withdrawal changes the state and never deletes the row, because a device
 *   that installed the pack still has to be told its future (AMB-3803).
 * - `audio_pack_versions` keeps every accepted manifest with the measurements the update rules
 *   compare (peak, largest transient, loop points), so a later version is judged against the
 *   version it replaces.
 *
 * Additive and idempotent: `CREATE TABLE IF NOT EXISTS`, so a database built from `schema.ts` is
 * already current and this step changes nothing. 685 is unused and returned.
 */
export const audioPackMarketplaceMigration: Migration = {
  id: 684,
  name: 'audio-pack-marketplace',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS audio_pack_listings (
        pack_id TEXT PRIMARY KEY,
        workspace_id TEXT NOT NULL DEFAULT 'local',
        kind TEXT NOT NULL,
        name TEXT NOT NULL,
        author TEXT NOT NULL,
        license TEXT NOT NULL,
        current_version INTEGER NOT NULL,
        state TEXT NOT NULL DEFAULT 'available',
        withdrawn_at TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS audio_pack_versions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        pack_id TEXT NOT NULL,
        version INTEGER NOT NULL,
        manifest TEXT NOT NULL,
        size_bytes INTEGER NOT NULL,
        peak_db REAL NOT NULL,
        max_transient_db REAL NOT NULL,
        loop_points TEXT NOT NULL DEFAULT '{}',
        change_note TEXT,
        published_at TEXT NOT NULL
      );
      CREATE UNIQUE INDEX IF NOT EXISTS audio_pack_versions_key_uq
        ON audio_pack_versions (pack_id, version);
    `)
  },
}
