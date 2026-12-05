import type { Migration } from './runner'

/**
 * Backup schedule and destination per workspace (spec 04 PGS-341, PGS-342). One row per workspace:
 * the frequency, the hour, how many files to keep, where they go, the last run and next run, what
 * that run wrote and whether it verified, plus the health state the banner reads: when it was
 * dismissed and when the workspace was last restored.
 * Additive and idempotent.
 */
export const backupSchedulesMigration: Migration = {
  id: 99,
  name: 'backup-schedules',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS backup_schedules (
        workspace_id TEXT PRIMARY KEY NOT NULL,
        enabled INTEGER NOT NULL DEFAULT 0,
        frequency TEXT NOT NULL DEFAULT 'weekly',
        hour INTEGER NOT NULL DEFAULT 3,
        keep INTEGER NOT NULL DEFAULT 7,
        destination TEXT NOT NULL DEFAULT '',
        last_run_at INTEGER,
        next_run_at INTEGER,
        last_bytes INTEGER,
        last_verify TEXT,
        snoozed_until INTEGER,
        restored_at INTEGER,
        updated_at INTEGER NOT NULL
      );
    `)
  },
}
