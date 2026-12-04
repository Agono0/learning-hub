import type { Migration } from './runner'

/**
 * 676, the cleaned source a capture keeps and the day it goes (SNAP-1, spec 17.09 CNV-008).
 *
 * Three tables, all device-local (sync.ts SKIP_TABLES), because a captured page is a privacy surface:
 *
 * - `capture_source_snapshots` holds the cleaned source, its size, when it was kept and the instant
 *   it expires (kept + thirty days). Storing the expiry rather than recomputing it means a later
 *   change to the retention constant cannot move a snapshot that already exists.
 * - `capture_snapshot_settings` holds the per-workspace opt-in. Default off, so a workspace that
 *   never opens the setting keeps nothing.
 * - `capture_snapshot_purges` is the audit: one row per deleted snapshot, with its size, the reason
 *   (`thirty-days` for the job, `person` for a reader who deleted it earlier) and the actor.
 *
 * Additive and idempotent: `CREATE TABLE IF NOT EXISTS` for each, so a fresh database built from
 * `schema.ts` is already current and this step changes nothing.
 */
export const captureSnapshotMigration: Migration = {
  id: 676,
  name: 'capture-snapshot',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS capture_source_snapshots (
        capture_id INTEGER PRIMARY KEY,
        workspace_id TEXT NOT NULL DEFAULT 'local',
        source_snapshot TEXT NOT NULL,
        snapshot_bytes INTEGER NOT NULL,
        kept_at TEXT NOT NULL,
        snapshot_expires_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS capture_source_snapshots_expiry_idx
        ON capture_source_snapshots (snapshot_expires_at);

      CREATE TABLE IF NOT EXISTS capture_snapshot_settings (
        workspace_id TEXT PRIMARY KEY,
        keep_source INTEGER NOT NULL DEFAULT 0,
        updated_at TEXT NOT NULL,
        updated_by TEXT
      );

      CREATE TABLE IF NOT EXISTS capture_snapshot_purges (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        workspace_id TEXT NOT NULL DEFAULT 'local',
        capture_id INTEGER NOT NULL,
        snapshot_bytes INTEGER NOT NULL,
        purged_at TEXT NOT NULL,
        reason TEXT NOT NULL,
        actor TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS capture_snapshot_purges_capture_idx
        ON capture_snapshot_purges (capture_id);
    `)
  },
}
