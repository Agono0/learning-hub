import type { Migration } from './runner'
import type { BackfillRun } from '@learning-hub/core/integrity/backfill-run'
import { verifyBackfill } from '@learning-hub/core/integrity/backfill-check'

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
const MIGRATION = 'intake-owner'

/** The two tables the copy stamps, each with the key a sample id is named by. */
const COPIED = [
  { table: 'platform_intake_log', key: 'id' },
  { table: 'import_manifests', key: 'batch_id' },
] as const

export const intakeOwnerMigration: Migration = {
  id: 750,
  name: 'intake-owner',
  up(ctx) {
    ctx.addColumn('platform_intake_log', 'owner_id', 'TEXT')
    ctx.addColumn('import_manifests', 'owner_id', 'TEXT')
    // The owner comes from `owner_identity`, and a migration only brings existing tables up to
    // `schema.ts`: without that table there is no owner to stamp, and reading it throws and takes
    // the whole migration run down (#6684).
    if (!ctx.hasTable('owner_identity')) return
    for (const { table } of COPIED) {
      if (!ctx.hasTable(table)) continue
      ctx.raw
        .prepare(
          `UPDATE "${table}"
              SET owner_id = (SELECT actor_id FROM owner_identity LIMIT 1)
            WHERE owner_id IS NULL`,
        )
        .run()
    }
  },
  /**
   * REL-1005: the copy gave every row without an owner the install owner, so after it every row
   * holds exactly that id - and `IS NOT` is null-safe, so an install with no `owner_identity` row
   * is checked against the NULL the copy left rather than passing by comparing nothing.
   *
   * Both tables are compared whole rather than only the rows the copy touched: the column did not
   * exist before this step, so no row can carry a value the copy did not write.
   */
  verify(ctx): BackfillRun {
    // No owner table means `up` stamped nothing, so the value every row is compared against is the
    // NULL the copy left, not a lookup that cannot run.
    const owner = ctx.hasTable('owner_identity')
      ? ((
          ctx.raw.prepare('SELECT actor_id FROM owner_identity LIMIT 1').get() as
            { actor_id?: string } | undefined
        )?.actor_id ?? null)
      : null
    let compared = 0
    let mismatched = 0
    const sampleIds: string[] = []
    for (const { table, key } of COPIED) {
      if (!ctx.hasTable(table)) continue
      const total = ctx.raw.prepare(`SELECT COUNT(*) AS n FROM "${table}"`).get() as { n?: number }
      compared += Number(total?.n ?? 0)
      const bad = ctx.raw
        .prepare(`SELECT "${key}" AS id FROM "${table}" WHERE owner_id IS NOT ? ORDER BY "${key}"`)
        .all(owner) as { id: unknown }[]
      mismatched += bad.length
      for (const row of bad.slice(0, Math.max(0, 5 - sampleIds.length))) {
        sampleIds.push(`${table}/${String(row.id)}`)
      }
    }
    const ranAt = new Date().toISOString()
    const batches = compared === 0 ? [] : [compared]
    return {
      result: verifyBackfill({
        migration: MIGRATION,
        compared,
        mismatched,
        sampleIds,
        batches,
        onCopy: false,
        ranAt,
      }),
      scanned: compared,
      truncated: false,
      complete: true,
      onCopy: false,
      batches,
      ranAt,
    }
  },
}
