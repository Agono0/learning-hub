import type { Migration } from './runner'

/**
 * Slot 149 belongs to lane L9 (block 142 to 149). Shared material and copyright (SOC-504): the
 * licence an author states when they publish, the copyright report that names the original work and
 * the reporter's relationship, the takedown that hides an item from new downloads, and the one
 * response an author may attach. A takedown never touches a copy already on someone's device.
 */
export const copyrightMigration: Migration = {
  id: 149,
  name: 'copyright',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS library_licences (item_id TEXT PRIMARY KEY NOT NULL, author TEXT NOT NULL, rights_confirmed INTEGER NOT NULL, licence TEXT, at INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS library_takedowns (id TEXT PRIMARY KEY NOT NULL, item_id TEXT NOT NULL, guild_id INTEGER NOT NULL, reporter TEXT NOT NULL, original_work TEXT NOT NULL, relationship TEXT NOT NULL, body TEXT, state TEXT NOT NULL, author_response TEXT, decided_by TEXT, created_at INTEGER NOT NULL, decided_at INTEGER);
    `)
    ctx.createIndex('library_takedowns_item_idx', 'library_takedowns', ['item_id', 'state'])
    ctx.createIndex('library_takedowns_guild_idx', 'library_takedowns', ['guild_id', 'state'])
  },
}
