import type { Migration, MigrationContext } from './runner'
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
const TABLES = ['platform_intake_log', 'import_manifests'] as const

/**
 * What the copy in `up()` did, per context: the owner it stamped rows with (null when the install
 * has no owner row, so nothing was copied), the rows it read and the rows it changed. `verify()`
 * cannot tell a row it wrote from one a request wrote before it without this (REL-1005, the shape
 * 742 and 754 use). Contexts are created per runner invocation, so the capture is consumed once.
 */
const copyCapture = new WeakMap<
  MigrationContext,
  { ownerId: string | null; compared: number; copied: number }
>()

export const intakeOwnerMigration: Migration = {
  id: 750,
  name: 'intake-owner',
  up(ctx) {
    ctx.addColumn('platform_intake_log', 'owner_id', 'TEXT')
    ctx.addColumn('import_manifests', 'owner_id', 'TEXT')
    const owner = ctx.hasTable('owner_identity')
      ? (ctx.raw.prepare('SELECT actor_id FROM owner_identity LIMIT 1').get() as
          { actor_id: string } | undefined)
      : undefined
    // No owner row: the install has no id to stamp rows with, so nothing is invented and nothing is
    // copied. The rows stay NULL, which is what they meant before this migration.
    const ownerId = owner?.actor_id ?? null
    let compared = 0
    let copied = 0
    if (ownerId !== null) {
      for (const table of TABLES) {
        if (!ctx.hasTable(table)) continue
        const counted = ctx.raw.prepare(`SELECT COUNT(*) AS n FROM "${table}"`).get() as {
          n?: number
        }
        compared += Number(counted?.n ?? 0)
        const run = ctx.raw
          .prepare(`UPDATE "${table}" SET owner_id = ? WHERE owner_id IS NULL`)
          .run(ownerId) as { changes?: number }
        copied += Number(run?.changes ?? 0)
      }
    }
    copyCapture.set(ctx, { ownerId, compared, copied })
  },
  /**
   * The copy's post-condition: every row in the two intake tables carries the install owner, and
   * none was left unattributed or stamped with a different principal. `IS NOT` is SQLite's
   * null-safe comparison, so a row that should hold the id and holds NULL is a mismatch.
   */
  verify(ctx): BackfillRun {
    const capture = copyCapture.get(ctx)
    copyCapture.delete(ctx)
    if (capture === undefined) throw new Error('750: missing pre-copy capture')
    let mismatched = 0
    const sampleIds: string[] = []
    if (capture.ownerId !== null) {
      for (const table of TABLES) {
        if (!ctx.hasTable(table)) continue
        const counted = ctx.raw
          .prepare(`SELECT COUNT(*) AS n FROM "${table}" WHERE owner_id IS NOT ?`)
          .get(capture.ownerId) as { n?: number }
        const count = Number(counted?.n ?? 0)
        mismatched += count
        if (count > 0 && sampleIds.length < 5) {
          const rows = ctx.raw
            .prepare(
              `SELECT id FROM "${table}" WHERE owner_id IS NOT ? ORDER BY id LIMIT ${5 - sampleIds.length}`,
            )
            .all(capture.ownerId) as { id: unknown }[]
          for (const row of rows) sampleIds.push(`${table}:${String(row.id)}`)
        }
      }
    }
    const ranAt = new Date().toISOString()
    const batches = capture.copied === 0 ? [] : [capture.copied]
    return {
      result: verifyBackfill({
        migration: 'intake-owner',
        compared: capture.compared,
        mismatched,
        sampleIds,
        batches,
        onCopy: false,
        ranAt,
      }),
      scanned: capture.compared,
      truncated: false,
      complete: true,
      onCopy: false,
      batches,
      ranAt,
    }
  },
}
