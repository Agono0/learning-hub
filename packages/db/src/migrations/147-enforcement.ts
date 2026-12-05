import type { Migration } from './runner'

/**
 * Slot 147 belongs to lane L9 (block 142 to 149). Enforcement actions and appeals (SOC-505): warn,
 * mute, suspend and content removal, each with the reason, who applied it and the expiry stated at
 * the time, plus one appeal per action with the moderator who decided it. Content removal is the
 * only action that cannot be undone.
 */
export const enforcementMigration: Migration = {
  id: 147,
  name: 'enforcement',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS enforcement_actions (id TEXT PRIMARY KEY NOT NULL, guild_id INTEGER NOT NULL, target TEXT NOT NULL, kind TEXT NOT NULL, reason TEXT NOT NULL, applied_by TEXT NOT NULL, expires_at INTEGER, appeal_state TEXT NOT NULL DEFAULT 'none', appeal_body TEXT, appeal_decided_by TEXT, appeal_decision TEXT, lifted_at INTEGER, lifted_by TEXT, created_at INTEGER NOT NULL);
    `)
    ctx.createIndex('enforcement_target_idx', 'enforcement_actions', ['guild_id', 'target', 'kind'])
    ctx.createIndex('enforcement_appeal_idx', 'enforcement_actions', ['guild_id', 'appeal_state'])
  },
}
