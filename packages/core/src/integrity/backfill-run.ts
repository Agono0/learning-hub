/**
 * Running a backfill's verification (spec 22.9, REL-1005 rules 1 to 8).
 *
 * The rules live in `./backfill-check`: what a verification states, when it blocks, and how a
 * concurrent write is recorded. This module is the part that reads the database, so the check is a
 * query the runner actually executes rather than a number a person types in.
 *
 * A spec names the table, the new column and the column it was copied from. The three statements
 * are generated from that one spec (`backfillQueries`), so the query a review reads and the query
 * the runner executes cannot drift (rule 1). The read is bounded (rule 6): a scan stops at `limit`,
 * and a scan that stopped early is reported as `truncated` rather than as a clean pass over rows it
 * never read, because "no mismatch in the first five thousand rows" is not "no mismatch". Any
 * mismatch blocks the contract step (rule 3), and the result is written beside the migration record
 * (rule 8) so a later question about a migration has an answer.
 *
 * Nothing here writes to the verified table: the only statement this module issues outside a SELECT
 * is the INSERT into `migration_verifications`.
 */
import {
  BACKFILL_SAMPLE_SIZE,
  verifyBackfill,
  type BackfillResult,
  type BackfillVerification,
} from './backfill-check'

/** The slice of a SQLite handle this module needs; both drivers satisfy it. */
export interface BackfillHandle {
  prepare(sql: string): {
    get(...params: unknown[]): unknown
    all(...params: unknown[]): unknown[]
    run(...params: unknown[]): unknown
  }
  exec(sql: string): void
}

/** One backfill, stated so the query can be generated and read in review (rule 1). */
export interface BackfillSpec {
  /** The migration's registered name, so a result points at the change that produced it. */
  readonly migration: string
  readonly table: string
  /** The column the backfill wrote. */
  readonly newColumn: string
  /** The column the value was copied from. */
  readonly sourceColumn: string
  /** Defaults to `id`. */
  readonly keyColumn?: string
  /** An extra predicate both statements share, when only part of the table was backfilled. */
  readonly where?: string
  /** The largest number of rows the mismatch scan reads (rule 6). */
  readonly limit?: number
  /** Rows per batch, when the backfill ran in batches, so the batch count is recorded (rule 5). */
  readonly batchSize?: number
}

/** Proposal, restated from rule 6: a check is bounded, and a bound it hit is reported. */
export const BACKFILL_SCAN_LIMIT = 5000

export const MIGRATION_VERIFICATIONS_TABLE = 'migration_verifications'

/** A quoted identifier, so a column named like a keyword is still a column. */
function ident(name: string): string {
  return `"${name.replace(/"/g, '""')}"`
}

export interface BackfillQueries {
  readonly compared: string
  readonly mismatched: string
  readonly sampleIds: string
  readonly limit: number
}

/**
 * Rule 1 and rule 2: the statements a verification runs, generated from its spec. `IS NOT` is
 * SQLite's null-safe inequality, so a NULL that should hold a value is a mismatch rather than an
 * unknown that silently compares false.
 */
export function backfillQueries(spec: BackfillSpec): BackfillQueries {
  const table = ident(spec.table)
  const key = ident(spec.keyColumn ?? 'id')
  const limit = Math.max(1, Math.floor(spec.limit ?? BACKFILL_SCAN_LIMIT))
  const scoped = spec.where ? ` WHERE ${spec.where}` : ''
  const disagreement = `${ident(spec.newColumn)} IS NOT ${ident(spec.sourceColumn)}`
  // One bounded read, in key order, and the disagreement is judged on the rows that read returned.
  // A LIMIT over "rows that disagree" would read past the bound to find them, which is the opposite
  // of a bounded check: this way `scanned` is the number of rows actually read.
  const scan = `SELECT ${key} AS id, ${disagreement} AS bad FROM ${table}${scoped} ORDER BY ${key} LIMIT ${limit}`
  return {
    compared: `SELECT COUNT(*) AS n FROM ${table}${scoped}`,
    mismatched: `SELECT COUNT(*) AS n FROM (${scan}) WHERE bad`,
    sampleIds: `SELECT id FROM (${scan}) WHERE bad ORDER BY id LIMIT ${BACKFILL_SAMPLE_SIZE}`,
    limit,
  }
}

export interface BackfillRun {
  /** What the rules module made of the numbers. */
  readonly result: BackfillResult
  /** Rows the mismatch scan read. */
  readonly scanned: number
  /** True when the scan stopped at its limit before the table ended. */
  readonly truncated: boolean
  /** False when the check did not read the whole table; an incomplete check never passes. */
  readonly complete: boolean
  /** True when this run was against a copy rather than production (rule 4). */
  readonly onCopy: boolean
  /** Per-batch row counts, so a skipped batch stays visible after the run (rule 5). */
  readonly batches: readonly number[]
  /** When the check ran, recorded with it (rule 8). */
  readonly ranAt: string
}

export interface BackfillRunOptions {
  /** True when this run is against a copy rather than production (rule 4). */
  readonly onCopy?: boolean
  readonly now?: () => Date
  /** Per-batch row counts, when the caller knows them; otherwise derived from `batchSize`. */
  readonly batches?: readonly number[]
}

function count(handle: BackfillHandle, sql: string): number {
  const row = handle.prepare(sql).get() as { n?: number } | undefined
  const value = Number(row?.n ?? 0)
  return Number.isFinite(value) && value > 0 ? Math.floor(value) : 0
}

/** Rule 5: a batch size gives the count; without one the whole table is a single batch. */
export function batchCounts(scanned: number, batchSize?: number): readonly number[] {
  if (!batchSize || batchSize <= 0) return [scanned]
  const full = Math.floor(scanned / batchSize)
  const rest = scanned % batchSize
  return Array.from({ length: full }, () => batchSize).concat(rest > 0 ? [rest] : [])
}

/**
 * Rule 2, 5 and 6: read the table, state what was compared, what disagreed and the first five ids,
 * and say plainly when the scan was cut short.
 */
export function runBackfill(
  handle: BackfillHandle,
  spec: BackfillSpec,
  options: BackfillRunOptions = {},
): BackfillRun {
  const queries = backfillQueries(spec)
  const compared = count(handle, queries.compared)
  const scanned = Math.min(compared, queries.limit)
  const mismatched = count(handle, queries.mismatched)
  const sampleIds = (handle.prepare(queries.sampleIds).all() as { id: unknown }[]).map((row) =>
    String(row.id),
  )
  const truncated = compared > scanned
  const verification: BackfillVerification = {
    migration: spec.migration,
    compared: scanned,
    mismatched: Math.min(mismatched, scanned),
    sampleIds,
    batches: options.batches ?? batchCounts(scanned, spec.batchSize),
    onCopy: options.onCopy ?? false,
    ranAt: (options.now ?? (() => new Date()))().toISOString(),
  }
  return {
    result: verifyBackfill(verification),
    scanned,
    truncated,
    complete: !truncated,
    onCopy: verification.onCopy,
    batches: verification.batches ?? [],
    ranAt: verification.ranAt,
  }
}

/** Rule 3, and rule 6 read together: a mismatch blocks, and so does a check that never finished. */
export function blocksContractStep(run: BackfillRun): boolean {
  return run.result.blocksContractStep || !run.complete
}

/** Rule 8: the table the result is kept in. Created by the runner beside `schema_migrations`. */
export function ensureBackfillRecordTable(handle: BackfillHandle): void {
  handle.exec(`CREATE TABLE IF NOT EXISTS ${ident(MIGRATION_VERIFICATIONS_TABLE)} (
    "id" INTEGER PRIMARY KEY AUTOINCREMENT,
    "migration" TEXT NOT NULL,
    "compared" INTEGER NOT NULL,
    "mismatched" INTEGER NOT NULL,
    "sample_ids" TEXT NOT NULL,
    "batch_count" INTEGER NOT NULL,
    "batches" TEXT NOT NULL,
    "truncated" INTEGER NOT NULL,
    "verdict" TEXT NOT NULL,
    "on_copy" INTEGER NOT NULL,
    "ran_at" TEXT NOT NULL
  );`)
  handle.exec(
    `CREATE INDEX IF NOT EXISTS ${ident('migration_verifications_migration_idx')} ON ${ident(
      MIGRATION_VERIFICATIONS_TABLE,
    )}(${ident('migration')}, ${ident('ran_at')});`,
  )
}

/** Rule 8: one row per run, readable beside the migration's own row. */
export function recordBackfillResult(handle: BackfillHandle, run: BackfillRun): void {
  const { result } = run
  handle
    .prepare(
      `INSERT INTO ${ident(MIGRATION_VERIFICATIONS_TABLE)}
        ("migration", "compared", "mismatched", "sample_ids", "batch_count", "batches", "truncated", "verdict", "on_copy", "ran_at")
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      result.migration,
      result.compared,
      result.mismatched,
      JSON.stringify(result.sampleIds),
      result.batchCount,
      JSON.stringify(run.batches ?? []),
      run.truncated ? 1 : 0,
      blocksContractStep(run) ? 'blocked' : 'pass',
      run.onCopy ? 1 : 0,
      run.ranAt,
    )
}

/** Thrown when a verification blocks; the runner re-throws it after the migration rolled back. */
export class BackfillBlockedError extends Error {
  constructor(
    readonly migration: string,
    readonly run: BackfillRun,
  ) {
    super(
      `backfill verification for "${migration}" blocks the migration: ${run.result.mismatched} of ${run.result.compared} rows disagree${
        run.complete ? '' : `, and the scan stopped at ${run.scanned} rows`
      }`,
    )
    this.name = 'BackfillBlockedError'
  }
}
