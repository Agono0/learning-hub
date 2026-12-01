import type { Migration } from './runner'

/**
 * Slot 114 belongs to lane L9 (block 112 to 117). Study buddies (SOC-1001 to 1004): a pairing by
 * invite and accept, the four visibility switches each side keeps for what the other sees, and
 * peer checks with one fixed verdict. No card text, grade or note column exists on these tables.
 * Every step is idempotent.
 */
export const studyBuddiesMigration: Migration = {
  id: 114,
  name: 'study-buddies',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS buddy_pairings (id TEXT PRIMARY KEY NOT NULL, course_id TEXT NOT NULL, inviter TEXT NOT NULL, invitee TEXT NOT NULL, state TEXT NOT NULL DEFAULT 'invited' CHECK (state IN ('invited', 'active', 'ended')), last_active_at INTEGER NOT NULL, ended_by TEXT, created_at INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS buddy_share (pairing_id TEXT NOT NULL REFERENCES buddy_pairings(id) ON DELETE CASCADE, alias TEXT NOT NULL, course_name INTEGER NOT NULL DEFAULT 1, days_studied INTEGER NOT NULL DEFAULT 1, items_done INTEGER NOT NULL DEFAULT 1, streak INTEGER NOT NULL DEFAULT 1, PRIMARY KEY (pairing_id, alias));
      CREATE TABLE IF NOT EXISTS buddy_peer_checks (id TEXT PRIMARY KEY NOT NULL, pairing_id TEXT NOT NULL REFERENCES buddy_pairings(id) ON DELETE CASCADE, sender TEXT NOT NULL, body TEXT NOT NULL, created_at INTEGER NOT NULL, verdict TEXT CHECK (verdict IN ('looks_right', 'missing_something', 'unclear', 'cannot_tell')), comment TEXT, closed_at INTEGER);
    `)
    ctx.createIndex('buddy_pairings_invitee_idx', 'buddy_pairings', ['invitee', 'state'])
    ctx.createIndex('buddy_pairings_inviter_idx', 'buddy_pairings', ['inviter', 'state'])
    ctx.createIndex('buddy_checks_pairing_idx', 'buddy_peer_checks', ['pairing_id', 'closed_at'])
  },
}
