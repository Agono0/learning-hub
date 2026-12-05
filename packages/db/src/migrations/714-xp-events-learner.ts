import type { Migration } from './runner'

/**
 * Who earned an XP award (spec 08, the XP economy). Number 714, after 713.
 *
 * `xp_events` was the one counter in the product with no owner: every row was an installation's XP,
 * so a learner's total was the total of everyone who had ever used the app on that database, and a
 * second learner finishing a lesson was told they had earned nothing because the first one had got
 * there before them. The award path now names a learner.
 *
 * The column is nullable on purpose. Every row written before this migration is unattributable:
 * `meta` carries a lesson id, a date or a key and never a person, and no other table can join an
 * award to one. Assigning those rows to whoever happens to be reading would be a migration that
 * invents an owner, which is worse than one that leaves them unowned and says so. They stay in the
 * ledger, they appear in no personal total, and three producers that have no learner in scope (boss
 * bounties, achievements, league round wins) keep writing NULL for the same reason.
 *
 * Additive and idempotent: a fresh database gets the column and index from schema.ts, an existing one
 * here.
 */
export const xpEventsLearnerMigration: Migration = {
  id: 714,
  name: 'xp-events-learner',
  up(ctx) {
    ctx.addColumn('xp_events', 'user_id', 'TEXT')
    ctx.createIndex('xp_events_user_idx', 'xp_events', ['user_id'])
  },
}
