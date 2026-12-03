import type { Migration } from './runner'

/**
 * 540, who wrote a collaboration operation (spec 09 COL-010 rule 5: every applied remote operation
 * updates the block's `updated_at` and its activity entry, so history and co-editing agree).
 *
 *   collab_ops.actor_id  the settled principal that wrote the op, or null for rows written before
 *                        this migration. The activity entry needs a person, and the op row is the only
 *                        place the server knows one: the op JSON carries the replica id, which is a
 *                        browser, not a person.
 *
 * Additive and nullable: an old row reads as null and the read side says so rather than guessing an
 * actor from the replica. The column is not a foreign key on purpose - an op outlives the membership
 * that wrote it, and a deleted member must not delete the record of what they did.
 *
 * Number: 539 is the billing tables (C5), 541 the reading book (T2), 542 the certificate learner key
 * (AHMED-L36), so this is 540, the number the allocation table reserved for it.
 */
export const collabOpsActorMigration: Migration = {
  id: 540,
  name: 'collab-ops-actor',
  up(ctx) {
    ctx.addColumn('collab_ops', 'actor_id', 'TEXT')
  },
}
