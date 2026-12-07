import type { Migration } from './runner'

/**
 * 750, intake ownership: one owner column on each of the two platform-intake tables.
 *
 * The intake log and the import manifests were device-local and unscoped: the log could be emptied
 * by any caller that reached the route, and a batch id - a string the client chooses - was enough
 * to discard any batch. Both now record the principal that wrote them, and the repository scopes every
 * read and write to it.
 *
 * The backfill gives rows written before the column to the install owner, taken from
 * `owner_identity` the way 749 does it: an install with no owner row updates nothing rather than
 * inventing an id, and the update is idempotent (`WHERE owner_id IS NULL`), so a second run leaves
 * every row it already stamped alone. No index: every read is by owner over a table capped at 200
 * rows, or by (owner, batch) over a handful of batches.
 */
export const intakeOwnerMigration: Migration = {
  id: 750,
  name: 'intake-owner',
  up(ctx) {
    ctx.addColumn('platform_intake_log', 'owner_id', 'TEXT')
    ctx.addColumn('import_manifests', 'owner_id', 'TEXT')
    ctx.raw.exec(`
      UPDATE platform_intake_log
         SET owner_id = (SELECT actor_id FROM owner_identity LIMIT 1)
       WHERE owner_id IS NULL;

      UPDATE import_manifests
         SET owner_id = (SELECT actor_id FROM owner_identity LIMIT 1)
       WHERE owner_id IS NULL;
    `)
  },
}
