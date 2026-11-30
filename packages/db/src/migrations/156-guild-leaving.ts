import type { Migration } from './runner'

/**
 * Slot 156 belongs to lane L9 (block 150 to 157). A leader who wants to leave (SOC-1805): the closed
 * state on the guild itself, and one closure row that carries when the group closed and when members
 * were told, so the notice goes once and the 30 day history window has a start.
 */
export const guildLeavingMigration: Migration = {
  id: 156,
  name: 'guild-leaving',
  up(ctx) {
    const cols = ctx.raw.prepare(`PRAGMA table_info("guilds")`).all() as Array<{ name: string }>
    if (!cols.some((c) => c.name === 'closed_at')) {
      ctx.raw.exec(`ALTER TABLE guilds ADD COLUMN closed_at INTEGER;`)
    }
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS guild_closures (guild_id INTEGER PRIMARY KEY NOT NULL, closed_at INTEGER NOT NULL, notice_sent_at INTEGER, member_count INTEGER NOT NULL DEFAULT 0);
    `)
  },
}
