import type { Migration } from './runner'

/**
 * 778, who graded a card (#6794). Number allocated in `docs/migrations/reserved.md`: this first went
 * up as 774, then as 776, and each number was taken by another lane while this pull request was open
 * - 774 by the mastery key (`774-mastery-key-workspace`, #7072) and 776 by the written quotes
 * (`billingQuotesMigration`, #7626). 775 is the promoted-project backfill and 777 is the
 * mastery-learner expand that will consume this column, so the per-learner card state row this one is
 * the first half of takes the next free number above 777 when it is built. A gap is fine; a duplicate
 * id is not.
 *
 * A member seat answers `403 not_owner` on every study route unless the route opts in
 * (`apps/web/src/lib/auth.ts:172`), and #6794 is the list of the 136 pages a member is offered whose
 * own reads refuse them. Opting a study route in was not expressible, because a review row cannot
 * say whose review it was: `revlog` and `revlog_undos` carry the workspace and the card, and the
 * learner is implied by the card's one scheduling row. Two seats in one workspace therefore shared
 * one review history as well as one schedule.
 *
 * One nullable `actor_id` on each of the two tables. Nullable for the reason 754 and 766 give: the
 * column has to exist before a writer can name a seat. NULL here has one meaning - the row was
 * written before this column existed, so it is not attributable - and no backfill can do better:
 * those rows were written while the install had one learner, and nothing on the row says who. A
 * single-device install keeps writing its own rows with an actor id from now on, because the owner
 * is a seat like any other; the older rows stay NULL rather than being credited to the owner by a
 * guess, which is 766's rule for the two focus tables it gave an `actor_id`.
 *
 * This is attribution, not isolation. `cards` still holds `due`, `state` and `reps`, so a review by
 * any seat still moves the queue for every seat in the workspace. The per-learner card state row
 * (next free number above 777) is what makes the queue per seat; until it lands this column answers
 * "who reviewed" and nothing more.
 *
 * Additive and idempotent: `addColumn` and `createIndex` check before they act, so a fresh database
 * (which gets the columns from the schema) runs this as a no-op.
 */
export const revlogActorAttributionMigration: Migration = {
  id: 778,
  name: 'revlog-actor-attribution',
  up(ctx) {
    ctx.addColumn('revlog', 'actor_id', 'TEXT')
    // The read this column serves first: one seat's own history, newest first.
    ctx.createIndex('revlog_actor_idx', 'revlog', ['actor_id', 'reviewed_at'])
    ctx.addColumn('revlog_undos', 'actor_id', 'TEXT')
  },
}
