import type { Migration } from './runner'

/**
 * 284, favorites (lane A3, spec 04 PGS-089 and PGS-270). One row per page an actor pinned in a
 * workspace, ordered by `position`. A pin is personal, so the actor is part of the key. Additive and
 * idempotent.
 */
export const navPinsMigration: Migration = {
  id: 284,
  name: 'nav-pins',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS nav_pins (
        workspace_id TEXT NOT NULL,
        actor_id TEXT NOT NULL,
        page_id TEXT NOT NULL,
        position INTEGER NOT NULL,
        created_at INTEGER NOT NULL,
        PRIMARY KEY (workspace_id, actor_id, page_id)
      );
      CREATE INDEX IF NOT EXISTS nav_pins_actor_idx ON nav_pins(workspace_id, actor_id, position);
    `)
  },
}
