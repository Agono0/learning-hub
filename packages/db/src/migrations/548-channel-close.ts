/**
 * 548, a channel's close mark (spec 10.109 WDN-001).
 *
 * Two nullable columns: the host records when it closed a channel, and the
 * subscriber records when a sync found it closed. Both additive; nothing is
 * rewritten, because a takedown never reaches into a learner's copy.
 */
import type { Migration } from './runner'

export const channelCloseMigration: Migration = {
  id: 548,
  name: 'channel-close',
  up(ctx) {
    ctx.addColumn('share_channel_manifests', 'closed_at', 'TEXT')
    ctx.addColumn('share_channel_subscriptions', 'closed_at', 'TEXT')
  },
}
