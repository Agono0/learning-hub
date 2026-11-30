/**
 * The merge report log (migration 082): one row per merge of a backup or sync snapshot into this
 * device. Counts and the refusal message only, never row content. Device-local.
 *
 * `mergeBackupLogged` is the one entry point callers use so every merge leaves a row, whether it
 * worked or was refused. A failed log write never fails or hides the merge itself.
 */
import { randomUUID } from 'node:crypto'
import { getRawDb, type RawSqliteHandle } from './index'
import { mergeBackup, type MergeResult } from './sync'

export type MergeReportSource = 'restore-merge' | 'cloud-pull' | 'cloud-sync'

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
  }
}

export function recordMergeReport(
  input: {
    source: MergeReportSource
    result?: MergeResult
    error?: string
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
       ("id","at","source","ok","tables_processed","inserted","updated","tombstoned","rescheduled_cards","error")
       VALUES (?,?,?,?,?,?,?,?,?,?)`,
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

/** Runs mergeBackup and logs the outcome. The original result or error is returned or rethrown. */
export async function mergeBackupLogged(
  data: unknown,
  source: MergeReportSource,
  raw: RawSqliteHandle = getRawDb(),
): Promise<MergeResult & { reportId: string | null }> {
  let result: MergeResult
  try {
    result = await mergeBackup(data, raw)
  } catch (err) {
    try {
      recordMergeReport({ source, error: err instanceof Error ? err.message : String(err) }, raw)
    } catch {
      // The log must never hide the real failure.
    }
    throw err
  }
  let reportId: string | null = null
  try {
    reportId = recordMergeReport({ source, result }, raw).id
  } catch {
    // A failed log write does not undo a merge that already committed.
  }
  return { ...result, reportId }
}
