/**
 * 038, host-side invite allowlist for invite-only channels.
 *
 * A hub that hosts an invite-only channel needs to know which invite tokens
 * it should accept. It stores only SHA-256 hashes, so a database leak cannot
 * be replayed as working invite links, and one row can be revoked without
 * rotating the creator's secret. Additive: existing databases get an empty
 * table, and fresh databases already have it from `schema.ts`.
 */
import type { Migration } from './runner'

export const shareChannelInvitesMigration: Migration = {
  id: 38,
  name: 'share-channel-invites',
  up(ctx) {
    ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "share_channel_invites" (
      "channel_id" TEXT NOT NULL,
      "token_hash" TEXT NOT NULL,
      "label" TEXT NOT NULL DEFAULT '',
      "created_at" TEXT NOT NULL,
      "revoked_at" TEXT,
      PRIMARY KEY("channel_id", "token_hash")
    );`)
    ctx.createIndex('share_channel_invites_channel_idx', 'share_channel_invites', ['channel_id'])
  },
}
