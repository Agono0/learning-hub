/**
 * The device-local sync status record and diagnostics report (migration 217; spec
 * 12-history-sync HIS-033 status fields and HIS-049 sync diagnostics).
 *
 * Everything here is counts, timings, error codes and revisions: never row content, file
 * names or user text. Status is device-local and never synced (HIS-033 rule 6), so one
 * device's error does not alarm another. The table stays a singleton (id = 1).
 *
 * Recording is best-effort like the merge report log: a failed status write never fails or
 * hides the sync itself. Callers use `recordSyncAttempt` / `recordSyncSuccess` /
 * `recordSyncFailure` around `executeCloudSync`, and `getSyncDiagnostics` reads the report.
 */
import { getRawDb, type RawSqliteHandle } from './client'
import { presentTables } from './backup'
import { SKIP_TABLES } from './sync'
import { getSyncConfig } from './repos/sync-meta'
import {
  listMergeReports,
  listMergeConflicts,
  type MergeReport,
  type StoredMergeConflict,
} from './sync-report'

export type SyncAction = 'test' | 'pull' | 'push' | 'sync'

export interface SyncErrorEntry {
  at: string
  code: string
  message: string
}

/** Recent error history kept on the status row (HIS-049 rule 2). */
export const SYNC_ERROR_KEEP = 20
/** Longest stored error message. */
export const SYNC_ERROR_MESSAGE_MAX = 300

/**
 * Map an executeCloudSync failure to a stable machine-readable code. The raw message stays
 * available next to the code; the code lets a UI or a support engineer group failures without
 * parsing provider wording.
 */
export function classifySyncError(message: string): string {
  const m = message.toLowerCase()
  if (/select a cloud sync|no cloud sync/.test(m)) return 'no_provider'
  if (/decryption/.test(m)) return 'decryption_failed'
  if (/passphrase/.test(m)) return 'passphrase'
  if (/not valid json|invalid json|unexpected token|not a valid backup|invalid backup/.test(m))
    return 'invalid_snapshot'
  if (/integrity check|checksum/.test(m)) return 'integrity_failed'
  if (/401|403|unauthorized|forbidden|auth/.test(m)) return 'auth_failed'
  if (/429|rate.?limit/.test(m)) return 'rate_limited'
  if (/requires|format|url must|unknown table/.test(m)) return 'config'
  if (/fetch failed|network|econn|enotfound|etimedout|timeout|timed out|aborted|socket/.test(m))
    return 'network'
  if (/5\d\d|bad gateway|service unavailable/.test(m)) return 'provider_error'
  return 'unknown'
}

interface StatusRow {
  id: number
  last_attempt_at: string | null
  last_attempt_action: string | null
  last_success_at: string | null
  last_error_at: string | null
  last_error_code: string | null
  last_error_message: string | null
  key_version: number | null
  encryption_enabled: number
  provider: string
  recent_errors: string
  last_push_at: string | null
  last_push_payload_bytes: number | null
  last_push_tables: string | null
  updated_at: string
}

function readRow(raw: RawSqliteHandle): StatusRow | undefined {
  return raw.prepare('SELECT * FROM "sync_status" WHERE "id" = 1').get() as StatusRow | undefined
}

function parseErrors(raw: string): SyncErrorEntry[] {
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (e): e is SyncErrorEntry =>
        typeof e === 'object' &&
        e !== null &&
        typeof (e as SyncErrorEntry).at === 'string' &&
        typeof (e as SyncErrorEntry).code === 'string' &&
        typeof (e as SyncErrorEntry).message === 'string',
    )
  } catch {
    return []
  }
}

function writeRow(
  patch: Partial<Omit<StatusRow, 'id' | 'recent_errors'>> & { recent_errors?: string },
  raw: RawSqliteHandle,
): void {
  const current = readRow(raw)
  const merged: Omit<StatusRow, 'id'> = {
    last_attempt_at: current?.last_attempt_at ?? null,
    last_attempt_action: current?.last_attempt_action ?? null,
    last_success_at: current?.last_success_at ?? null,
    last_error_at: current?.last_error_at ?? null,
    last_error_code: current?.last_error_code ?? null,
    last_error_message: current?.last_error_message ?? null,
    key_version: current?.key_version ?? null,
    encryption_enabled: current?.encryption_enabled ?? 0,
    provider: current?.provider ?? 'none',
    recent_errors: current?.recent_errors ?? '[]',
    last_push_at: current?.last_push_at ?? null,
    last_push_payload_bytes: current?.last_push_payload_bytes ?? null,
    last_push_tables: current?.last_push_tables ?? null,
    updated_at: new Date().toISOString(),
    ...patch,
  }
  raw
    .prepare(
      `INSERT INTO "sync_status"
       ("id","last_attempt_at","last_attempt_action","last_success_at","last_error_at",
        "last_error_code","last_error_message","key_version","encryption_enabled","provider",
        "recent_errors","last_push_at","last_push_payload_bytes","last_push_tables","updated_at")
       VALUES (1,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
       ON CONFLICT("id") DO UPDATE SET
        "last_attempt_at" = excluded."last_attempt_at",
        "last_attempt_action" = excluded."last_attempt_action",
        "last_success_at" = excluded."last_success_at",
        "last_error_at" = excluded."last_error_at",
        "last_error_code" = excluded."last_error_code",
        "last_error_message" = excluded."last_error_message",
        "key_version" = excluded."key_version",
        "encryption_enabled" = excluded."encryption_enabled",
        "provider" = excluded."provider",
        "recent_errors" = excluded."recent_errors",
        "last_push_at" = excluded."last_push_at",
        "last_push_payload_bytes" = excluded."last_push_payload_bytes",
        "last_push_tables" = excluded."last_push_tables",
        "updated_at" = excluded."updated_at"`,
    )
    .run(
      merged.last_attempt_at,
      merged.last_attempt_action,
      merged.last_success_at,
      merged.last_error_at,
      merged.last_error_code,
      merged.last_error_message,
      merged.key_version,
      merged.encryption_enabled,
      merged.provider,
      merged.recent_errors,
      merged.last_push_at,
      merged.last_push_payload_bytes,
      merged.last_push_tables,
      merged.updated_at,
    )
}

export interface PushStats {
  payloadBytes: number
  /** Table name to rows sent. Counts only. */
  tables: Record<string, number>
}

/** Mark that a sync action started. */
export function recordSyncAttempt(
  action: SyncAction,
  at: Date = new Date(),
  raw: RawSqliteHandle = getRawDb(),
): void {
  writeRow({ last_attempt_at: at.toISOString(), last_attempt_action: action }, raw)
}

/**
 * Mark a sync action as succeeded. A success clears the standing error (the history in
 * `recentErrors` keeps it) but never erases the last success time (HIS-033 rule 4).
 */
export function recordSyncSuccess(
  input: {
    action: SyncAction
    provider: string
    encryptionEnabled: boolean
    /** 1 while encryption is on, null when off; rotation (HIS-048) takes over later. */
    keyVersion: number | null
    pushStats?: PushStats | null
    at?: Date
  },
  raw: RawSqliteHandle = getRawDb(),
): void {
  const at = (input.at ?? new Date()).toISOString()
  writeRow(
    {
      last_attempt_at: at,
      last_attempt_action: input.action,
      last_success_at: at,
      last_error_at: null,
      last_error_code: null,
      last_error_message: null,
      key_version: input.keyVersion,
      encryption_enabled: input.encryptionEnabled ? 1 : 0,
      provider: input.provider,
      ...(input.pushStats
        ? {
            last_push_at: at,
            last_push_payload_bytes: input.pushStats.payloadBytes,
            last_push_tables: JSON.stringify(input.pushStats.tables),
          }
        : {}),
    },
    raw,
  )
}

/** Mark a sync action as failed: classify the error, keep the newest SYNC_ERROR_KEEP entries. */
export function recordSyncFailure(
  input: {
    action: SyncAction
    error: unknown
    provider?: string
    encryptionEnabled?: boolean
    keyVersion?: number | null
    at?: Date
  },
  raw: RawSqliteHandle = getRawDb(),
): void {
  const at = (input.at ?? new Date()).toISOString()
  const message = (input.error instanceof Error ? input.error.message : String(input.error)).slice(
    0,
    SYNC_ERROR_MESSAGE_MAX,
  )
  const code = classifySyncError(message)
  const history = [{ at, code, message } satisfies SyncErrorEntry]
    .concat(parseErrors(readRow(raw)?.recent_errors ?? '[]'))
    .slice(0, SYNC_ERROR_KEEP)
  const stored = getSyncConfig({ maskSecrets: false, database: raw })
  writeRow(
    {
      last_attempt_at: at,
      last_attempt_action: input.action,
      last_error_at: at,
      last_error_code: code,
      last_error_message: message,
      key_version:
        input.keyVersion === undefined ? (readRow(raw)?.key_version ?? null) : input.keyVersion,
      encryption_enabled:
        input.encryptionEnabled === undefined
          ? stored.encryptionEnabled
            ? 1
            : 0
          : input.encryptionEnabled
            ? 1
            : 0,
      provider: input.provider ?? stored.provider,
      recent_errors: JSON.stringify(history),
    },
    raw,
  )
}

export interface SyncStatusView {
  /** never: no attempt recorded; error: standing error; success: last attempt worked. */
  state: 'never' | 'success' | 'error'
  lastAttemptAt: string | null
  lastAttemptAction: string | null
  lastSuccessAt: string | null
  lastError: SyncErrorEntry | null
  keyVersion: number | null
  encryptionEnabled: boolean
  provider: string
  recentErrors: SyncErrorEntry[]
}

export function getSyncStatus(raw: RawSqliteHandle = getRawDb()): SyncStatusView {
  const row = readRow(raw)
  const recentErrors = parseErrors(row?.recent_errors ?? '[]')
  const lastError: SyncErrorEntry | null =
    row?.last_error_at && row.last_error_code && row.last_error_message
      ? { at: row.last_error_at, code: row.last_error_code, message: row.last_error_message }
      : null
  return {
    state:
      !row?.last_attempt_at && !row?.last_success_at ? 'never' : lastError ? 'error' : 'success',
    lastAttemptAt: row?.last_attempt_at ?? null,
    lastAttemptAction: row?.last_attempt_action ?? null,
    lastSuccessAt: row?.last_success_at ?? null,
    lastError,
    keyVersion: row?.key_version ?? null,
    encryptionEnabled: row?.encryption_enabled === 1,
    provider: row?.provider ?? 'none',
    recentErrors,
  }
}

/** Timestamp columns mergeBackup's rowTimestamp reads, in the same priority order. */
const TIMESTAMP_COLUMNS = [
  'updated_at',
  'completed_at',
  'unlocked_at',
  'issued_at',
  'reviewed_at',
  'created_at',
] as const

/**
 * Pending changes (HIS-033 rule 2): rows whose local modification timestamp is newer than
 * the last successful sync, plus tombstoned deletions not yet pushed. Computed from the rows,
 * never a stored counter. NULL when this device has never synced: "never synced" and
 * "failed since Tuesday" must not look alike (rule 4), and a row total would say nothing.
 */
export function computePendingChanges(raw: RawSqliteHandle = getRawDb()): number | null {
  const stored = getSyncConfig({ maskSecrets: false, database: raw })
  const since = stored.lastSyncedAt
  if (!since) return null
  let pending = 0
  for (const table of presentTables(raw)) {
    if (SKIP_TABLES.has(table) || table === 'sync_status') continue
    if (table === 'sync_tombstones') continue // counted below against deleted_at
    const cols = raw.pragma(`table_info("${table}")`) as { name: string }[]
    const names = new Set(cols.map((c) => c.name))
    const column = TIMESTAMP_COLUMNS.find((c) => names.has(c))
    if (!column) continue
    const row = raw
      .prepare(`SELECT COUNT(*) AS n FROM "${table}" WHERE "${column}" > ?`)
      .get(since) as { n: number }
    pending += row.n
  }
  if (presentTables(raw).includes('sync_tombstones')) {
    const tombs = raw
      .prepare('SELECT COUNT(*) AS n FROM "sync_tombstones" WHERE "deleted_at" > ?')
      .get(since) as { n: number }
    pending += tombs.n
  }
  return pending
}

export interface SyncDiagnostics {
  generatedAt: string
  provider: string
  encryptionEnabled: boolean
  keyVersion: number | null
  /** The remote revision ids this device knows. */
  revision: string | null
  lastSyncedAt: string | null
  status: SyncStatusView
  /** Rows changed locally since the last successful sync; null when never synced. */
  pendingChanges: number | null
  /** The last push: payload size and rows sent per table. */
  lastPush: { at: string; payloadBytes: number | null; tables: Record<string, number> } | null
  /** The last merge into this device with its per-table breakdown. */
  lastMerge: MergeReport | null
  mergeTotals: { reports: number; failures: number; conflicts: number }
  /**
   * The newest settled conflicts, metadata only: the table, which side won, the column names that
   * differed and both timestamps. Never a row value, a record key or user text (rule 3).
   */
  recentConflicts: StoredMergeConflict[]
}

/** How many conflict records the diagnostics view carries. */
export const CONFLICT_VIEW_LIMIT = 10

/**
 * The sync health report (HIS-049): counts per table, timings, error codes and revisions.
 * Shape rule (rule 3): no row content, no file names, no user text — table names are schema
 * names, and a shape test pins the keys.
 */
export function getSyncDiagnostics(raw: RawSqliteHandle = getRawDb()): SyncDiagnostics {
  const stored = getSyncConfig({ maskSecrets: true, database: raw })
  const status = getSyncStatus(raw)
  const lastMerge = listMergeReports(1, raw)[0] ?? null
  const totals = raw
    .prepare(
      `SELECT COUNT(*) AS reports, COALESCE(SUM(CASE WHEN ok = 0 THEN 1 ELSE 0 END), 0) AS failures
       FROM "sync_merge_reports"`,
    )
    .get() as { reports: number; failures: number }
  const row = readRow(raw)
  return {
    generatedAt: new Date().toISOString(),
    provider: status.provider !== 'none' ? status.provider : stored.provider,
    encryptionEnabled: stored.encryptionEnabled,
    keyVersion: status.keyVersion,
    revision: stored.lastSyncRevision,
    lastSyncedAt: stored.lastSyncedAt,
    status,
    pendingChanges: computePendingChanges(raw),
    lastPush:
      row?.last_push_at != null
        ? {
            at: row.last_push_at,
            payloadBytes: row.last_push_payload_bytes,
            tables: JSON.parse(row.last_push_tables ?? '{}') as Record<string, number>,
          }
        : null,
    lastMerge,
    mergeTotals: {
      reports: totals.reports,
      failures: totals.failures,
      conflicts: listMergeConflicts(500, raw).length,
    },
    recentConflicts: listMergeConflicts(CONFLICT_VIEW_LIMIT, raw),
  }
}
