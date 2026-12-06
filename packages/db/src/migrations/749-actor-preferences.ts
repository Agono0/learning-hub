import type { Migration } from './runner'

/**
 * 749, per-actor preferences: theme, haptics and the collapsed sidebar groups.
 *
 * `user_settings` is one install-wide row holding the owner's settings, the AI key among them, so a
 * member session could not read or write the three preferences that belong to a person rather than
 * to the install. They get their own table: one row per actor and setting id, the value as the
 * settings shell encodes it, and the time it was written.
 *
 * The owner's current values are copied in, so nothing is lost when `/api/preferences` becomes the
 * only reader of these three. The backfill is idempotent, and every clause of that is deliberate:
 *
 * - `CREATE TABLE IF NOT EXISTS`, so a database built from `schema.ts` already has it;
 * - `ON CONFLICT (actor_id, key) DO NOTHING`, so a second run leaves every row it already wrote
 *   alone - it does not overwrite a value the person has since changed through the endpoint, and it
 *   does not stamp a newer `updated_at` over one;
 * - the join is against `owner_identity`, so an install with no owner row inserts nothing rather
 *   than inventing a default (the endpoint answers the defaults itself), and the `WHERE` clauses
 *   skip a column that was never set instead of writing the string `null`.
 *
 * No index beyond the primary key: every read is by actor, which is the key's first column.
 */
export const actorPreferencesMigration: Migration = {
  id: 749,
  name: 'actor-preferences',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS actor_preferences (
        actor_id TEXT NOT NULL,
        key TEXT NOT NULL,
        value TEXT NOT NULL,
        updated_at INTEGER NOT NULL,
        PRIMARY KEY (actor_id, key)
      );

      INSERT INTO actor_preferences (actor_id, key, value, updated_at)
      SELECT o.actor_id, 'theme', s.theme, CAST(strftime('%s', 'now') AS INTEGER) * 1000
        FROM owner_identity o, user_settings s
       WHERE s.id = 'default'
      ON CONFLICT (actor_id, key) DO NOTHING;

      INSERT INTO actor_preferences (actor_id, key, value, updated_at)
      SELECT o.actor_id, 'hapticsEnabled',
             CASE WHEN s.haptics_enabled = 1 THEN 'true' ELSE 'false' END,
             CAST(strftime('%s', 'now') AS INTEGER) * 1000
        FROM owner_identity o, user_settings s
       WHERE s.id = 'default'
      ON CONFLICT (actor_id, key) DO NOTHING;

      INSERT INTO actor_preferences (actor_id, key, value, updated_at)
      SELECT o.actor_id, 'sidebarCollapsedGroups', s.sidebar_collapsed_groups,
             CAST(strftime('%s', 'now') AS INTEGER) * 1000
        FROM owner_identity o, user_settings s
       WHERE s.id = 'default' AND s.sidebar_collapsed_groups IS NOT NULL
      ON CONFLICT (actor_id, key) DO NOTHING;
    `)
  },
}
