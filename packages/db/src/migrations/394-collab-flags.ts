import type { Migration } from './runner'

/**
 * 394, live editing switch per page workspace (spec 09 COL-001, ADR 0005).
 *
 * One row per page workspace that ever switched live co-editing on or off. No row means off. The
 * switch is the rollback flag: turning it off stops live sync on the next load and deletes nothing.
 * Device-local on the sync skip list. Additive and idempotent.
 */
export const collabFlagsMigration: Migration = {
  id: 394,
  name: 'collab-flags',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "collab_flags" (
      "workspace_id" TEXT PRIMARY KEY,
      "live" INTEGER NOT NULL DEFAULT 0,
      "updated_at" INTEGER NOT NULL
    );`)
  },
}
