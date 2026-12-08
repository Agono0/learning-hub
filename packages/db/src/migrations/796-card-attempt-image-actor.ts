import type { Migration } from './runner'

/**
 * An attempt image says whose handwriting it is (#6794). Number 796, allocated in
 * `docs/migrations/reserved.md`.
 *
 * `card_attempt_images` stores a data URL per card, and `getLatestCardAttemptImage(cardId)` returned
 * the newest row for that card. That was the install's own view and correct while only one seat could
 * reach the route. The review surface now admits a member seat, and the same read answers "the latest
 * attempt for this card" - which, without an actor, is whoever drew last. A photograph of someone's
 * handwriting is the most personal thing in the study spine, so the row has to say whose it is
 * before the door opens rather than after.
 *
 * The column is nullable and there is no backfill: a row written before this has no actor and cannot
 * be given one, so it means what a null means on `revlog` - the install's own, written before anyone
 * was attributable. The install's view keeps reading those; a member's read filters to their own.
 *
 * The index is `(card_id, actor_id)` because that is the read: the newest row for one card and one
 * seat. `card_attempt_images_card_id_idx` stays for the install's unfiltered read.
 *
 * Idempotent by shape: no table (a database that never created it) is a no-op, and a table that
 * already carries the column is left alone, so a second run cannot fail on a column that exists.
 */
export const cardAttemptImageActorMigration: Migration = {
  id: 796,
  name: 'card-attempt-image-actor',
  up(ctx) {
    if (!ctx.hasTable('card_attempt_images')) return
    if (ctx.hasColumn('card_attempt_images', 'actor_id')) return
    ctx.raw.exec(`ALTER TABLE "card_attempt_images" ADD COLUMN "actor_id" TEXT`)
    ctx.raw.exec(
      `CREATE INDEX IF NOT EXISTS "card_attempt_images_card_actor_idx" ON "card_attempt_images" ("card_id", "actor_id")`,
    )
  },
}
