import type { Migration } from './runner'

/**
 * 779, whose capture it is (#2827) and what it should be called (#7589).
 *
 * Three nullable columns. `quick_captures` has 28 columns and `capture_attachments` eight, and none
 * of them names an actor, so a capture row cannot say whose it is - which is why 23 handlers in that
 * family answer from a principal the data cannot name. `title` is the other half: the capture API
 * stores `sourceTitle` as provenance (the file or page the text came from) and has nowhere to put the
 * name the item should carry, so `core/watch/naming.ts` cannot wire.
 *
 * Nullable with no default, like 640 and 641: the generic sync merge binds NULL for a column an older
 * device's row does not carry, and a NOT NULL column there fails the merge.
 *
 * **Backfill, and what NULL means.** `capture_attachments.owner_id` is recovered from its parent
 * capture, which is a real link rather than a guess. `quick_captures.owner_id` is recovered from
 * `owner_identity.actor_id` only when that table holds exactly one row - a single-owner install,
 * where every pre-existing capture was that person's - and is left NULL otherwise, because a
 * multi-seat install's older rows carry nothing that says which seat wrote them. A NULL owner is not
 * a wildcard: the read paths treat it as the install owner's rows, so an old capture stays visible to
 * the owner who made it and is never shown to a member. That rule is what keeps the handlers from
 * dereferencing an owner that was never recorded.
 *
 * Additive and idempotent.
 */
export const captureOwnerAndTitleMigration: Migration = {
  id: 779,
  name: 'capture-owner-and-title',
  up(ctx) {
    ctx.addColumn('quick_captures', 'owner_id', 'TEXT')
    ctx.addColumn('quick_captures', 'title', 'TEXT')
    ctx.addColumn('capture_attachments', 'owner_id', 'TEXT')

    // The single-owner install first, so an attachment can take its capture's owner below.
    if (ctx.hasTable('quick_captures') && ctx.hasTable('owner_identity')) {
      ctx.raw.exec(`UPDATE quick_captures
        SET owner_id = (SELECT actor_id FROM owner_identity)
        WHERE owner_id IS NULL AND (SELECT COUNT(*) FROM owner_identity) = 1`)
    }
    // An attachment belongs to its capture, so its owner is the capture's owner where that is known.
    if (ctx.hasTable('capture_attachments') && ctx.hasTable('quick_captures')) {
      ctx.raw.exec(`UPDATE capture_attachments
        SET owner_id = (
          SELECT owner_id FROM quick_captures WHERE quick_captures.id = capture_attachments.capture_id
        )
        WHERE owner_id IS NULL`)
    }
  },
}
