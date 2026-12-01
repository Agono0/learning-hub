import type { Migration } from './runner'

/**
 * Slot 148 belongs to lane L9 (block 142 to 149). Social rate limits (SOC-503): one counter per
 * person per action per hour window, and a lift a moderator grants for 24 hours with a reason.
 * Reading, reviews and study activity never touch these counters.
 */
export const socialLimitsMigration: Migration = {
  id: 148,
  name: 'social-limits',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS social_counters (actor TEXT NOT NULL, action TEXT NOT NULL, window_start INTEGER NOT NULL, used INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (actor, action, window_start));
      CREATE TABLE IF NOT EXISTS social_limit_lifts (id TEXT PRIMARY KEY NOT NULL, guild_id INTEGER NOT NULL, target TEXT NOT NULL, reason TEXT NOT NULL, granted_by TEXT NOT NULL, until INTEGER NOT NULL, at INTEGER NOT NULL);
    `)
    ctx.createIndex('social_limit_lifts_target_idx', 'social_limit_lifts', ['target', 'until'])
  },
}
