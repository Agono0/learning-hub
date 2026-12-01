import type { Migration } from './runner'

/**
 * Slot 153 belongs to lane L9 (block 150 to 157). Group messages with mentions, one level replies
 * and an honest unread count (SOC-1701, SOC-1702, SOC-1704): the message rows the room reads, the
 * mentions resolved against current members, and one read position per person per group so the
 * count comes from a position rather than a read row per message.
 */
export const groupMessagesMigration: Migration = {
  id: 153,
  name: 'group-messages',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS group_messages (id TEXT PRIMARY KEY NOT NULL, guild_id INTEGER NOT NULL, author TEXT NOT NULL, body TEXT NOT NULL, parent_id TEXT, created_at INTEGER NOT NULL, edited_at INTEGER, deleted_at INTEGER);
      CREATE TABLE IF NOT EXISTS message_mentions (id TEXT PRIMARY KEY NOT NULL, message_id TEXT NOT NULL, guild_id INTEGER NOT NULL, mentioned TEXT NOT NULL, resolved INTEGER NOT NULL DEFAULT 1, created_at INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS group_read_positions (guild_id INTEGER NOT NULL, reader TEXT NOT NULL, last_read_message_id TEXT, last_read_at INTEGER NOT NULL, PRIMARY KEY (guild_id, reader));
    `)
    ctx.createIndex('group_messages_guild_idx', 'group_messages', ['guild_id', 'created_at'])
    ctx.createIndex('message_mentions_person_idx', 'message_mentions', ['mentioned', 'guild_id'])
  },
}
