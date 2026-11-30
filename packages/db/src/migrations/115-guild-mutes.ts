import type { Migration } from './runner'

/**
 * Slot 115 belongs to lane L9 (block 112 to 117). Guild role actions (SOC-1801 to 1804): officer
 * mutes with a fixed period and an end time, and a moderation log with the actor alias, the
 * action, the period and the time. The log is never rewritten when a role changes. No message
 * text is stored here. Every step is idempotent.
 */
export const guildMutesMigration: Migration = {
  id: 115,
  name: 'guild-mutes',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS guild_mutes (id TEXT PRIMARY KEY NOT NULL, guild_id INTEGER NOT NULL REFERENCES guilds(id) ON DELETE CASCADE, alias TEXT NOT NULL, muted_by TEXT NOT NULL, period TEXT NOT NULL CHECK (period IN ('1h', '1d', '7d')), starts_at INTEGER NOT NULL, ends_at INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS guild_mod_log (id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL, guild_id INTEGER NOT NULL REFERENCES guilds(id) ON DELETE CASCADE, actor TEXT NOT NULL, action TEXT NOT NULL, target TEXT, period TEXT, at INTEGER NOT NULL);
    `)
    ctx.createIndex('guild_mutes_guild_idx', 'guild_mutes', ['guild_id', 'alias'])
    ctx.createIndex('guild_mod_log_guild_idx', 'guild_mod_log', ['guild_id', 'at'])
  },
}
