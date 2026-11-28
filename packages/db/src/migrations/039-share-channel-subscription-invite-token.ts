/**
 * 039, the subscriber's invite token on a channel subscription.
 *
 * Sync has to present the token the join link carried, including on a later
 * background sync where no link is in hand, so it lives with the
 * subscription. This is the SUBSCRIBER's copy; the host stores only hashes
 * (migration 038). Additive and nullable: link channels keep NULL.
 */
import type { Migration } from './runner'

export const shareChannelSubscriptionInviteToken: Migration = {
  id: 39,
  name: 'share-channel-subscription-invite-token',
  up(ctx) {
    ctx.addColumn('share_channel_subscriptions', 'invite_token', 'TEXT')
  },
}
