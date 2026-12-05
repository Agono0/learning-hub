/**
 * 549, the deck a channel came from (spec 10.109 rule 6).
 *
 * A channel published from a library deck remembers which deck. Deleting that
 * deck closes its channels first, in the same confirm, so no channel outlives
 * its deck. Additive and nullable: channels published before this simply have
 * no source, and nothing guesses one.
 */
import type { Migration } from './runner'

export const channelSourceDeckMigration: Migration = {
  id: 549,
  name: 'channel-source-deck',
  up(ctx) {
    ctx.addColumn('share_channel_manifests', 'source_deck_id', 'INTEGER')
  },
}
