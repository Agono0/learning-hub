/**
 * Local vault access log (ENC-038). Device local, never synced or exported, and readable
 * only while the vault is unlocked.
 *
 * The nine actions ENC-038 names are here, plus `clipboard_clear` (ENC-094 rule 6) and
 * `reveal` (ENC-098 rule 5), which two later rules require and the list predates.
 *
 * A row carries the action, the item id and field when they apply, and a time. It has no
 * room for a value: the shape is fixed and anything else handed in is dropped.
 */
export const ACCESS_LOG_ACTIONS = [
  'unlock',
  'unlock_failed',
  'lock',
  'copy',
  'item_created',
  'item_updated',
  'item_deleted',
  'export',
  'import',
  'clipboard_clear',
  'reveal',
  'recovery_confirmed',
] as const

export type AccessAction = (typeof ACCESS_LOG_ACTIONS)[number]

/** Rows kept per device. Reached only by very heavy use; the oldest go first. */
export const ACCESS_LOG_MAX_ROWS = 500
export const ACCESS_LOG_RETENTION_DAYS = 90
export const ACCESS_LOG_RETENTION_MS = ACCESS_LOG_RETENTION_DAYS * 24 * 3600 * 1000
/** Failed unlock rows are capped to one a minute so a burst cannot bury the rest. */
export const FAILED_ROW_MIN_GAP_MS = 60_000

export interface AccessRow {
  action: AccessAction
  at: number
  itemId?: string
  field?: string
}

interface LogStore {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

function isAction(v: unknown): v is AccessAction {
  return typeof v === 'string' && (ACCESS_LOG_ACTIONS as readonly string[]).includes(v)
}

/** Keeps only the four known fields, so a value cannot be smuggled into a row. */
export function sanitizeRow(input: Record<string, unknown>): AccessRow | null {
  if (!isAction(input.action) || typeof input.at !== 'number' || !Number.isFinite(input.at)) {
    return null
  }
  const row: AccessRow = { action: input.action, at: input.at }
  if (typeof input.itemId === 'string' && input.itemId !== '') row.itemId = input.itemId
  if (typeof input.field === 'string' && input.field !== '') row.field = input.field
  return row
}

/** Reads the log, dropping rows past the retention window. */
export function readAccessLog(store: LogStore, key: string, now: number): AccessRow[] {
  let raw: unknown
  try {
    raw = JSON.parse(store.getItem(key) ?? '[]')
  } catch {
    return []
  }
  if (!Array.isArray(raw)) return []
  const cutoff = now - ACCESS_LOG_RETENTION_MS
  const rows: AccessRow[] = []
  for (const item of raw) {
    const row =
      item && typeof item === 'object' ? sanitizeRow(item as Record<string, unknown>) : null
    if (row && row.at >= cutoff) rows.push(row)
  }
  return rows
}

/** True when a failed unlock may be written: no failed row in the last minute. */
export function acceptsFailedRow(rows: readonly AccessRow[], at: number): boolean {
  for (let i = rows.length - 1; i >= 0; i--) {
    const row = rows[i]
    if (row.action !== 'unlock_failed') continue
    return at - row.at >= FAILED_ROW_MIN_GAP_MS
  }
  return true
}

/** Appends a row, prunes the window and caps the length. Returns the stored rows. */
export function appendAccessRow(store: LogStore, key: string, row: AccessRow): AccessRow[] {
  const clean = sanitizeRow(row as unknown as Record<string, unknown>)
  if (!clean) return readAccessLog(store, key, row.at)
  const rows = readAccessLog(store, key, row.at)
  if (clean.action === 'unlock_failed' && !acceptsFailedRow(rows, clean.at)) return rows
  rows.push(clean)
  const kept = rows.slice(-ACCESS_LOG_MAX_ROWS)
  store.setItem(key, JSON.stringify(kept))
  return kept
}
