/**
 * 552, a subscription's end (spec 10.70 USB-001 rule 4).
 *
 * Unsubscribing is recorded, never erased: `ended_at` says when the learner left and `end_outcome`
 * says what they chose for the cards they had already imported ("keep" as a frozen local copy, or
 * "remove"). The row stays because "did I ever follow that deck, and what did I choose" is a real
 * question with a cheap answer, and because a hard delete would make the answer unknowable.
 *
 * 504 is reserved for the share-channel invite-expiry patch, which is written and waiting to land;
 * this one takes 505 so the two do not collide. Additive and idempotent.
 */
import type { Migration } from './runner'

export const subscriptionEndMigration: Migration = {
  id: 552,
  name: 'subscription-end',
  up(ctx) {
    ctx.addColumn('share_channel_subscriptions', 'ended_at', 'TEXT')
    ctx.addColumn('share_channel_subscriptions', 'end_outcome', 'TEXT')
    // The undo window's data: the removed card rows, held as JSON for UNSUBSCRIBE_UNDO_SECONDS so
    // "remove" can be undone with scheduling state intact (USB-002 rule 4). Cleared when the window
    // closes, so the window is a property of the data and not a promise the screen makes.
    ctx.addColumn('share_channel_subscriptions', 'removed_cards', 'TEXT')
  },
}
