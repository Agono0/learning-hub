import type { Migration, MigrationContext } from './runner'
import type { BackfillRun } from '@learning-hub/core/integrity/backfill-run'
import { verifyBackfill } from '@learning-hub/core/integrity/backfill-check'

/**
 * 810, the install's own rows stop being spelled `'local'` (#8304). Number allocated in
 * `docs/migrations/reserved.md`.
 *
 * `null` is the one spelling of "no workspace". Today the install's own rows carry two: `null` where
 * the writer takes `writeScope`'s answer, and `'local'` in the reading and exam families, which is
 * `LOCAL_WORKSPACE_ID` in `plans-usage.ts` and `EXAM_WORKSPACE_DEFAULT` in `exam-profiles.ts`. A
 * filter that matches one spelling misses every row written in the other, and the miss is invisible:
 * the row exists, the query is right, and the list comes back short. #8411 made every reader match
 * both, so nothing is broken while this runs; this is the step that makes the second spelling stop
 * existing.
 *
 * **This step rewrites only the columns that can already hold NULL.** Of the 238 `workspace_id`
 * columns in the schema, 112 are `NOT NULL` and 126 are nullable; a rewrite of a `NOT NULL` column
 * would either be refused by SQLite or need the table rebuilt, and a rebuild belongs in the contract
 * step (816) beside the drop of the constraint, so that a table is never left in the new shape with
 * the old rows still in it. The 112 are named there as the remaining gap, and the seven tables the
 * writers in flight reach are the ones 816 rebuilds.
 *
 * **Idempotent by shape.** The rewrite is `UPDATE … WHERE "workspace_id" = 'local'`, which finds
 * nothing the second time; the table list is read from `sqlite_master` and each column's
 * nullability from `PRAGMA table_info`, so a database that has already been through this step, or
 * one that never had the column, is a no-op rather than an error.
 *
 * **What the record holds, and how to read it.** `migration_verifications` keeps `compared` (rows
 * that held `'local'`), `mismatched` (rows that still do afterwards, which must be zero or the
 * runner throws and rolls the step back) and `batches` (rows rewritten, one entry per table that had
 * any, in `sqlite_master` name order). `batches` carries counts and not table names, so the mapping
 * is that order; the count query, run against the database before this migration, reproduces it:
 *
 * ```sql
 * SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name;
 * ```
 *
 * with `SELECT COUNT(*) FROM "<name>" WHERE "workspace_id" = 'local'` for each table whose
 * `workspace_id` is nullable.
 */
const MIGRATION = 'local-workspace-backfill'
const LOCAL = 'local'

interface Rewritten {
  readonly table: string
  readonly rows: number
}

/**
 * The rows this run rewrote, so `verify` can say how many were compared. `up` and `verify` run in
 * the same transaction on the same context, and a migration that copies data has no other way to
 * carry a before-count across the two: the rows are already rewritten by the time the check runs.
 */
let lastRun: readonly Rewritten[] = []

const quote = (identifier: string) => `"${identifier.replace(/"/g, '""')}"`

function nullableWorkspaceTables(ctx: MigrationContext): string[] {
  const tables = ctx.raw
    .prepare(
      `SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name`,
    )
    .all() as { name: string }[]
  const nullable: string[] = []
  for (const { name } of tables) {
    const columns = ctx.raw.pragma(`table_info(${quote(name)})`) as { name: string; notnull: number }[]
    const column = columns.find((c) => c.name === 'workspace_id')
    if (column && column.notnull === 0) nullable.push(name)
  }
  return nullable
}

function countLocal(ctx: MigrationContext, table: string): number {
  const row = ctx.raw
    .prepare(`SELECT COUNT(*) AS n FROM ${quote(table)} WHERE "workspace_id" = ?`)
    .get(LOCAL) as { n?: number } | undefined
  const value = Number(row?.n ?? 0)
  return Number.isFinite(value) && value > 0 ? Math.floor(value) : 0
}

export const localWorkspaceBackfillMigration: Migration = {
  id: 810,
  name: MIGRATION,
  up(ctx: MigrationContext) {
    const rewritten: Rewritten[] = []
    for (const table of nullableWorkspaceTables(ctx)) {
      const rows = countLocal(ctx, table)
      if (rows === 0) continue
      ctx.raw
        .prepare(`UPDATE ${quote(table)} SET "workspace_id" = NULL WHERE "workspace_id" = ?`)
        .run(LOCAL)
      rewritten.push({ table, rows })
    }
    lastRun = rewritten
  },
  verify(ctx: MigrationContext): BackfillRun {
    const rewritten = new Map(lastRun.map((r) => [r.table, r.rows] as const))
    let compared = 0
    let mismatched = 0
    const sampleIds: string[] = []
    const batches: number[] = []
    for (const table of nullableWorkspaceTables(ctx)) {
      const rows = rewritten.get(table) ?? 0
      const left = countLocal(ctx, table)
      compared += rows
      mismatched += left
      batches.push(rows)
      if (left > 0 && sampleIds.length < 10) {
        try {
          const ids = ctx.raw
            .prepare(
              `SELECT rowid AS id FROM ${quote(table)} WHERE "workspace_id" = ? ORDER BY rowid LIMIT 5`,
            )
            .all(LOCAL) as { id: number | string }[]
          for (const { id } of ids) sampleIds.push(`${table}:${String(id)}`)
        } catch {
          // A WITHOUT ROWID table has no rowid to name; the count is the signal that matters.
        }
      }
    }
    const ranAt = new Date().toISOString()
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
