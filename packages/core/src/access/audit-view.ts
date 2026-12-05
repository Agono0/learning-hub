/**
 * Reading the audit log (PRM-041, PRM-045, PRM-046). Pure rules for filtering, ordering,
 * keyset paging, who sees which rows, empty states, and CSV and JSON export. The rows come
 * from `workspace_audit_log` (ADX-001 rule 10), which is append-only; nothing here writes.
 *
 * The hash chain, surface and actor attribution live in `./audit-chain` (PRM-043, PRM-044);
 * denied-attempt sampling lives in `./audit-denials` (PRM-047).
 */

export interface AuditRow {
  id: number
  workspaceId: string
  actor: string
  action: string
  target: string
  oldValue: unknown
  newValue: unknown
  /** ISO 8601, UTC. */
  at: string
  /** PRM-044. Rows written before 415 have none; readers treat them as `principal` on `web`. */
  actorType?: string
  actorTokenId?: string | null
  onBehalfOf?: string | null
  surface?: string
  surfaceDetail?: string | null
  /** PRM-042: a plain-text snapshot, so a deleted target still reads. */
  targetTitle?: string | null
  /** PRM-047: set on `denied` events. */
  capabilityId?: string | null
  /** Hashed client details, admins only and only when the workspace records them (PRM-040 rule 4). */
  clientMeta?: string | null
}

export interface AuditFilter {
  /** Several actors are allowed; filters combine with AND, values within one filter with OR. */
  actors?: readonly string[]
  actions?: readonly string[]
  target?: string
  /** Inclusive ISO bounds. */
  from?: string
  to?: string
}

export const AUDIT_RETENTION_DEFAULT_DAYS = 90
export const AUDIT_RETENTION_MIN_DAYS = 30
export const AUDIT_RETENTION_MAX_DAYS = 730
export const AUDIT_PAGE_DEFAULT = 50
export const AUDIT_PAGE_MAX = 200
export const AUDIT_EXPORT_MAX_ROWS = 100_000
export const AUDIT_VALUE_MAX_CHARS = 200

const DAY_MS = 86_400_000

export function clampRetentionDays(days: number | null | undefined): number {
  if (days === null || days === undefined || !Number.isFinite(days)) {
    return AUDIT_RETENTION_DEFAULT_DAYS
  }
  return Math.min(AUDIT_RETENTION_MAX_DAYS, Math.max(AUDIT_RETENTION_MIN_DAYS, Math.round(days)))
}

/**
 * PRM-045 rule 4: a range longer than the retention window is clamped to it and the screen
 * says so. A missing `to` means now. An inverted range is returned empty, never swapped.
 */
export function clampRange(
  from: string | undefined,
  to: string | undefined,
  retentionDays: number,
  nowMs: number,
): { from: string; to: string; clamped: boolean; inverted: boolean } {
  const earliestMs = nowMs - clampRetentionDays(retentionDays) * DAY_MS
  const toMs = to ? Date.parse(to) : nowMs
  const rawFrom = from ? Date.parse(from) : earliestMs
  const toSafe = Number.isFinite(toMs) ? toMs : nowMs
  const fromSafe = Number.isFinite(rawFrom) ? rawFrom : earliestMs
  const clamped = fromSafe < earliestMs
  const start = Math.max(fromSafe, earliestMs)
  return {
    from: new Date(start).toISOString(),
    to: new Date(toSafe).toISOString(),
    clamped,
    inverted: start > toSafe,
  }
}

export function matchesFilter(row: AuditRow, f: AuditFilter): boolean {
  if (f.actors && f.actors.length > 0 && !f.actors.includes(row.actor)) return false
  if (f.actions && f.actions.length > 0 && !f.actions.includes(row.action)) return false
  if (f.target && row.target !== f.target) return false
  if (f.from && row.at < f.from) return false
  if (f.to && row.at > f.to) return false
  return true
}

/** PRM-045 rule 2: newest first, then id descending so equal times keep a stable order. */
export function compareAudit(a: AuditRow, b: AuditRow): number {
  if (a.at !== b.at) return a.at < b.at ? 1 : -1
  return b.id - a.id
}

export function encodeCursor(row: Pick<AuditRow, 'at' | 'id'>): string {
  return `${row.at}|${row.id}`
}

export function decodeCursor(cursor: string | undefined): { at: string; id: number } | null {
  if (!cursor) return null
  const i = cursor.lastIndexOf('|')
  if (i < 0) return null
  const at = cursor.slice(0, i)
  const id = Number(cursor.slice(i + 1))
  if (!Number.isInteger(id) || Number.isNaN(Date.parse(at))) return null
  return { at, id }
}

/**
 * PRM-045 rule 3: keyset paging on (at, id), never an offset, so a new event cannot shift a
 * page. Rows must already be sorted with {@link compareAudit}.
 */
export function pageAudit(
  sorted: readonly AuditRow[],
  cursor: string | undefined,
  limit: number,
): { rows: AuditRow[]; nextCursor: string | null } {
  const size = Math.min(AUDIT_PAGE_MAX, Math.max(1, Math.floor(limit || AUDIT_PAGE_DEFAULT)))
  const c = decodeCursor(cursor)
  const start = c ? sorted.findIndex((r) => r.at < c.at || (r.at === c.at && r.id < c.id)) : 0
  if (start < 0) return { rows: [], nextCursor: null }
  const rows = sorted.slice(start, start + size)
  const more = start + size < sorted.length
  return { rows, nextCursor: more && rows.length > 0 ? encodeCursor(rows[rows.length - 1]!) : null }
}

export interface Viewer {
  /** The member id of the reader, or null for someone who is not a member (a guest). */
  memberId: string | null
  /** True when the reader holds `audit.read` (admin and owner). */
  canReadAll: boolean
}

/**
 * PRM-046: admins read the whole log; a member reads only rows where they are the actor or
 * the target; a guest reads nothing. A reader with no matching rows gets an empty list and
 * never a refusal, so the page does not confirm that other events exist.
 */
export function visibleRows(rows: readonly AuditRow[], viewer: Viewer): AuditRow[] {
  if (viewer.canReadAll) return [...rows]
  if (viewer.memberId === null) return []
  const me = viewer.memberId
  return rows.filter((r) => r.actor === me || r.target === me)
}

/** PRM-045 rule 6: say which kind of empty this is. */
export function emptyKind(
  filteredCount: number,
  unfilteredInRangeCount: number,
): 'none_in_range' | 'filters_exclude' | null {
  if (filteredCount > 0) return null
  return unfilteredInRangeCount === 0 ? 'none_in_range' : 'filters_exclude'
}

/**
 * Show a stored value as short plain text (PRM-042 rules 5 and 6): ids and small values only,
 * capped at 200 characters. Objects become compact JSON and are cut, never expanded.
 */
export function summarizeValue(value: unknown): string {
  if (value === null || value === undefined) return ''
  const text = typeof value === 'string' ? value : JSON.stringify(value)
  return text.length > AUDIT_VALUE_MAX_CHARS ? `${text.slice(0, AUDIT_VALUE_MAX_CHARS - 1)}…` : text
}

/** The i18n key for an action; an action this build does not know falls back to one key. */
export function auditActionKey(action: string, known: readonly string[]): string {
  return known.includes(action) ? `audit.action.${action}` : 'audit.action.unknown'
}

const CSV_COLUMNS = [
  'id',
  'at',
  'actor',
  'actor_type',
  'surface',
  'action',
  'target',
  'target_title',
  'old_value',
  'new_value',
] as const

/** A cell that starts with a formula character is prefixed so a spreadsheet shows text (injection guard). */
function csvCell(raw: string): string {
  const guarded = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw
  return /[",\n\r]/.test(guarded) ? `"${guarded.replace(/"/g, '""')}"` : guarded
}

/** PRM-041 rule 1: ISO 8601 times and a UTF-8 BOM for spreadsheets. */
export function exportCsv(rows: readonly AuditRow[]): string {
  const lines = [CSV_COLUMNS.join(',')]
  for (const r of rows) {
    lines.push(
      [
        String(r.id),
        r.at,
        r.actor,
        r.actorType ?? 'principal',
        r.surface ?? 'web',
        r.action,
        r.target,
        r.targetTitle ?? '',
        summarizeValue(r.oldValue),
        summarizeValue(r.newValue),
      ]
        .map(csvCell)
        .join(','),
    )
  }
  return `\uFEFF${lines.join('\r\n')}\r\n`
}

export const AUDIT_EXPORT_SCHEMA_VERSION = 2

/** PRM-041 rule 6: a JSON export carries a schema version so a later reader can migrate it. */
export function exportJson(rows: readonly AuditRow[], exportedAt: string): string {
  return JSON.stringify({
    schemaVersion: AUDIT_EXPORT_SCHEMA_VERSION,
    exportedAt,
    rows: rows.map((r) => ({
      id: r.id,
      at: r.at,
      actor: r.actor,
      actorType: r.actorType ?? 'principal',
      surface: r.surface ?? 'web',
      action: r.action,
      target: r.target,
      targetTitle: r.targetTitle ?? null,
      oldValue: r.oldValue ?? null,
      newValue: r.newValue ?? null,
    })),
  })
}

/** PRM-041 rule 5: refuse a range over the row cap with the current maximum. */
export function checkExportSize(
  count: number,
): { ok: true } | { ok: false; error: 'range_too_large'; max: number } {
  return count > AUDIT_EXPORT_MAX_ROWS
    ? { ok: false, error: 'range_too_large', max: AUDIT_EXPORT_MAX_ROWS }
    : { ok: true }
}
