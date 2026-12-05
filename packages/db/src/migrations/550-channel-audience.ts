/**
 * 550, a channel's reach record (spec 10.109 WDN-002).
 *
 * One table for the opaque subscriber ids a host has served, plus the id a
 * subscription presents when it syncs. Both additive; nothing existing is
 * rewritten, and no row here can point at a person: the id is generated on the
 * subscriber's side and never carries a handle.
 */
import type { Migration } from './runner'

export const channelAudienceMigration: Migration = {
  id: 550,
  name: 'channel-audience',
  up(ctx) {
    ctx.raw.exec(`
      CREATE TABLE IF NOT EXISTS "share_channel_host_subscribers" (
        "channel_id" text NOT NULL,
        "subscriber_id" text NOT NULL,
        "first_seen_at" text NOT NULL,
        "last_seen_at" text NOT NULL,
        PRIMARY KEY ("channel_id", "subscriber_id")
      )
    `)
    ctx.addColumn('share_channel_subscriptions', 'subscriber_id', 'TEXT')
  },
}
