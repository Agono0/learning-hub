/**
 * The merge report log (migration 082): one row per merge of a backup or sync snapshot into this
 * device. Counts and the refusal message only, never row content. Device-local.
 *
 * `mergeBackupLogged` is the one entry point callers use so every merge leaves a row, whether it
 * worked or was refused. A failed log write never fails or hides the merge itself.
 */
import { randomUUID } from 'node:crypto'
import { getRawDb, type RawSqliteHandle } from './client'
import { ValidationError } from './review-service'
import { mergeBackup, type MergeConflict, type MergeResult, type MergeTableStat } from './sync'

export type MergeReportSource = 'restore-merge' | 'cloud-pull' | 'cloud-sync' | 'local-session'

/** The fixed set of reasons a merge is refused. Never a sentence: the words come from the reader's catalog. */
export type MergeFailureCode = 'payload' | 'storage' | 'unknown'

export interface MergeReport {
  id: string
  at: number
  source: MergeReportSource
  ok: boolean
  tablesProcessed: number
  inserted: number
  updated: number
  tombstoned: number
  rescheduledCards: number
  error: string | null
  /** Why the merge was refused, as a fixed code a sentence can be built from; null on older rows. */
  errorCode: MergeFailureCode | null
  /** Per-table breakdown of the merge (HIS-049); null on rows from before migration 217. */
  details: MergeTableStat[] | null
}

/** Newest rows kept; older ones are pruned on every write. */
export const MERGE_REPORT_KEEP = 200
/** Longest failure message stored. */
export const MERGE_REPORT_ERROR_MAX = 300

interface ReportRow {
  id: string
  at: number
  source: string
  ok: number
  tables_processed: number
  inserted: number
  updated: number
  tombstoned: number
  rescheduled_cards: number
  error: string | null
  error_code: string | null
  details: string | null
}

function toReport(r: ReportRow): MergeReport {
  return {
    id: r.id,
    at: r.at,
    source: r.source as MergeReportSource,
    ok: r.ok === 1,
    tablesProcessed: r.tables_processed,
    inserted: r.inserted,
    updated: r.updated,
    tombstoned: r.tombstoned,
    rescheduledCards: r.rescheduled_cards,
    error: r.error,
    errorCode: (r.error_code as MergeFailureCode | null) ?? null,
    details: parseDetails(r.details),
  }
}

function parseDetails(raw: string | null): MergeTableStat[] | null {
  if (!raw) return null
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return null
    return parsed.filter(
      (s): s is MergeTableStat =>
        typeof s === 'object' && s !== null && typeof (s as { table?: unknown }).table === 'string',
    )
  } catch {
    return null
  }
}

/**
 * Why a merge was refused, as a code. `ValidationError` is this package rejecting the payload;
 * anything carrying a SQLite code is the device failing to write; the rest is unexplained and says
 * so rather than guessing. The message itself is kept beside the code for support, never as the
 * sentence a person reads.
 */
export function mergeFailureCode(err: unknown): MergeFailureCode {
  if (err instanceof ValidationError) return 'payload'
  const code = (err as { code?: unknown } | null)?.code
  if (typeof code === 'string' && code.startsWith('SQLITE_')) return 'storage'
  return 'unknown'
}

export function recordMergeReport(
  input: {
    source: MergeReportSource
    result?: MergeResult
    error?: string
    errorCode?: MergeFailureCode
    at?: number
  },
  raw: RawSqliteHandle = getRawDb(),
): MergeReport {
  const id = randomUUID()
  const at = input.at ?? Date.now()
  const ok = input.result !== undefined && input.error === undefined
  const r = input.result
  const error = ok ? null : (input.error ?? 'merge failed').slice(0, MERGE_REPORT_ERROR_MAX)
  raw
    .prepare(
      `INSERT INTO "sync_merge_reports"
       ("id","at","source","ok","tables_processed","inserted","updated","tombstoned","rescheduled_cards","error","error_code","details")
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
    )
    .run(
      id,
      at,
      input.source,
      ok ? 1 : 0,
      r?.tablesProcessed ?? 0,
      r?.inserted ?? 0,
      r?.updated ?? 0,
      r?.tombstoned ?? 0,
      r?.rescheduledCards ?? 0,
      error,
      ok ? null : (input.errorCode ?? 'unknown'),
      r ? JSON.stringify(r.tables) : null,
    )
  raw
    .prepare(
      `DELETE FROM "sync_merge_reports" WHERE "id" NOT IN
       (SELECT "id" FROM "sync_merge_reports" ORDER BY "at" DESC, "rowid" DESC LIMIT ?)`,
    )
    .run(MERGE_REPORT_KEEP)
  return {
    id,
    at,
    source: input.source,
    ok,
    tablesProcessed: r?.tablesProcessed ?? 0,
    inserted: r?.inserted ?? 0,
    updated: r?.updated ?? 0,
    tombstoned: r?.tombstoned ?? 0,
    rescheduledCards: r?.rescheduledCards ?? 0,
    error,
    errorCode: ok ? null : (input.errorCode ?? 'unknown'),
    details: r?.tables ?? null,
  }
}

/** Newest first. The limit is clamped to 1..MERGE_REPORT_KEEP. */
export function listMergeReports(limit = 50, raw: RawSqliteHandle = getRawDb()): MergeReport[] {
  const n = Math.min(MERGE_REPORT_KEEP, Math.max(1, Math.floor(limit) || 1))
  const rows = raw
    .prepare(`SELECT * FROM "sync_merge_reports" ORDER BY "at" DESC, "rowid" DESC LIMIT ?`)
    .all(n) as ReportRow[]
  return rows.map(toReport)
}

export interface StoredMergeConflict extends MergeConflict {
  id: string
  reportId: string | null
  at: number
}

/** Newest conflict rows kept. */
export const MERGE_CONFLICT_KEEP = 500

export function recordMergeConflicts(
  conflicts: readonly MergeConflict[],
  reportId: string | null,
  raw: RawSqliteHandle = getRawDb(),
  at: number = Date.now(),
): number {
  if (conflicts.length === 0) return 0
  const ins = raw.prepare(
    `INSERT INTO "sync_merge_conflicts"
     ("id","report_id","at","table_name","winner","columns","incoming_at","local_at")
     VALUES (?,?,?,?,?,?,?,?)`,
  )
  for (const c of conflicts.slice(0, MERGE_CONFLICT_KEEP)) {
    ins.run(
      randomUUID(),
      reportId,
      at,
      c.table,
      c.winner,
      JSON.stringify(c.columns),
      c.incomingAt,
      c.localAt,
    )
  }
  raw
    .prepare(
      `DELETE FROM "sync_merge_conflicts" WHERE "id" NOT IN
       (SELECT "id" FROM "sync_merge_conflicts" ORDER BY "at" DESC, "rowid" DESC LIMIT ?)`,
    )
    .run(MERGE_CONFLICT_KEEP)
  return Math.min(conflicts.length, MERGE_CONFLICT_KEEP)
}

/** Newest first. The limit is clamped to 1..MERGE_CONFLICT_KEEP. */
export function listMergeConflicts(
  limit = 100,
  raw: RawSqliteHandle = getRawDb(),
): StoredMergeConflict[] {
  const n = Math.min(MERGE_CONFLICT_KEEP, Math.max(1, Math.floor(limit) || 1))
  const rows = raw
    .prepare(`SELECT * FROM "sync_merge_conflicts" ORDER BY "at" DESC, "rowid" DESC LIMIT ?`)
    .all(n) as {
    id: string
    report_id: string | null
    at: number
    table_name: string
    winner: string
    columns: string
    incoming_at: string
    local_at: string
  }[]
  return rows.map((r) => ({
    id: r.id,
    reportId: r.report_id,
    at: r.at,
    table: r.table_name,
    winner: r.winner === 'incoming' ? 'incoming' : 'local',
    columns: JSON.parse(r.columns) as string[],
    incomingAt: r.incoming_at,
    localAt: r.local_at,
  }))
}

/**
 * Runs mergeBackup and logs the outcome. The original result or error is returned or rethrown.
 *
 * `onConflict` is optional and additive: the report and its conflict rows are written whether or
 * not a callback is passed, so a caller that wants the conflicts as they are found does not take
 * the log away from everyone else. Order is deliberate: the log's copy is collected first and the
 * caller's callback runs second, so a callback that throws cannot cost the report a conflict it
 * had already seen.
 */
export async function mergeBackupLogged(
  data: unknown,
  source: MergeReportSource,
  raw: RawSqliteHandle = getRawDb(),
  onConflict?: (conflict: MergeConflict) => void,
): Promise<MergeResult & { reportId: string | null }> {
  let result: MergeResult
  const conflicts: MergeConflict[] = []
  try {
    result = await mergeBackup(data, raw, {
      onConflict: (c) => {
        if (conflicts.length < MERGE_CONFLICT_KEEP) conflicts.push(c)
        onConflict?.(c)
      },
    })
  } catch (err) {
    try {
      recordMergeReport(
        {
          source,
          error: err instanceof Error ? err.message : String(err),
          errorCode: mergeFailureCode(err),
        },
        raw,
      )
    } catch {
      // The log must never hide the real failure.
    }
    throw err
  }
  let reportId: string | null = null
  try {
    reportId = recordMergeReport({ source, result }, raw).id
    recordMergeConflicts(conflicts, reportId, raw)
  } catch {
    // A failed log write does not undo a merge that already committed.
  }
  return { ...result, reportId }
}
