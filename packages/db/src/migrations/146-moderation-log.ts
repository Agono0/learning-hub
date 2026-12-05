import type { Migration } from './runner'

/**
 * Slot 146 belongs to lane L9 (block 142 to 149). The moderation log (SOC-506): every moderator
 * action writes a row with actor, role, target, kind, reason, before and after state and the time,
 * and nothing updates or deletes it. A correction is a new row pointing at the one it corrects.
 */
export const moderationLogMigration: Migration = {
  id: 146,
  name: 'moderation-log',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS moderation_log (id TEXT PRIMARY KEY NOT NULL, guild_id INTEGER NOT NULL, actor_id TEXT NOT NULL, actor_role TEXT NOT NULL, target_kind TEXT NOT NULL, target_id TEXT NOT NULL, kind TEXT NOT NULL, reason TEXT NOT NULL, before TEXT, after TEXT, corrects_id TEXT, at INTEGER NOT NULL);
    `)
    ctx.createIndex('moderation_log_guild_idx', 'moderation_log', ['guild_id', 'at'])
    ctx.createIndex('moderation_log_target_idx', 'moderation_log', ['target_id', 'at'])
  },
}
