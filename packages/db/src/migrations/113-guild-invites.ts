import type { Migration } from './runner'

/**
 * Slot 113 belongs to lane L9 (block 112 to 117). Adds the group invite tables (SOC-1601 to
 * SOC-1605, SOC-1607) next to the shipped guild tables: invites held as digests, join requests,
 * the waiting list, and two optional guild settings (a member limit and an approval switch).
 * New columns default to "no limit, no approval", so existing guilds behave as before.
 * Every step is idempotent.
 */
export const guildInvitesMigration: Migration = {
  id: 113,
  name: 'guild-invites',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS guild_invites (id TEXT PRIMARY KEY NOT NULL, guild_id INTEGER NOT NULL REFERENCES guilds(id) ON DELETE CASCADE, code_digest TEXT NOT NULL, role TEXT NOT NULL CHECK (role IN ('member', 'officer')), max_uses INTEGER NOT NULL CHECK (max_uses BETWEEN 1 AND 20), used_count INTEGER NOT NULL DEFAULT 0, expires_at INTEGER NOT NULL, created_by TEXT NOT NULL, created_at INTEGER NOT NULL, revoked_at INTEGER, revoked_by TEXT, last_used_at INTEGER);
      CREATE TABLE IF NOT EXISTS guild_join_requests (id TEXT PRIMARY KEY NOT NULL, guild_id INTEGER NOT NULL REFERENCES guilds(id) ON DELETE CASCADE, alias TEXT NOT NULL, invite_id TEXT NOT NULL, role TEXT NOT NULL, state TEXT NOT NULL DEFAULT 'pending' CHECK (state IN ('pending', 'approved', 'declined', 'expired')), requested_at INTEGER NOT NULL, decided_at INTEGER, decided_by TEXT, reason TEXT);
      CREATE TABLE IF NOT EXISTS guild_waitlist (guild_id INTEGER NOT NULL REFERENCES guilds(id) ON DELETE CASCADE, alias TEXT NOT NULL, joined_at INTEGER NOT NULL, offered_at INTEGER, PRIMARY KEY (guild_id, alias));
    `)
    ctx.addColumn('guilds', 'member_limit', 'INTEGER')
    ctx.addColumn('guilds', 'join_approval', 'INTEGER NOT NULL DEFAULT 0')
    ctx.createIndex('guild_invites_digest_idx', 'guild_invites', ['code_digest'], { unique: true })
    ctx.createIndex('guild_invites_guild_idx', 'guild_invites', ['guild_id'])
    ctx.createIndex('guild_join_requests_guild_idx', 'guild_join_requests', ['guild_id', 'state'])
  },
}
