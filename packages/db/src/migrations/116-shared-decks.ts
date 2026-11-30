import type { Migration } from './runner'

/**
 * Slot 116 belongs to lane L9 (block 112 to 117). Shared decks in guilds (SOC-1201 to 1206): a
 * share holds a snapshot of the cards at share time, each member who studies it gets their own
 * deck copy, and a log records actor, deck, group and time with counts only. The snapshot never
 * holds notes or review history. Every step is idempotent.
 */
export const sharedDecksMigration: Migration = {
  id: 116,
  name: 'shared-decks',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS shared_decks (id TEXT PRIMARY KEY NOT NULL, guild_id INTEGER NOT NULL REFERENCES guilds(id) ON DELETE CASCADE, source_deck_id INTEGER, owner_alias TEXT NOT NULL, title TEXT NOT NULL, version INTEGER NOT NULL DEFAULT 1, snapshot TEXT NOT NULL, comments_enabled INTEGER NOT NULL DEFAULT 0, shared_at INTEGER NOT NULL, removed_at INTEGER);
      CREATE TABLE IF NOT EXISTS shared_deck_copies (share_id TEXT NOT NULL REFERENCES shared_decks(id) ON DELETE CASCADE, alias TEXT NOT NULL, copy_deck_id INTEGER NOT NULL, version INTEGER NOT NULL, copied_at INTEGER NOT NULL, PRIMARY KEY (share_id, alias));
      CREATE TABLE IF NOT EXISTS shared_deck_log (id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL, share_id TEXT NOT NULL, guild_id INTEGER NOT NULL, actor TEXT NOT NULL, action TEXT NOT NULL, added INTEGER, changed INTEGER, removed INTEGER, at INTEGER NOT NULL);
    `)
    ctx.createIndex('shared_decks_guild_idx', 'shared_decks', ['guild_id', 'removed_at'])
    ctx.createIndex('shared_deck_log_share_idx', 'shared_deck_log', ['share_id', 'at'])
  },
}
