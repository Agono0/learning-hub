import type { Migration } from './runner'

/**
 * Slot 154 belongs to lane L9 (block 150 to 157). Presence and room codes (SOC-801, SOC-803): a
 * connection beat per person per room, pruned as soon as it goes stale so no history of who was
 * online survives; the hidden setting; the room's readable code; the 24 hour window before a
 * released code may be reused; and the attempt log behind the five-a-minute wait.
 */
export const presenceRoomCodesMigration: Migration = {
  id: 154,
  name: 'presence-and-room-codes',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS presence_beats (guild_id INTEGER NOT NULL, alias TEXT NOT NULL, last_seen_at INTEGER NOT NULL, hidden INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (guild_id, alias));
      CREATE TABLE IF NOT EXISTS room_codes (code TEXT PRIMARY KEY NOT NULL, guild_id INTEGER NOT NULL, created_at INTEGER NOT NULL, released_at INTEGER);
      CREATE TABLE IF NOT EXISTS room_code_attempts (id TEXT PRIMARY KEY NOT NULL, actor TEXT NOT NULL, at INTEGER NOT NULL);
    `)
    ctx.createIndex('room_codes_guild_idx', 'room_codes', ['guild_id'])
    ctx.createIndex('room_code_attempts_actor_idx', 'room_code_attempts', ['actor', 'at'])
  },
}
